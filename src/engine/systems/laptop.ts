/**
 * Laptops (phase 4). A laptop is built from processor and graphics products like a desktop, but
 * everything else is designed in: display, chassis, cooling, battery and features. The trade-offs
 * are the laptop ones: a thin, light machine has less cooling, so fast chips throttle; a big
 * battery adds weight; a bright high-refresh panel drains it.
 */
import { clamp, finite, round } from '../core/math';
import type { CpuSpec, GameState, LaptopSpec, ProductStats } from '../core/types';
import { declinedCost, memById, recommendedRamGB, STORAGE, storageById } from '../data/hardware';
import { SEGMENTS } from '../data/world';
import type { Capabilities } from './capabilities';
import { memoryCostPerGB, type DesignContext, type DesignIssue } from './cpu';
import { eraReference, eraTdp, type Tier } from './designs';
import { segmentRefPrice } from './market';
import { bool, designFields, feat, normalizeFields, storageCapacities, validateFields, vals, type FieldDef, type OptionDef, type Requirement } from './parts';
import { componentRef } from './pc';
import { nearestLog, pickComponent, sourceableProducts } from './sourcing';
import { capsOf, currentYear } from './state';

export const LAPTOP_STEPS = ['identity', 'processor', 'display', 'internals', 'features', 'review'] as const;

const since = (year: number, list: Array<[string | number, number]>): OptionDef[] => list.filter(([, y]) => year >= y).map(([value]) => ({ value }));
const until = (year: number, list: Array<[string | number, number, number]>): OptionDef[] =>
  list.filter(([, from, to]) => year >= from && year < to).map(([value]) => ({ value }));
/** Year-gated toggle: panels, cameras and readers are bought from suppliers once they exist. */
const boolSince = (from: number) => (_s: LaptopSpec, year: number): OptionDef[] => (year >= from ? [{ value: false }, { value: true }] : [{ value: false }]);

export const maxBatteryWh = (year: number): number => clamp(30 + (year - 1985) * 2.5, 30, 99);
const TGP = [25, 35, 50, 60, 80, 100, 115, 140, 175];

export const LAPTOP_FIELDS: readonly FieldDef<LaptopSpec>[] = [
  // display & chassis
  { key: 'screenIn', step: 'display', control: 'segmented', format: 'inch', options: (_s, y) => until(y, [[10.1, 2007, 2014], [11.6, 2010, 2100], [12.1, 1985, 2012], [13.3, 1995, 2100], [14, 1990, 2100], [15, 1997, 2010], [15.6, 2008, 2100], [16, 2019, 2100], [17.3, 2005, 2100]]), tierShare: [0.67, 0.34, 0.85, 0.85] },
  { key: 'panel', step: 'display', control: 'segmented', format: 'key', options: (_s, y) => since(y, [['tn', 1985], ['ips', 2010], ['oled', 2018]]), tierShare: [0, 1, 0.5, 1] },
  { key: 'resolution', step: 'display', control: 'segmented', format: 'key', options: (_s, y) => until(y, [['vga', 1985, 2006], ['xga', 1995, 2014], ['hd', 2005, 2100], ['fhd', 2009, 2100], ['qhd', 2013, 2100], ['uhd', 2015, 2100]]), tierShare: [0.34, 0.75, 0.67, 1] },
  { key: 'refreshHz', step: 'display', control: 'segmented', format: 'hz', options: (_s, y) => since(y, [[60, 1985], [120, 2015], [144, 2015], [240, 2019], [360, 2021]]), tierShare: [0, 0, 1, 0] },
  { key: 'material', step: 'display', control: 'segmented', format: 'key', options: () => [{ value: 'plastic' }, { value: 'aluminum', requires: feat('laptop-thin') }, { value: 'magnesium', requires: feat('laptop-thin') }], tierShare: [0, 0.5, 0, 1] },
  // internals
  { key: 'ramGB', step: 'internals', control: 'select', format: 'gb', options: (s) => vals(memById(s.ramType).sizes) },
  { key: 'solderedRam', step: 'internals', control: 'toggle', format: 'raw', options: bool(), tierShare: [1, 1, 0, 0] },
  { key: 'storageType', step: 'internals', control: 'segmented', format: 'key', options: () => STORAGE.map((d) => ({ value: d.id, requires: { kind: 'storage', id: d.id } as Requirement })), tierShare: [0.5, 1, 1, 1] },
  { key: 'storageGB', step: 'internals', control: 'select', format: 'storage', options: (s, y) => storageCapacities(s.storageType, y), tierShare: [0.45, 0.5, 0.6, 0.7] },
  { key: 'ssdSlots', step: 'internals', control: 'segmented', format: 'raw', options: () => vals([1, 2]), tierShare: [0, 0, 1, 1] },
  { key: 'fans', step: 'internals', control: 'segmented', format: 'raw', options: () => vals([1, 2, 3]), tierShare: [0, 0, 1, 0.5] },
  { key: 'heatpipes', step: 'internals', control: 'segmented', format: 'raw', options: () => vals([1, 2, 3, 4, 5, 6]), tierShare: [0.2, 0.2, 1, 0.8] },
  { key: 'tgpW', step: 'internals', control: 'select', format: 'w', options: (_s, y) => vals(TGP.filter((w) => w <= Math.max(25, eraTdp(y) * 0.9))), visible: (s) => !!s.gpu },
  { key: 'batteryWh', step: 'internals', control: 'select', format: 'wh', options: (_s, y) => vals([20, 30, 40, 50, 60, 70, 80, 90, 99].filter((w) => w <= maxBatteryWh(y))), tierShare: [0.3, 0.8, 0.8, 0.8] },
  // features
  { key: 'keyboard', step: 'features', control: 'segmented', format: 'key', options: (_s, y) => [...since(y, [['basic', 1985], ['backlit', 2005]]), { value: 'rgb', requires: feat('rgb') }], tierShare: [0, 0.5, 1, 0.5] },
  { key: 'webcam', step: 'features', control: 'segmented', format: 'key', options: (_s, y) => since(y, [['none', 1985], ['vga', 2006], ['hd', 2010], ['fhd', 2020]]), tierShare: [0.67, 1, 0.67, 1] },
  { key: 'wifi', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('wifi')), tierShare: [1, 1, 1, 1] },
  { key: 'fingerprint', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2012), tierShare: [0, 1, 0, 1] },
  { key: 'thunderbolt', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2011), tierShare: [0, 1, 0, 1] },
  { key: 'usbcCharge', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('usbc-pd')), tierShare: [0, 1, 0, 1] },
  { key: 'mux', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('mux')), visible: (s) => !!s.gpu, tierShare: [0, 0, 1, 0] },
  { key: 'os', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [1, 1, 1, 1] },
];

export function defaultLaptopSpec(caps: Capabilities): LaptopSpec {
  const mem = caps.memTypes[caps.memTypes.length - 1] ?? 'FPM';
  return {
    kind: 'laptop', cpu: null, gpu: null, screenIn: 14, panel: 'tn', resolution: 'vga', refreshHz: 60, material: 'plastic', fans: 1, heatpipes: 2,
    batteryWh: 40, tgpW: 60, ramType: mem, ramGB: memById(mem).sizes[0] as number, solderedRam: false, storageType: 'hdd', storageGB: 1,
    ssdSlots: 1, keyboard: 'basic', webcam: 'none', fingerprint: false, wifi: false, thunderbolt: false, usbcCharge: false, mux: false, os: true,
  };
}

export const normalizeLaptop = (spec: LaptopSpec, caps: Capabilities, year: number): LaptopSpec => normalizeFields(LAPTOP_FIELDS, spec, caps, year);

// ---------------------------------------------------------------- physics

const MAT_COOL: Record<LaptopSpec['material'], number> = { plastic: 1, aluminum: 1.1, magnesium: 1.05 };
/** Heat the chassis can remove continuously (W). */
export const laptopCooling = (s: LaptopSpec): number => (8 + s.fans * 18 + s.heatpipes * 12) * MAT_COOL[s.material];
/** Power the discrete GPU actually gets. */
export const laptopGpuW = (s: LaptopSpec): number => (s.gpu ? Math.min(s.gpu.powerW, s.tgpW) : 0);
export const laptopThicknessMm = (s: LaptopSpec): number =>
  12 + s.fans * 1.5 + s.heatpipes * 0.8 + s.batteryWh * 0.05 + (s.gpu ? 4 : 0) + (s.material === 'plastic' ? 2 : 0);
export const laptopWeightKg = (s: LaptopSpec): number =>
  0.5 + s.screenIn * 0.055 + s.batteryWh * 0.006 + s.fans * 0.06 + s.heatpipes * 0.04 + (s.gpu ? 0.35 + laptopGpuW(s) * 0.003 : 0) +
  { plastic: 0.15, aluminum: 0.05, magnesium: -0.1 }[s.material];

const RES_SCORE: Record<LaptopSpec['resolution'], number> = { vga: 120, xga: 220, hd: 350, fhd: 550, qhd: 750, uhd: 950 };
const RES_POWER: Record<LaptopSpec['resolution'], number> = { vga: 0.8, xga: 0.85, hd: 0.9, fhd: 1, qhd: 1.15, uhd: 1.4 };
const RES_COST: Record<LaptopSpec['resolution'], number> = { vga: 1, xga: 1.1, hd: 1, fhd: 1.2, qhd: 1.6, uhd: 2.2 };
const PANEL_SCORE: Record<LaptopSpec['panel'], number> = { tn: 0.8, ips: 1, oled: 1.2 };
const PANEL_POWER: Record<LaptopSpec['panel'], number> = { tn: 1, ips: 1.1, oled: 0.9 };
const PANEL_COST: Record<LaptopSpec['panel'], number> = { tn: 1, ips: 1.25, oled: 2.2 };

/** Average draw (W) in light everyday use, which sets battery life. */
export function laptopIdleW(s: LaptopSpec): number {
  const screen = s.screenIn * 0.3 * PANEL_POWER[s.panel] * RES_POWER[s.resolution] * (s.refreshHz / 60) ** 0.25;
  const gpu = s.gpu ? laptopGpuW(s) * (s.mux ? 0.02 : 0.05) : 0;
  return 3 + screen + (s.cpu?.powerW ?? 0) * 0.12 + gpu;
}
export const laptopBatteryHours = (s: LaptopSpec): number => s.batteryWh / Math.max(1, laptopIdleW(s));

const batteryCostPerWh = (year: number): number => Math.max(0.15, 2 * 0.88 ** (year - 1990));

// ---------------------------------------------------------------- validation & calculation

export function validateLaptop(spec: LaptopSpec, caps: Capabilities, year: number): DesignIssue[] {
  const issues = validateFields(LAPTOP_FIELDS, spec, caps, year);
  const err = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'error', key, params });
  const warn = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'warning', key, params });
  if (!spec.cpu) err('issue.pcNoCpu');
  if (spec.cpu && spec.cpu.memType !== spec.ramType) err('issue.pcRamMismatch', { cpu: spec.cpu.memType ?? '?', ram: spec.ramType });
  if (spec.gpu && !caps.features.has('laptop-dgpu')) err('issue.lapNoDgpu');
  const heat = (spec.cpu?.powerW ?? 0) + laptopGpuW(spec);
  if (heat > laptopCooling(spec)) warn('issue.lapThrottle', { w: Math.round(laptopCooling(spec)) });
  if (laptopBatteryHours(spec) < 2) warn('issue.lapBattery');
  if (spec.ramGB < recommendedRamGB(year) * 0.5) warn('issue.pcLowRam');
  if (spec.cpu && !spec.gpu && !spec.cpu.igpu) warn('issue.pcBasicGraphics');
  return issues;
}

export function computeLaptop(spec: LaptopSpec, ctx: DesignContext): { stats: ProductStats; issues: DesignIssue[] } {
  const year = ctx.year;
  const ref = eraReference(year);
  const cpuB = spec.cpu?.bench ?? {};
  const gpuB = spec.gpu?.bench ?? {};
  const rel = (v: number | undefined, r: number | undefined) => (v && r ? v / r : 0);
  const cpuGame = rel(cpuB.arena, ref.cpu?.arena);
  const cpuST = rel(cpuB.forgeST, ref.cpu?.forgeST);
  const cpuMT = rel(cpuB.forgeMT, ref.cpu?.forgeMT);

  const cool = laptopCooling(spec);
  const cpuW = spec.cpu?.powerW ?? 0;
  const gpuW = laptopGpuW(spec);
  const heat = cpuW + gpuW + 6;
  const thr = heat > cool ? (cool / heat) ** 0.4 : 1;
  const tgpF = spec.gpu ? Math.min(1, spec.tgpW / Math.max(1, spec.gpu.powerW)) ** 0.45 : 1;
  const gpuGame = spec.gpu ? rel(gpuB.vista1080, ref.gpu?.vista1080 ?? gpuB.vista1080) * tgpF : spec.cpu?.igpu ? 0.12 * Math.max(0.2, cpuST) : 0.05;
  const gpuPro = spec.gpu ? rel(gpuB.prismGpu, ref.gpu?.prismGpu ?? gpuB.prismGpu) * tgpF : 0.08;
  const ramF = Math.min(1.2, spec.ramGB / recommendedRamGB(year)) ** 0.25;
  const storF = storageById(spec.storageType).speed ** 0.12;
  const harmonic = (a: number, b: number) => (a > 0 && b > 0 ? 2 / (1 / a + 1 / b) : 0);

  const gaming = 1000 * harmonic(cpuGame * thr, gpuGame * thr) * ramF * (spec.mux && spec.gpu ? 1.05 : 1);
  const office = 1000 * cpuST ** 0.7 * ramF * storF * thr;
  const create = 1000 * (cpuMT * thr) ** 0.7 * Math.max(0.05, gpuPro) ** 0.2 * ramF * storF;
  const hours = laptopBatteryHours(spec);
  const weight = laptopWeightKg(spec);
  const thick = laptopThicknessMm(spec);
  const portable = 1000 * (1.4 / weight) * (18 / thick) ** 0.5;
  const display = RES_SCORE[spec.resolution] * PANEL_SCORE[spec.panel] * (spec.refreshHz / 60) ** 0.3 * (spec.screenIn / 14) ** 0.3;

  // ---------- cost
  const pi = ctx.priceIndex;
  const st = storageById(spec.storageType);
  const ram = memoryCostPerGB(spec.ramType, year, pi) * spec.ramGB * ctx.materialCost * (spec.solderedRam ? 0.92 : 1);
  const storage = (declinedCost(st.costPerGB, year - st.year, st.decline, 0) * spec.storageGB + st.fixed) * pi * ctx.materialCost;
  const screen = (12 + spec.screenIn * 2.2) * RES_COST[spec.resolution] * PANEL_COST[spec.panel] * (1 + (spec.refreshHz - 60) / 240);
  const battery = spec.batteryWh * batteryCostPerWh(year);
  const chassis = { plastic: 30, aluminum: 60, magnesium: 75 }[spec.material] + spec.screenIn * 1.5;
  const cooling = spec.fans * 6 + spec.heatpipes * 3;
  const board = 60 + (spec.gpu ? 25 : 0) + (spec.thunderbolt ? 12 : 0) + (spec.wifi ? 8 : 0) + (spec.ssdSlots - 1) * 4;
  const extras = { basic: 6, backlit: 12, rgb: 22 }[spec.keyboard] + { none: 0, vga: 3, hd: 5, fhd: 10 }[spec.webcam] +
    (spec.fingerprint ? 7 : 0) + (spec.usbcCharge ? 4 : 0) + (spec.mux ? 8 : 0) + (spec.os ? 40 : 0);
  const adapter = (cpuW + gpuW) * 0.15 + 8;
  const own = (screen + battery + chassis + cooling + board + extras + adapter + 35) * pi;
  const unitCost = ((spec.cpu?.unitCost ?? 0) + (spec.gpu?.unitCost ?? 0) + ram + storage + own) * ctx.costMult;

  // ---------- quality
  const thermal = clamp(100 * Math.min(1, cool / heat), 0, 100);
  const quality = clamp(
    ctx.quality + { plastic: -3, aluminum: 4, magnesium: 5 }[spec.material] + (spec.keyboard === 'basic' ? 0 : 2) + (spec.os ? 4 : -6) +
      (thr < 0.85 ? -8 : thr < 1 ? -3 : 0) + (spec.fingerprint ? 1 : 0),
    0,
    100,
  );
  const durability = clamp(35 + quality * 0.4 + thermal * 0.15 + { plastic: -4, aluminum: 4, magnesium: 6 }[spec.material] + (spec.solderedRam ? -3 : 3) + (spec.ssdSlots > 1 ? 2 : 0), 0, 100);
  const devDays = 60 + (spec.gpu ? 12 : 0) + (spec.material !== 'plastic' ? 8 : 0);

  return {
    stats: {
      bench: {
        lapGaming: round(finite(gaming), 1),
        lapOffice: round(finite(office), 1),
        lapCreate: round(finite(create), 1),
        lapBattery: round(finite(hours * 100), 1),
        lapPortable: round(finite(portable), 1),
        lapDisplay: round(finite(display), 1),
      },
      powerW: round(finite(heat), 1),
      thermal: round(finite(thermal), 1),
      durability: round(finite(durability), 1),
      quality: round(finite(quality), 1),
      unitCost: round(finite(unitCost, 1e9), 2),
      devCost: Math.round(devDays * 1000 * pi),
      devDays,
      difficulty: round(clamp(25 + (spec.material !== 'plastic' ? 10 : 0) + (thick < 18 ? 15 : 0) + (100 - thermal) * 0.2, 0, 100), 1),
    },
    issues: [],
  };
}

// ---------------------------------------------------------------- automatic designer

const LAPTOP_SEGMENT: Record<Tier, string> = { budget: 'laptop-budget', mainstream: 'laptop-ultrabook', enthusiast: 'laptop-gaming', pro: 'laptop-workstation' };

/** Designs a laptop for a company from the processors and graphics cards it can source today. */
export function designLaptop(state: GameState, companyId: string, tier: Tier): LaptopSpec | null {
  const caps = capsOf(state, companyId);
  if (!caps.categories.has('laptop')) return null;
  const year = currentYear(state);
  const seg = SEGMENTS.find((s) => s.id === LAPTOP_SEGMENT[tier]);
  const segRef = seg ? segmentRefPrice(state, seg) : 900 * state.economy.priceIndex;
  const pool = sourceableProducts(state, companyId);
  const exp = { budget: 0.8, mainstream: 1.2, enthusiast: 2, pro: 2.5 }[tier];
  const cpuBudget = segRef * { budget: 0.22, mainstream: 0.25, enthusiast: 0.25, pro: 0.3 }[tier] * 1.6;
  const mobile = pool.filter((p) => p.spec.kind === 'cpu' && p.spec.target === 'laptop');
  const desktop = pool.filter((p) => p.spec.kind === 'cpu' && p.spec.target === 'desktop' && p.stats.powerW <= eraTdp(year) * 0.45);
  const bench = tier === 'pro' ? 'forgeMT' : tier === 'enthusiast' ? 'arena' : 'forgeST';
  const cpu = pickComponent(mobile, bench, exp, cpuBudget) ?? pickComponent(desktop, bench, exp, cpuBudget);
  if (!cpu || cpu.spec.kind !== 'cpu') return null;
  const own = (id: string) => id === companyId;
  const wantGpu = (tier === 'enthusiast' || tier === 'pro' || !cpu.spec.igpu) && caps.features.has('laptop-dgpu');
  const gpus = pool.filter((p) => p.spec.kind === 'gpu' && (tier === 'pro' ? true : p.spec.target === 'consumer'));
  const gpu = wantGpu ? pickComponent(gpus, tier === 'pro' ? 'prismGpu' : 'vista1080', exp, segRef * (tier === 'budget' ? 0.12 : 0.3)) : null;
  const cpuSpec = cpu.spec as CpuSpec;
  const base: LaptopSpec = {
    ...defaultLaptopSpec(caps),
    cpu: componentRef(cpu, own(cpu.companyId), year),
    gpu: gpu ? componentRef(gpu, own(gpu.companyId), year) : null,
    ramType: cpuSpec.memType,
  };
  if (gpu) base.tgpW = nearestLog(TGP, gpu.stats.powerW * (tier === 'enthusiast' ? 0.8 : 0.6));
  const spec = designFields(LAPTOP_FIELDS, base, caps, tier, year);
  const want = recommendedRamGB(year) * { budget: 0.5, mainstream: 1, enthusiast: 2, pro: 4 }[tier];
  spec.ramGB = nearestLog(memById(spec.ramType).sizes, want);
  // Give a hot configuration enough cooling before accepting throttling.
  while ((spec.cpu?.powerW ?? 0) + laptopGpuW(spec) + 6 > laptopCooling(spec) && (spec.heatpipes < 6 || spec.fans < 3)) {
    if (spec.heatpipes < 6) spec.heatpipes += 1;
    else spec.fans += 1;
  }
  return normalizeLaptop(spec, caps, year);
}
