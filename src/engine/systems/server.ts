/**
 * Servers (phase 4). A server is built from processor products (one per socket) and optional
 * accelerator cards, plus a designed chassis: memory, drives, networking and reliability features.
 * Buyers care about throughput, memory, storage, uptime and, in racks, compute per height unit.
 * Dense chassis run hot; reliability features cost money but are what enterprise buyers pay for.
 */
import { clamp, finite, round } from '../core/math';
import type { CpuSpec, GameState, ProductStats, ServerSpec } from '../core/types';
import { declinedCost, memById, recommendedRamGB, STORAGE, storageById, storageMaxGB } from '../data/hardware';
import { SEGMENTS } from '../data/world';
import type { Capabilities } from './capabilities';
import { memoryCostPerGB, type DesignContext, type DesignIssue } from './cpu';
import { eraReference, type Tier } from './designs';
import { segmentRefPrice } from './market';
import { bool, designFields, feat, normalizeFields, storageCapacities, validateFields, vals, type FieldDef, type Requirement } from './parts';
import { componentRef } from './pc';
import { pickComponent, sourceableProducts } from './sourcing';
import { capsOf, currentYear } from './state';

export const SERVER_STEPS = ['identity', 'processor', 'chassis', 'memstore', 'expansion', 'review'] as const;

type Form = ServerSpec['formFactor'];
const MAX_SOCKETS: Record<Form, number> = { tower: 2, '1u': 2, '2u': 4, '4u': 4, blade: 2 };
const MAX_DIMMS: Record<Form, number> = { tower: 8, '1u': 12, '2u': 16, '4u': 16, blade: 8 };
const MAX_DRIVES: Record<Form, number> = { tower: 8, '1u': 4, '2u': 12, '4u': 24, blade: 2 };
const MAX_GPUS: Record<Form, number> = { tower: 2, '1u': 1, '2u': 4, '4u': 8, blade: 0 };
/** Heat the chassis can remove (W). */
const COOLING: Record<Form, number> = { tower: 600, '1u': 700, '2u': 1400, '4u': 4500, blade: 500 };
/** Rack height units (a tower takes about five on a shelf). */
const RACK_U: Record<Form, number> = { tower: 5, '1u': 1, '2u': 2, '4u': 4, blade: 0.6 };

export const SERVER_FIELDS: readonly FieldDef<ServerSpec>[] = [
  // chassis
  { key: 'formFactor', step: 'chassis', control: 'segmented', format: 'key', options: () => [{ value: 'tower' }, { value: '1u', requires: feat('server-rack') }, { value: '2u', requires: feat('server-rack') }, { value: '4u', requires: feat('server-rack') }, { value: 'blade', requires: feat('server-blade') }] },
  { key: 'sockets', step: 'chassis', control: 'segmented', format: 'x', options: (s) => vals([1, 2, 4].filter((n) => n <= MAX_SOCKETS[s.formFactor]), (v) => (v === 2 ? feat('server-smp') : v === 4 ? feat('server-quad') : undefined)), tierShare: [0, 0.5, 0.5, 0.5] },
  { key: 'redundantPsu', step: 'chassis', control: 'toggle', format: 'raw', options: bool(feat('server-redundant')), tierShare: [0, 1, 1, 1] },
  { key: 'hotSwap', step: 'chassis', control: 'toggle', format: 'raw', options: bool(feat('server-hotswap')), tierShare: [0, 1, 1, 1] },
  { key: 'bmc', step: 'chassis', control: 'toggle', format: 'raw', options: bool(feat('server-bmc')), tierShare: [0, 1, 1, 1] },
  // memory & storage
  { key: 'dimmsPerSocket', step: 'memstore', control: 'segmented', format: 'raw', options: (s) => vals([2, 4, 6, 8, 12, 16].filter((n) => n <= MAX_DIMMS[s.formFactor])), tierShare: [0.2, 0.5, 0.8, 1] },
  { key: 'moduleGB', step: 'memstore', control: 'select', format: 'gb', options: (s) => vals(memById(s.ramType).sizes), tierShare: [0.4, 0.6, 0.75, 0.9] },
  { key: 'ecc', step: 'memstore', control: 'toggle', format: 'raw', options: bool(), tierShare: [1, 1, 1, 1] },
  { key: 'drives', step: 'memstore', control: 'segmented', format: 'raw', options: (s) => vals([1, 2, 4, 8, 12, 24].filter((n) => n <= MAX_DRIVES[s.formFactor])), tierShare: [0.34, 0.5, 0.75, 0.5] },
  { key: 'driveType', step: 'memstore', control: 'segmented', format: 'key', options: () => STORAGE.map((d) => ({ value: d.id, requires: { kind: 'storage', id: d.id } as Requirement })), tierShare: [0, 1, 1, 1] },
  { key: 'driveGB', step: 'memstore', control: 'select', format: 'storage', options: (s, y) => storageCapacities(s.driveType, y), tierShare: [0.6, 0.5, 0.6, 0.6] },
  { key: 'raid', step: 'memstore', control: 'toggle', format: 'raw', options: bool(), tierShare: [1, 1, 1, 1] },
  // expansion
  { key: 'nic', step: 'expansion', control: 'segmented', format: 'key', options: () => [{ value: '1g' }, { value: '10g', requires: feat('nic-10g') }, { value: '25g', requires: feat('nic-25g') }, { value: '100g', requires: feat('nic-100g') }], tierShare: [0, 0.67, 1, 1] },
  { key: 'gpus', step: 'expansion', control: 'segmented', format: 'x', options: (s) => vals([0, 1, 2, 4, 8].filter((n) => n <= MAX_GPUS[s.formFactor]), (v) => (v === 8 ? feat('server-ai') : Number(v) > 0 ? feat('server-gpu') : undefined)) },
];

export function defaultServerSpec(caps: Capabilities): ServerSpec {
  const mem = caps.memTypes[caps.memTypes.length - 1] ?? 'FPM';
  return {
    kind: 'server', cpu: null, gpu: null, formFactor: 'tower', sockets: 1, ramType: mem, dimmsPerSocket: 4, moduleGB: memById(mem).sizes[0] as number,
    ecc: true, drives: 2, driveType: 'hdd', driveGB: 1, raid: true, gpus: 0, nic: '1g', redundantPsu: false, bmc: false, hotSwap: false,
  };
}

export const normalizeServer = (spec: ServerSpec, caps: Capabilities, year: number): ServerSpec => normalizeFields(SERVER_FIELDS, spec, caps, year);

export const serverRamGB = (s: ServerSpec): number => s.sockets * s.dimmsPerSocket * s.moduleGB;
export const serverCooling = (s: ServerSpec): number => COOLING[s.formFactor];
export function serverDraw(s: ServerSpec): number {
  const drive = storageById(s.driveType).id === 'hdd' ? 9 : 4;
  const gpu = s.gpu && s.gpus > 0 ? s.gpu.powerW * s.gpus : 0;
  return (s.cpu?.powerW ?? 0) * s.sockets + gpu + s.drives * drive + s.sockets * s.dimmsPerSocket * 4 + 60;
}

export function validateServer(spec: ServerSpec, caps: Capabilities, year: number): DesignIssue[] {
  const issues = validateFields(SERVER_FIELDS, spec, caps, year);
  const err = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'error', key, params });
  const warn = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'warning', key, params });
  if (!spec.cpu) err('issue.pcNoCpu');
  if (spec.cpu && spec.cpu.memType !== spec.ramType) err('issue.pcRamMismatch', { cpu: spec.cpu.memType ?? '?', ram: spec.ramType });
  if (spec.cpu && spec.sockets > 1 && spec.cpu.target && spec.cpu.target !== 'server') err('issue.srvSocket');
  if (spec.gpus > 0 && !spec.gpu) err('issue.srvNoGpu');
  const draw = serverDraw(spec);
  if (draw > serverCooling(spec)) warn('issue.srvHot', { w: serverCooling(spec) });
  if (!spec.ecc) warn('issue.srvNoEcc');
  if (serverRamGB(spec) < recommendedRamGB(year) * 2) warn('issue.pcLowRam');
  return issues;
}

const NIC_F: Record<ServerSpec['nic'], number> = { '1g': 0.94, '10g': 1, '25g': 1.03, '100g': 1.05 };
const NIC_COST: Record<ServerSpec['nic'], number> = { '1g': 10, '10g': 90, '25g': 220, '100g': 650 };
const CHASSIS_COST: Record<Form, number> = { tower: 120, '1u': 220, '2u': 280, '4u': 420, blade: 350 };

export function computeServer(spec: ServerSpec, ctx: DesignContext): { stats: ProductStats; issues: DesignIssue[] } {
  const year = ctx.year;
  const ref = eraReference(year);
  const rel = (v: number | undefined, r: number | undefined) => (v && r ? v / r : 0);
  const cpuB = spec.cpu?.bench ?? {};
  const cpuServer = rel(cpuB.server, ref.cpu?.server);
  const draw = serverDraw(spec);
  const cool = serverCooling(spec);
  const thr = draw > cool ? (cool / draw) ** 0.4 : 1;
  const multi = spec.sockets ** 0.92;

  const compute = 1000 * cpuServer * multi * thr * NIC_F[spec.nic];
  const ramGB = serverRamGB(spec);
  const memory = 1000 * (ramGB / (recommendedRamGB(year) * 16)) ** 0.5 * (spec.ecc ? 1 : 0.8);
  const st = storageById(spec.driveType);
  const totalGB = spec.drives * spec.driveGB;
  const capRef = storageMaxGB(storageById('hdd'), year) * 4;
  const storage = 1000 * (totalGB / capRef) ** 0.4 * st.speed ** 0.2 * (spec.raid ? 1.1 : 1);
  const gpuCount = spec.gpu ? spec.gpus : 0;
  const ai = gpuCount > 0 && spec.gpu ? 1000 * rel(spec.gpu.bench.neuroGpu, ref.gpu?.neuroGpu ?? spec.gpu.bench.neuroGpu) * gpuCount ** 0.9 * thr : 30 * cpuServer * multi;

  // ---------- cost
  const pi = ctx.priceIndex;
  const ram = memoryCostPerGB(spec.ramType, year, pi) * ramGB * ctx.materialCost * (spec.ecc ? 1.15 : 1);
  const drives = (declinedCost(st.costPerGB, year - st.year, st.decline, 0) * spec.driveGB + st.fixed) * spec.drives * pi * ctx.materialCost;
  const psu = draw * 0.12 * (spec.redundantPsu ? 2 : 1) + 20;
  const own = (CHASSIS_COST[spec.formFactor] + 120 * spec.sockets ** 1.3 + psu + NIC_COST[spec.nic] + (spec.bmc ? 35 : 0) + (spec.hotSwap ? spec.drives * 6 : 0) + (spec.raid ? 150 : 0) + 80) * pi;
  const unitCost = ((spec.cpu?.unitCost ?? 0) * spec.sockets + (spec.gpu?.unitCost ?? 0) * gpuCount + ram + drives + own) * ctx.costMult;

  // ---------- quality
  const quality = clamp(ctx.quality + (spec.ecc ? 4 : -4) + (spec.redundantPsu ? 4 : 0) + (spec.bmc ? 2 : 0) + (thr < 1 ? -8 : 0), 0, 100);
  const uptime = 10 * clamp(40 + (spec.ecc ? 15 : 0) + (spec.redundantPsu ? 15 : 0) + (spec.raid ? 10 : 0) + (spec.bmc ? 8 : 0) + (spec.hotSwap ? 7 : 0) + (quality - 60) * 0.2, 0, 100);
  const thermal = clamp(100 * Math.min(1, cool / draw), 0, 100);
  const durability = clamp(45 + quality * 0.35 + thermal * 0.15 + (spec.hotSwap ? 4 : 0) + (spec.redundantPsu ? 4 : 0), 0, 100);
  const devDays = 90 + (gpuCount > 0 ? 15 : 0) + (spec.sockets > 1 ? 10 : 0);

  return {
    stats: {
      bench: {
        srvCompute: round(finite(compute), 1),
        srvMemory: round(finite(memory), 1),
        srvStorage: round(finite(storage), 1),
        srvAi: round(finite(ai), 1),
        srvUptime: round(finite(uptime), 1),
        srvDensity: round(finite((2 * compute) / RACK_U[spec.formFactor]), 1),
      },
      powerW: round(finite(draw), 1),
      thermal: round(finite(thermal), 1),
      durability: round(finite(durability), 1),
      quality: round(finite(quality), 1),
      unitCost: round(finite(unitCost, 1e9), 2),
      devCost: Math.round(devDays * 1200 * pi),
      devDays,
      difficulty: round(clamp(30 + spec.sockets * 5 + (spec.formFactor === 'blade' || spec.formFactor === '1u' ? 10 : 0) + (100 - thermal) * 0.3, 0, 100), 1),
    },
    issues: [],
  };
}

// ---------------------------------------------------------------- automatic designer

const SERVER_SEGMENT: Record<Tier, string> = { budget: 'server-small', mainstream: 'server-enterprise', enthusiast: 'server-enterprise', pro: 'server-ai' };
const FORM_PREF: Record<Tier, Form[]> = { budget: ['tower'], mainstream: ['1u', 'tower'], enthusiast: ['2u', 'tower'], pro: ['4u', '2u', 'tower'] };

export function designServer(state: GameState, companyId: string, tier: Tier): ServerSpec | null {
  const caps = capsOf(state, companyId);
  if (!caps.categories.has('server')) return null;
  const year = currentYear(state);
  const seg = SEGMENTS.find((s) => s.id === SERVER_SEGMENT[tier]);
  const segRef = seg ? segmentRefPrice(state, seg) : 5000 * state.economy.priceIndex;
  const pool = sourceableProducts(state, companyId);
  const serverCpus = pool.filter((p) => p.spec.kind === 'cpu' && p.spec.target === 'server');
  const desktopCpus = pool.filter((p) => p.spec.kind === 'cpu' && p.spec.target === 'desktop');
  const cpuBudget = segRef * (tier === 'pro' ? 0.1 : 0.25);
  const cpu = pickComponent(serverCpus, 'server', 1.5, cpuBudget) ?? pickComponent(desktopCpus, 'forgeMT', 1.2, cpuBudget);
  if (!cpu || cpu.spec.kind !== 'cpu') return null;
  const own = (id: string) => id === companyId;
  const base: ServerSpec = { ...defaultServerSpec(caps), cpu: componentRef(cpu, own(cpu.companyId), year), ramType: (cpu.spec as CpuSpec).memType };
  const forms = FORM_PREF[tier].filter((f) => f === 'tower' || caps.features.has('server-rack'));
  base.formFactor = forms[0] ?? 'tower';
  const spec = designFields(SERVER_FIELDS, base, caps, tier, year);
  if ((cpu.spec as CpuSpec).target !== 'server') spec.sockets = 1;
  if (tier === 'pro' && caps.features.has('server-gpu')) {
    const accel = pool.filter((p) => p.spec.kind === 'gpu');
    const gpu = pickComponent(accel, 'neuroGpu', 1.6, segRef * 0.15);
    if (gpu) {
      spec.gpu = componentRef(gpu, own(gpu.companyId), year);
      const counts = SERVER_FIELDS.find((f) => f.key === 'gpus')!.options(spec, year).filter((o) => (o.requires ? caps.features.has((o.requires as { id: string }).id) : true));
      spec.gpus = Number(counts[counts.length - 1]?.value ?? 0);
    }
  }
  return normalizeServer(spec, caps, year);
}
