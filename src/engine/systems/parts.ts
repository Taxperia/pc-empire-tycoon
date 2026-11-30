/**
 * Stand-alone PC parts (phase 3): motherboards, memory kits, storage drives, power supplies,
 * cases and CPU coolers.
 *
 * Every part category is described by a small field schema. The same schema drives the editor UI,
 * validation (an option must exist and be researched) and the automatic designer used by AI
 * companies and templates, so a new field or option is added in one place. The calculators below
 * turn a spec into stats; as everywhere else, nothing is free: speed, capacity and features cost
 * money, power, heat or durability.
 */
import { clamp, finite, round } from '../core/math';
import type {
  CaseSpec, ComponentRef, CoolerSpec, MotherboardSpec, PartCategory, PartSpec, ProductStats, PsuSpec, RamSpec, StorageSpec,
} from '../core/types';
import { declinedCost, memById, recommendedRamGB, STORAGE, STORAGE_SIZES, storageById, storageMaxGB } from '../data/hardware';
import type { Capabilities } from './capabilities';
import { memoryCostPerGB, type DesignContext, type DesignIssue } from './cpu';
import { eraTdp, type Tier } from './designs';

// ---------------------------------------------------------------- schema

export type Requirement = { kind: 'feature'; id: string } | { kind: 'memType'; id: string } | { kind: 'storage'; id: string };

export type FieldFormat = 'key' | 'gb' | 'storage' | 'w' | 'mm' | 'raw' | 'rpm' | 'mb' | 'pcie' | 'x' | 'bin' | 'mem' | 'inch' | 'hz' | 'wh';

export interface OptionDef {
  value: string | number | boolean;
  requires?: Requirement;
}

export interface FieldDef<S = PartSpec> {
  key: string;
  /** Editor step the field appears on. */
  step: string;
  control: 'segmented' | 'select' | 'toggle';
  format: FieldFormat;
  options: (spec: S, year: number) => OptionDef[];
  visible?: (spec: S) => boolean;
  /** Share of the available option range the automatic designer picks per tier (budget, mainstream, enthusiast, pro). */
  tierShare?: readonly [number, number, number, number];
}

export const PART_STEPS = ['identity', 'design', 'features', 'review'] as const;

export const feat = (id: string): Requirement => ({ kind: 'feature', id });
export const bool = (requires?: Requirement): (() => OptionDef[]) => () => [{ value: false }, { value: true, requires }];
export const vals = (list: ReadonlyArray<string | number>, req?: (v: string | number) => Requirement | undefined): OptionDef[] =>
  list.map((value) => ({ value, requires: req?.(value) }));

export function hasRequirement(caps: Capabilities, r: Requirement | undefined): boolean {
  if (!r) return true;
  if (r.kind === 'feature') return caps.features.has(r.id);
  if (r.kind === 'memType') return caps.memTypes.includes(r.id);
  return caps.storage.includes(r.id);
}

const MEM_TYPES = ['FPM', 'EDO', 'SDR', 'DDR', 'DDR2', 'DDR3', 'DDR4', 'DDR5', 'DDR6'];
const memOptions = (): OptionDef[] => vals(MEM_TYPES, (v) => ({ kind: 'memType', id: String(v) }));
const pcieReq = (v: string | number): Requirement | undefined => (Number(v) > 0 ? feat(`pcie-${v}`) : undefined);

/** Largest PSU an era can sell (W). */
export const eraMaxPsu = (year: number): number => clamp(200 + eraTdp(year) * 8, 200, 2000);
const PSU_WATTS = [100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 650, 750, 850, 1000, 1200, 1600, 2000];
const BOARD_SLOTS: Record<MotherboardSpec['formFactor'], number[]> = { itx: [2], matx: [2, 4], atx: [2, 4], eatx: [4, 8] };
const BOARD_VRM: Record<MotherboardSpec['formFactor'], number> = { itx: 10, matx: 12, atx: 16, eatx: 20 };
const CASE_FANS: Record<CaseSpec['size'], number> = { mini: 3, mid: 6, full: 9 };
/** Capacities a drive type can ship with in a year (the smallest are no longer worth making). */
export function storageCapacities(type: string, year: number): OptionDef[] {
  const max = storageMaxGB(storageById(type), year);
  return vals(STORAGE_SIZES.filter((v) => v <= max && v >= max / 128));
}
const hddCacheMax = (year: number): number => Math.max(0.25, 2 ** ((year - 1993) / 2.5));

export const PART_FIELDS: Record<PartCategory, readonly FieldDef[]> = {
  motherboard: [
    { key: 'memType', step: 'design', control: 'select', format: 'mem', options: memOptions, tierShare: [1, 1, 1, 1] },
    { key: 'formFactor', step: 'design', control: 'segmented', format: 'key', options: () => vals(['itx', 'matx', 'atx', 'eatx']), tierShare: [0.34, 0.67, 0.67, 1] },
    { key: 'chipset', step: 'design', control: 'segmented', format: 'key', options: () => vals(['basic', 'mainstream', 'performance', 'workstation']), tierShare: [0, 0.34, 0.67, 1] },
    { key: 'vrmPhases', step: 'design', control: 'select', format: 'x', options: (s) => vals([2, 3, 4, 6, 8, 10, 12, 16, 20].filter((v) => v <= BOARD_VRM[(s as MotherboardSpec).formFactor])), tierShare: [0.25, 0.5, 0.85, 1] },
    { key: 'memSlots', step: 'design', control: 'segmented', format: 'raw', options: (s) => vals(BOARD_SLOTS[(s as MotherboardSpec).formFactor]), tierShare: [0, 1, 1, 1] },
    { key: 'pcieGen', step: 'design', control: 'select', format: 'pcie', options: () => vals([0, 1, 2, 3, 4, 5, 6], pcieReq), tierShare: [1, 1, 1, 1] },
    { key: 'm2Slots', step: 'features', control: 'segmented', format: 'raw', options: (s) => vals([0, 1, 2, 3, 4].filter((v) => (s as MotherboardSpec).formFactor !== 'itx' || v <= 2), (v) => (Number(v) > 0 ? feat('m2') : undefined)), tierShare: [0.25, 0.5, 0.75, 1] },
    { key: 'usbPorts', step: 'features', control: 'select', format: 'raw', options: () => vals([0, 2, 4, 6, 8, 10, 12]), tierShare: [0.4, 0.6, 0.85, 1] },
    { key: 'lan', step: 'features', control: 'segmented', format: 'key', options: () => [{ value: '1g' }, { value: '2.5g', requires: feat('lan-2.5g') }, { value: '10g', requires: feat('lan-10g') }], tierShare: [0, 0.5, 0.5, 1] },
    { key: 'wifi', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('wifi')), tierShare: [0, 0.5, 1, 1] },
    { key: 'overclock', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('overclock')), visible: (s) => ['performance', 'workstation'].includes((s as MotherboardSpec).chipset), tierShare: [0, 0, 1, 1] },
    { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
  ],
  ram: [
    { key: 'memType', step: 'design', control: 'select', format: 'mem', options: memOptions, tierShare: [1, 1, 1, 1] },
    { key: 'moduleGB', step: 'design', control: 'select', format: 'gb', options: (s) => vals(memById((s as RamSpec).memType).sizes), tierShare: [0.35, 0.5, 0.7, 0.85] },
    { key: 'modules', step: 'design', control: 'segmented', format: 'x', options: () => vals([1, 2, 4]), tierShare: [0, 0.5, 0.5, 1] },
    { key: 'speedBin', step: 'design', control: 'segmented', format: 'bin', options: () => vals([0, 1, 2, 3], (v) => (v === 3 ? feat('xmp') : undefined)), tierShare: [0, 0.34, 1, 0.34] },
    { key: 'timing', step: 'design', control: 'segmented', format: 'key', options: () => vals(['relaxed', 'standard', 'tight']), tierShare: [0, 0.5, 1, 0.5] },
    { key: 'heatsink', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
    { key: 'ecc', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 0, 0, 1] },
    { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
  ],
  storage: [
    { key: 'type', step: 'design', control: 'segmented', format: 'key', options: () => STORAGE.map((d) => ({ value: d.id, requires: { kind: 'storage', id: d.id } as Requirement })), tierShare: [0.5, 0.5, 1, 1] },
    { key: 'capacityGB', step: 'design', control: 'select', format: 'storage', options: (s, y) => storageCapacities((s as StorageSpec).type, y), tierShare: [0.45, 0.5, 0.6, 0.7] },
    { key: 'rpm', step: 'design', control: 'segmented', format: 'rpm', options: () => vals([5400, 7200, 10000], (v) => (v === 10000 ? feat('hdd-10k') : undefined)), visible: (s) => (s as StorageSpec).type === 'hdd', tierShare: [0, 0.5, 1, 1] },
    { key: 'cacheMB', step: 'design', control: 'select', format: 'mb', options: (_s, y) => vals([0.25, 0.5, 1, 2, 8, 16, 32, 64, 128, 256].filter((v) => v <= hddCacheMax(y))), visible: (s) => (s as StorageSpec).type === 'hdd', tierShare: [0.4, 0.7, 1, 1] },
    { key: 'nand', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'slc' }, { value: 'mlc' }, { value: 'tlc', requires: feat('nand-tlc') }, { value: 'qlc', requires: feat('nand-qlc') }], visible: (s) => (s as StorageSpec).type !== 'hdd', tierShare: [1, 0.67, 0.67, 0.34] },
    { key: 'channels', step: 'design', control: 'segmented', format: 'raw', options: () => vals([2, 4, 8]), visible: (s) => (s as StorageSpec).type !== 'hdd', tierShare: [0, 0.5, 1, 1] },
    { key: 'pcieGen', step: 'design', control: 'segmented', format: 'pcie', options: () => vals([3, 4, 5], pcieReq), visible: (s) => (s as StorageSpec).type === 'nvme', tierShare: [0, 0.5, 1, 1] },
    { key: 'dram', step: 'features', control: 'toggle', format: 'raw', options: bool(), visible: (s) => (s as StorageSpec).type !== 'hdd', tierShare: [0, 1, 1, 1] },
  ],
  psu: [
    { key: 'watts', step: 'design', control: 'select', format: 'w', options: (_s, y) => vals(PSU_WATTS.filter((w) => w <= eraMaxPsu(y))), tierShare: [0.35, 0.55, 0.8, 1] },
    { key: 'tier', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'basic' }, { value: 'bronze', requires: feat('psu-bronze') }, { value: 'gold', requires: feat('psu-gold') }, { value: 'platinum', requires: feat('psu-platinum') }, { value: 'titanium', requires: feat('psu-titanium') }], tierShare: [0.25, 0.5, 0.75, 1] },
    { key: 'formFactor', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'atx' }, { value: 'sfx', requires: feat('psu-sfx') }], tierShare: [0, 0, 0, 0] },
    { key: 'modular', step: 'features', control: 'segmented', format: 'key', options: () => [{ value: 'none' }, { value: 'semi', requires: feat('psu-modular') }, { value: 'full', requires: feat('psu-modular') }], tierShare: [0, 0.5, 1, 1] },
    { key: 'fanMm', step: 'features', control: 'segmented', format: 'mm', options: () => vals([80, 120, 140]), tierShare: [0, 0.5, 1, 1] },
    { key: 'protections', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
  ],
  case: [
    { key: 'size', step: 'design', control: 'segmented', format: 'key', options: () => vals(['mini', 'mid', 'full']), tierShare: [0.5, 0.5, 1, 1] },
    { key: 'material', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'steel' }, { value: 'aluminum' }, { value: 'glass', requires: feat('case-glass') }], tierShare: [0, 0, 1, 0.5] },
    { key: 'airflow', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'closed' }, { value: 'vented' }, { value: 'mesh', requires: feat('case-mesh') }], tierShare: [0.5, 1, 1, 1] },
    { key: 'fans', step: 'design', control: 'select', format: 'raw', options: (s) => vals([0, 1, 2, 3, 4, 6, 8].filter((v) => v <= CASE_FANS[(s as CaseSpec).size])), tierShare: [0.2, 0.45, 0.8, 0.8] },
    { key: 'radiatorMm', step: 'features', control: 'segmented', format: 'mm', options: (s) => vals([0, 120, 240, 360].filter((v) => (s as CaseSpec).size !== 'mini' || v <= 240), (v) => (Number(v) > 0 ? feat('cooler-aio') : undefined)), tierShare: [0, 0.67, 1, 1] },
    { key: 'dustFilters', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
    { key: 'toolless', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 0, 1, 1] },
    { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
  ],
  cooler: [
    { key: 'type', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'lowProfile' }, { value: 'tower', requires: feat('cooler-tower') }, { value: 'dualTower', requires: feat('cooler-dual') }, { value: 'aio', requires: feat('cooler-aio') }], tierShare: [0.34, 0.34, 1, 0.67] },
    { key: 'heatpipes', step: 'design', control: 'select', format: 'raw', options: (s) => vals([2, 3, 4, 5, 6, 7, 8].filter((v) => (s as CoolerSpec).type !== 'lowProfile' || v <= 4)), visible: (s) => (s as CoolerSpec).type !== 'aio', tierShare: [0.2, 0.5, 0.85, 1] },
    { key: 'radiatorMm', step: 'design', control: 'segmented', format: 'mm', options: () => vals([120, 240, 280, 360]), visible: (s) => (s as CoolerSpec).type === 'aio', tierShare: [0, 0.34, 1, 1] },
    { key: 'fanMm', step: 'design', control: 'segmented', format: 'mm', options: (s) => vals([80, 92, 120, 140].filter((v) => (s as CoolerSpec).type !== 'lowProfile' || v <= 120)), tierShare: [0.34, 0.67, 1, 1] },
    { key: 'fans', step: 'design', control: 'segmented', format: 'raw', options: (s) => vals((s as CoolerSpec).type === 'lowProfile' ? [1] : [1, 2, 3]), tierShare: [0, 0.5, 0.5, 1] },
    { key: 'copperBase', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
    { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
  ],
};

const fieldValue = (spec: object, key: string): unknown => (spec as Record<string, unknown>)[key];

export function isFieldVisible<S>(spec: S, f: FieldDef<S>): boolean {
  return f.visible ? f.visible(spec) : true;
}

/** Snaps every schema field to an available, researched option (keeps the closest legal value). */
export function normalizeFields<S extends object>(fields: readonly FieldDef<S>[], spec: S, caps: Capabilities, year: number): S {
  const out = { ...spec } as Record<string, unknown>;
  for (const f of fields) {
    const opts = f.options(out as S, year).filter((o) => hasRequirement(caps, o.requires));
    if (!opts.length) continue;
    const cur = out[f.key];
    if (opts.some((o) => o.value === cur)) continue;
    if (typeof cur === 'number') {
      const nums = opts.map((o) => o.value as number);
      out[f.key] = nums.reduce((b, v) => (Math.abs(v - cur) < Math.abs(b - cur) ? v : b), nums[0] as number);
    } else {
      out[f.key] = opts[0]?.value;
    }
  }
  return out as S;
}

/** Every visible field must hold an existing option whose technology is researched. */
export function validateFields<S extends object>(fields: readonly FieldDef<S>[], spec: S, caps: Capabilities, year: number): DesignIssue[] {
  const issues: DesignIssue[] = [];
  for (const f of fields) {
    if (!isFieldVisible(spec, f)) continue;
    const v = fieldValue(spec, f.key);
    const opt = f.options(spec, year).find((o) => o.value === v);
    if (!opt) issues.push({ level: 'error', key: 'issue.badOption', params: { field: f.key } });
    else if (!hasRequirement(caps, opt.requires)) issues.push({ level: 'error', key: 'issue.lockedOption', params: { field: f.key } });
  }
  return issues;
}

/** Fills schema fields for a tier: each field takes its tier's share of the available option range. */
export function designFields<S extends object>(fields: readonly FieldDef<S>[], base: S, caps: Capabilities, tier: Tier, year: number): S {
  const out = { ...base } as Record<string, unknown>;
  for (const f of fields) {
    const opts = f.options(out as S, year).filter((o) => hasRequirement(caps, o.requires));
    if (!opts.length) continue;
    if (!f.tierShare) continue;
    const share = f.tierShare[TIER_INDEX[tier]] as number;
    if (f.control === 'toggle') out[f.key] = share >= 0.5 && opts.some((o) => o.value === true);
    else out[f.key] = opts[Math.round(share * (opts.length - 1))]?.value;
  }
  return normalizeFields(fields, out as S, caps, year);
}

// ---------------------------------------------------------------- defaults & designer

export function defaultPartSpec(cat: PartCategory, caps: Capabilities): PartSpec {
  const mem = caps.memTypes[caps.memTypes.length - 1] ?? 'FPM';
  switch (cat) {
    case 'motherboard':
      return { kind: 'motherboard', memType: mem, formFactor: 'atx', chipset: 'mainstream', vrmPhases: 4, memSlots: 4, pcieGen: 0, m2Slots: 0, usbPorts: 4, wifi: false, lan: '1g', overclock: false, rgb: false };
    case 'ram':
      return { kind: 'ram', memType: mem, moduleGB: memById(mem).sizes[0] as number, modules: 2, speedBin: 0, timing: 'standard', heatsink: false, ecc: false, rgb: false };
    case 'storage':
      return { kind: 'storage', type: 'hdd', capacityGB: STORAGE_SIZES[0] as number, rpm: 7200, cacheMB: 0.25, nand: 'mlc', dram: true, channels: 4, pcieGen: 3 };
    case 'psu':
      return { kind: 'psu', watts: 200, tier: 'basic', modular: 'none', fanMm: 80, formFactor: 'atx', protections: true };
    case 'case':
      return { kind: 'case', size: 'mid', material: 'steel', airflow: 'vented', fans: 1, radiatorMm: 0, dustFilters: false, toolless: false, rgb: false };
    case 'cooler':
      return { kind: 'cooler', type: 'lowProfile', heatpipes: 2, radiatorMm: 240, fanMm: 92, fans: 1, copperBase: false, rgb: false };
  }
}

export function normalizePart(spec: PartSpec, caps: Capabilities, year: number): PartSpec {
  return normalizeFields(PART_FIELDS[spec.kind] as readonly FieldDef<PartSpec>[], spec, caps, year);
}

const TIER_INDEX: Record<Tier, number> = { budget: 0, mainstream: 1, enthusiast: 2, pro: 3 };

/** Automatic part designer (AI companies and editor templates). */
export function designPart(cat: PartCategory, caps: Capabilities, tier: Tier, ctx: DesignContext): PartSpec | null {
  if (!caps.categories.has(cat)) return null;
  const out = designFields(PART_FIELDS[cat], defaultPartSpec(cat, caps), caps, tier, ctx.year) as unknown as Record<string, unknown>;
  if (cat === 'ram') {
    const r = out as unknown as RamSpec;
    const want = recommendedRamGB(ctx.year) * { budget: 0.5, mainstream: 1, enthusiast: 2, pro: 4 }[tier];
    const sizes = memById(r.memType).sizes;
    r.moduleGB = sizes.reduce((b, v) => (Math.abs(Math.log((v * r.modules) / want)) < Math.abs(Math.log((b * r.modules) / want)) ? v : b), sizes[0] as number);
  }
  return normalizePart(out as unknown as PartSpec, caps, ctx.year);
}

// ---------------------------------------------------------------- validation

export function validatePart(spec: PartSpec, caps: Capabilities, year: number): DesignIssue[] {
  const issues = validateFields(PART_FIELDS[spec.kind] as readonly FieldDef<PartSpec>[], spec, caps, year);
  if (spec.kind === 'motherboard' && spec.overclock && !['performance', 'workstation'].includes(spec.chipset)) {
    issues.push({ level: 'error', key: 'issue.ocChipset' });
  }
  if (spec.kind === 'psu' && spec.formFactor === 'sfx' && spec.watts > 1000) issues.push({ level: 'error', key: 'issue.sfxWatts' });
  return issues;
}

// ---------------------------------------------------------------- calculators

export type Result = { stats: ProductStats; issues: DesignIssue[] };

export function finish(
  ctx: DesignContext,
  bench: Record<string, number>,
  o: { cost: number; power: number; thermal: number; durability: number; quality: number; devDays: number; difficulty: number },
): Result {
  const b: Record<string, number> = {};
  for (const [k, v] of Object.entries(bench)) b[k] = round(finite(v), 1);
  return {
    stats: {
      bench: b,
      powerW: round(finite(o.power), 1),
      thermal: round(clamp(finite(o.thermal), 0, 100), 1),
      durability: round(clamp(finite(o.durability), 0, 100), 1),
      quality: round(clamp(finite(o.quality), 0, 100), 1),
      unitCost: round(Math.max(0.5, finite(o.cost * ctx.costMult, 1e9)), 2),
      devCost: Math.round(o.devDays * 650 * ctx.priceIndex),
      devDays: Math.round(o.devDays),
      difficulty: round(clamp(o.difficulty, 0, 100), 1),
    },
    issues: [],
  };
}

const RAM_LAT: Record<RamSpec['timing'], number> = { relaxed: 0.93, standard: 1, tight: 1.08 };

function computeRam(s: RamSpec, ctx: DesignContext): Result {
  const mem = memById(s.memType);
  const total = s.moduleGB * s.modules;
  const binF = 1 + 0.12 * s.speedBin;
  const bwKit = mem.bw * binF * Math.min(s.modules, 2);
  const chips = memoryCostPerGB(s.memType, ctx.year, ctx.priceIndex) * total * ctx.materialCost * (1 + 0.18 * s.speedBin) * (s.timing === 'tight' ? 1.1 : s.timing === 'relaxed' ? 0.95 : 1) * (s.ecc ? 1.125 : 1);
  const pcb = s.modules * (3 + (s.heatsink ? 2.5 : 0) + (s.rgb ? 5 : 0)) * ctx.priceIndex;
  const quality = ctx.quality + (s.ecc ? 4 : 0) + (s.heatsink ? 2 : 0) - s.speedBin * 2 - (s.timing === 'tight' ? 2 : 0);
  return finish(ctx, { ramWork: 100 * Math.sqrt(total * bwKit), ramSpeed: 100 * bwKit * RAM_LAT[s.timing] }, {
    cost: chips + pcb,
    power: s.modules * (1.5 + 0.6 * s.speedBin) * ctx.powerMult,
    thermal: 95 - s.speedBin * 10 + (s.heatsink ? 10 : 0),
    durability: 60 + quality * 0.3 + (s.ecc ? 8 : 0) - s.speedBin * 4 + (s.heatsink ? 5 : 0),
    quality,
    devDays: 30 + s.speedBin * 5,
    difficulty: 15 + s.speedBin * 12 + (s.timing === 'tight' ? 10 : 0),
  });
}

const NAND_PERF: Record<StorageSpec['nand'], number> = { slc: 1.15, mlc: 1.05, tlc: 0.95, qlc: 0.75 };
const NAND_COST: Record<StorageSpec['nand'], number> = { slc: 1.6, mlc: 1.2, tlc: 1, qlc: 0.8 };
const NAND_LIFE: Record<StorageSpec['nand'], number> = { slc: 95, mlc: 85, tlc: 72, qlc: 58 };
const NVME_LIMIT: Record<number, number> = { 3: 3500, 4: 7300, 5: 14000 };

/** Sequential throughput of a storage spec (MB/s); also used by systems. */
export function storageSeq(s: StorageSpec, year: number): number {
  if (s.type === 'hdd') return Math.min(280, 0.8 * 2 ** ((year - 1980) / 4)) * (s.rpm / 7200) ** 0.8;
  const raw = 90 * s.channels * NAND_PERF[s.nand] * (1 + Math.max(0, year - 2008) * 0.08);
  return Math.min(s.type === 'nvme' ? (NVME_LIMIT[s.pcieGen] ?? 3500) : 550, raw);
}

function computeStorage(s: StorageSpec, ctx: DesignContext): Result {
  const def = storageById(s.type);
  const y = ctx.year;
  const seq = storageSeq(s, y);
  const hdd = s.type === 'hdd';
  const nvme = s.type === 'nvme';
  const randK = hdd
    ? 0.08 * (s.rpm / 7200) * (1 + (s.cacheMB / 256) * 0.3)
    : 15 * s.channels * NAND_PERF[s.nand] * (s.dram ? 1.5 : 1) * (nvme ? 2 : 1) * (1 + Math.max(0, y - 2008) * 0.1);
  const media = declinedCost(def.costPerGB, y - def.year, def.decline, 0) * s.capacityGB * ctx.materialCost;
  const extras = hdd
    ? s.cacheMB * 0.05 + (s.rpm === 10000 ? 25 : 0)
    : (s.dram ? 3 : 0) + s.channels * 1.5 + (nvme ? Math.max(0, s.pcieGen - 3) * 4 : 0);
  const mediaMult = hdd ? ({ 5400: 0.9, 7200: 1, 10000: 1.6 } as Record<number, number>)[s.rpm] ?? 1 : NAND_COST[s.nand];
  const quality = ctx.quality + (hdd ? 0 : (s.dram ? 2 : 0) + (s.nand === 'slc' ? 3 : s.nand === 'qlc' ? -4 : 0));
  return finish(ctx, { storSeq: seq, storRand: randK, storCap: s.capacityGB, storMix: Math.sqrt(s.capacityGB * seq) }, {
    cost: (media * mediaMult + def.fixed * 0.8 + extras) * ctx.priceIndex,
    power: (hdd ? 4 + s.rpm / 1800 : 2 + s.channels * 0.4 + (nvme ? s.pcieGen * 0.8 : 0)) * ctx.powerMult,
    thermal: hdd ? 80 - (s.rpm > 7200 ? 15 : 0) : 90 - (nvme ? Math.max(0, s.pcieGen - 3) * 12 : 0),
    durability: hdd ? 55 - (s.rpm > 7200 ? 8 : 0) + quality * 0.15 : NAND_LIFE[s.nand] + (s.dram ? 3 : 0),
    quality,
    devDays: 35,
    difficulty: hdd ? 30 + (s.rpm > 7200 ? 15 : 0) : 25 + s.channels * 3 + (nvme ? s.pcieGen * 3 : 0),
  });
}

export const PSU_EFFICIENCY: Record<PsuSpec['tier'], number> = { basic: 0.72, bronze: 0.82, gold: 0.87, platinum: 0.9, titanium: 0.92 };
const PSU_COST_MULT: Record<PsuSpec['tier'], number> = { basic: 1, bronze: 1.15, gold: 1.4, platinum: 1.75, titanium: 2.2 };
const PSU_TIER_Q: Record<PsuSpec['tier'], number> = { basic: -8, bronze: 0, gold: 3, platinum: 5, titanium: 7 };
const PSU_TIER_IDX: Record<PsuSpec['tier'], number> = { basic: 0, bronze: 1, gold: 2, platinum: 3, titanium: 4 };

function computePsu(s: PsuSpec, ctx: DesignContext): Result {
  const eff = PSU_EFFICIENCY[s.tier];
  const mod = { none: 1, semi: 1.04, full: 1.08 }[s.modular];
  const score = s.watts * (eff / 0.8) ** 3 * mod * (s.protections ? 1.1 : 1) * (s.fanMm / 120) ** 0.2;
  const quality = ctx.quality + PSU_TIER_Q[s.tier] + (s.protections ? 6 : -6);
  return finish(ctx, { psuScore: score, psuPower: s.watts }, {
    cost: (s.watts * 0.055 * PSU_COST_MULT[s.tier] + 10 + { none: 0, semi: 5, full: 10 }[s.modular] + (s.fanMm >= 140 ? 2 : 0) + (s.protections ? 4 : 0) + (s.formFactor === 'sfx' ? 12 : 0)) * ctx.priceIndex * ctx.materialCost,
    power: s.watts * (1 - eff) * 0.5,
    thermal: 50 + eff * 45 - (s.formFactor === 'sfx' ? 10 : 0) + (s.fanMm - 120) / 10,
    durability: 45 + PSU_TIER_IDX[s.tier] * 8 + (s.protections ? 12 : 0) + (s.fanMm >= 135 ? 4 : 0),
    quality,
    devDays: 30 + PSU_TIER_IDX[s.tier] * 3,
    difficulty: 15 + PSU_TIER_IDX[s.tier] * 8 + (s.formFactor === 'sfx' ? 12 : 0),
  });
}

/** Heat (W) a case can move out of the system. */
export function caseCoolingW(s: CaseSpec): number {
  return { mini: 150, mid: 300, full: 420 }[s.size] * { closed: 0.8, vented: 1, mesh: 1.25 }[s.airflow] * (1 + 0.12 * s.fans) * (s.material === 'glass' ? 0.92 : 1);
}

function computeCase(s: CaseSpec, ctx: DesignContext): Result {
  const cooling = caseCoolingW(s);
  const build = { steel: 200, aluminum: 320, glass: 290 }[s.material] + (s.toolless ? 40 : 0) + (s.dustFilters ? 40 : 0) + (s.rgb ? 50 : 0) + s.radiatorMm * 0.15 + { mini: 0, mid: 20, full: 40 }[s.size];
  const cost = { mini: 28, mid: 35, full: 65 }[s.size] * { steel: 1, aluminum: 1.9, glass: 1.35 }[s.material] + s.fans * 2.5 + { closed: 0, vented: 2, mesh: 6 }[s.airflow] + (s.dustFilters ? 3 : 0) + (s.toolless ? 4 : 0) + (s.rgb ? 10 : 0) + s.radiatorMm / 50;
  return finish(ctx, { caseCooling: cooling, caseBuild: build }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: s.fans * 1.5 + (s.rgb ? 4 : 0),
    thermal: cooling / 4.5,
    durability: 70 + { steel: 10, aluminum: 12, glass: 0 }[s.material],
    quality: ctx.quality + (s.toolless ? 3 : 0) + (s.dustFilters ? 3 : 0),
    devDays: 25,
    difficulty: 10 + (s.material === 'aluminum' ? 15 : s.material === 'glass' ? 10 : 0),
  });
}

/** Heat (W) a cooler can dissipate from a CPU. */
export function coolerCapacityW(s: CoolerSpec): number {
  const base = s.type === 'lowProfile' ? 35 + 10 * s.heatpipes : s.type === 'tower' ? 60 + 20 * s.heatpipes : s.type === 'dualTower' ? 100 + 22 * s.heatpipes : 80 + 0.55 * s.radiatorMm;
  return base * (s.fanMm / 120) ** 0.6 * (s.fans >= 3 ? 1.18 : s.fans === 2 ? 1.12 : 1) * (s.copperBase ? 1.08 : 1);
}

function computeCooler(s: CoolerSpec, ctx: DesignContext): Result {
  const capacity = coolerCapacityW(s);
  const aio = s.type === 'aio';
  const noise = 18 + (120 / s.fanMm) * 12 + s.fans * 2 + (aio ? 4 : 0);
  const cost = (s.type === 'lowProfile' ? 6 + s.heatpipes * 1.5 : s.type === 'tower' ? 10 + s.heatpipes * 3 : s.type === 'dualTower' ? 22 + s.heatpipes * 3.5 : 35 + s.radiatorMm * 0.12) + s.fans * (s.fanMm / 120) * 3 + (s.copperBase ? 4 : 0) + (s.rgb ? 8 : 0);
  return finish(ctx, { coolCapacity: capacity, coolQuiet: (capacity * 30) / noise }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: s.fans * 1.5 + (aio ? 4 : 0) + (s.rgb ? 3 : 0),
    thermal: capacity / 2.5,
    durability: aio ? 65 : 88,
    quality: ctx.quality + (s.copperBase ? 2 : 0),
    devDays: aio ? 35 : 22,
    difficulty: aio ? 35 : 10 + s.heatpipes * 2,
  });
}

/** Sustained CPU power (W) a board's voltage regulators can deliver. */
export const boardVrmW = (s: MotherboardSpec): number => s.vrmPhases * 25;

function computeMotherboard(s: MotherboardSpec, ctx: DesignContext): Result {
  const chipIdx = { basic: 0, mainstream: 1, performance: 2, workstation: 3 }[s.chipset];
  const lanPts = { '1g': 0, '2.5g': 30, '10g': 60 }[s.lan];
  const features = s.pcieGen * 60 + s.m2Slots * 35 + s.usbPorts * 8 + (s.wifi ? 50 : 0) + lanPts + s.memSlots * 12 + (s.overclock ? 60 : 0) + chipIdx * 45 + (s.rgb ? 20 : 0) + 40;
  const cost =
    { itx: 55, matx: 38, atx: 48, eatx: 110 }[s.formFactor] + [6, 14, 30, 70][chipIdx]! + s.vrmPhases * 2.8 + s.pcieGen * 3 + s.m2Slots * 5 + s.usbPorts * 0.8 +
    (s.wifi ? 12 : 0) + { '1g': 0, '2.5g': 8, '10g': 35 }[s.lan] + s.memSlots * 1.5 + (s.overclock ? 4 : 0) + (s.rgb ? 8 : 0);
  return finish(ctx, { boardFeatures: features, boardPower: boardVrmW(s) }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: (8 + [0, 2, 5, 10][chipIdx]! + (s.wifi ? 2 : 0) + (s.lan === '10g' ? 5 : 0)) * ctx.powerMult,
    thermal: 75 + Math.min(20, s.vrmPhases * 1.2) - chipIdx * 3,
    durability: 65 + Math.min(20, s.vrmPhases) + (s.formFactor === 'itx' ? -5 : 0),
    quality: ctx.quality + (s.vrmPhases >= 8 ? 3 : 0),
    devDays: 45 + chipIdx * 6,
    difficulty: 20 + chipIdx * 10 + (s.formFactor === 'itx' ? 12 : 0) + s.pcieGen * 2,
  });
}

export function computePart(spec: PartSpec, ctx: DesignContext): Result {
  switch (spec.kind) {
    case 'motherboard':
      return computeMotherboard(spec, ctx);
    case 'ram':
      return computeRam(spec, ctx);
    case 'storage':
      return computeStorage(spec, ctx);
    case 'psu':
      return computePsu(spec, ctx);
    case 'case':
      return computeCase(spec, ctx);
    case 'cooler':
      return computeCooler(spec, ctx);
  }
}

// ---------------------------------------------------------------- systems integration

/** What a pre-built system needs to know about a fitted part. */
export function partAttrs(spec: PartSpec, year: number): Record<string, number | string> {
  switch (spec.kind) {
    case 'motherboard':
      return { memType: spec.memType, formFactor: spec.formFactor, vrmW: boardVrmW(spec), memSlots: spec.memSlots, m2Slots: spec.m2Slots };
    case 'ram':
      return { memType: spec.memType, totalGB: spec.moduleGB * spec.modules, modules: spec.modules, speedF: round((1 + 0.12 * spec.speedBin) * RAM_LAT[spec.timing], 3) };
    case 'storage':
      return { type: spec.type, capacityGB: spec.capacityGB, seq: round(storageSeq(spec, year), 1) };
    case 'psu':
      return { watts: spec.watts, tier: spec.tier, formFactor: spec.formFactor };
    case 'case':
      return { size: spec.size, cooling: round(caseCoolingW(spec), 1), radiatorMm: spec.radiatorMm };
    case 'cooler':
      return { type: spec.type, capacity: round(coolerCapacityW(spec), 1), radiatorMm: spec.type === 'aio' ? spec.radiatorMm : 0 };
  }
}

/** Board form factors each case size accepts. */
export const CASE_FITS: Record<CaseSpec['size'], ReadonlyArray<MotherboardSpec['formFactor']>> = {
  mini: ['itx'],
  mid: ['itx', 'matx', 'atx'],
  full: ['itx', 'matx', 'atx', 'eatx'],
};

export const isPartCategory = (c: string): c is PartCategory => ['motherboard', 'ram', 'storage', 'psu', 'case', 'cooler'].includes(c);

export type { ComponentRef };
