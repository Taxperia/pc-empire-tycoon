/**
 * Automatic designers. AI companies use these to create products, the editor uses them as
 * "start from a template" presets, and the engine uses them to build an era reference product
 * (for normalising system benchmarks). Same rules as the player: everything goes through
 * capabilities + the shared calculators.
 */
import { round } from '../core/math';
import type { CpuSpec, GpuSpec, Strategy } from '../core/types';
import { BUS_WIDTHS, GPU_MEMORY, VRAM_SIZES, nodeByNm } from '../data/hardware';
import { capabilitiesOf, techsUpToYear, type Capabilities } from './capabilities';
import { computeCpu, cpuCoreLimit, type DesignContext } from './cpu';
import { COOLER_CAPACITY, computeGpu, vramNeed } from './gpu';

export type Tier = 'budget' | 'mainstream' | 'enthusiast' | 'pro';

/** Typical high-end desktop CPU power envelope of an era (W). */
const TDP_ANCHORS: ReadonlyArray<[number, number]> = [[1978, 4], [1990, 8], [1995, 18], [2000, 60], [2004, 115], [2010, 130], [2020, 170], [2030, 200]];

export function eraTdp(year: number): number {
  let prev = TDP_ANCHORS[0] as [number, number];
  for (const a of TDP_ANCHORS) {
    if (year <= a[0]) return prev[1] + ((a[1] - prev[1]) * (year - prev[0])) / Math.max(1, a[0] - prev[0]);
    prev = a;
  }
  return prev[1];
}

const TIER_TDP: Record<Tier, number> = { budget: 0.45, mainstream: 0.7, enthusiast: 1, pro: 1.6 };

export const L2_OPTIONS = [0, 64, 128, 256, 512, 1024, 2048, 3072];

const snapDown = (value: number, options: readonly number[]): number => {
  let best = options[0] as number;
  for (const o of options) if (o <= value + 1e-9) best = o;
  return best;
};

const snapNear = (value: number, options: readonly number[]): number =>
  options.reduce((best, o) => (Math.abs(Math.log(o / value)) < Math.abs(Math.log(best / value)) ? o : best), options[0] as number);

/** `mobile` designs a laptop processor: same technology, a fraction of the desktop power envelope. */
export function designCpu(caps: Capabilities, tier: Tier, strategy: Strategy, ctx: DesignContext, mobile = false): CpuSpec | null {
  if (caps.nodes.length === 0 || caps.cpuUarch === 0 || caps.memTypes.length === 0 || caps.isas.length === 0) return null;
  const nodeNm = caps.nodes[caps.nodes.length - 1] as number;
  const node = nodeByNm(nodeNm);
  const server = tier === 'pro' && !mobile;
  const target: CpuSpec['target'] = mobile ? 'laptop' : server ? 'server' : 'desktop';
  const preferArm = strategy === 'efficiency' && caps.isas.includes('arm64') && ctx.year >= 2020;
  const arch = preferArm ? 'arm64' : (['x86-64', 'x86-32', 'x86-16'].find((a) => caps.isas.includes(a)) ?? (caps.isas[0] as string));
  const chiplet = !mobile && caps.features.has('chiplet') && (server || tier === 'enthusiast');
  const limit = cpuCoreLimit(caps, target, chiplet);
  const share = { budget: 0.25, mainstream: 0.5, enthusiast: 1, pro: 1 }[tier];
  let cores = Math.max(1, Math.round(limit * share * (mobile ? 0.6 : 1)));
  if (cores > 2 && cores % 2) cores += 1;
  cores = Math.min(cores, limit);
  const clockShare = { budget: 0.82, mainstream: 0.92, enthusiast: 1, pro: 0.75 }[tier] * (strategy === 'efficiency' ? 0.9 : 1);
  const boostGHz = round(node.fmaxGHz * clockShare, 3);
  const cacheShare = { budget: 0.5, mainstream: 0.75, enthusiast: 1, pro: 1 }[tier];
  const memChannels = server ? caps.memChannels * 2 : Math.min(caps.memChannels, 2);
  const spec: CpuSpec = {
    kind: 'cpu',
    target,
    arch,
    uarchGen: caps.cpuUarch,
    nodeNm,
    cores,
    smt: caps.features.has('smt') && tier !== 'budget',
    baseGHz: round(boostGHz * (server ? 0.7 : 0.75), 3),
    boostGHz,
    l2KBPerCore: snapDown(caps.maxL2KB * cacheShare, L2_OPTIONS),
    l3MB: Math.round(caps.maxL3PerCore * cores * cacheShare),
    memType: caps.memTypes[caps.memTypes.length - 1] as string,
    memChannels,
    tdpW: 10_000,
    igpu: caps.features.has('igpu') && (mobile || tier === 'budget' || tier === 'mainstream'),
    chiplet,
    cache3d: !mobile && caps.features.has('cache3d') && tier === 'enthusiast' && (strategy === 'gamer' || strategy === 'performance'),
    npu: caps.features.has('npu') && !server && strategy !== 'budget',
  };
  if (spec.cache3d) spec.l3MB = Math.round(spec.l3MB + 64);
  const uncapped = computeCpu(spec, ctx).stats.powerW;
  const tdpShare = { budget: 0.8, mainstream: 0.85, enthusiast: 1, pro: 0.9 }[tier] * (strategy === 'efficiency' ? 0.75 : 1);
  const envelope = eraTdp(ctx.year) * TIER_TDP[tier] * (strategy === 'efficiency' ? 0.75 : 1) * (mobile ? 0.3 : 1);
  const tdp = Math.min(uncapped * tdpShare, envelope);
  spec.tdpW = tdp >= 10 ? Math.round(tdp / 5) * 5 : Math.max(1, Math.round(tdp * 2) / 2);
  // Rate the base clock at what the power limit can actually sustain.
  const sustained = computeCpu(spec, ctx).allCoreGHz;
  spec.baseGHz = round(Math.max(0.001, Math.min(spec.baseGHz, sustained * 0.98)), 3);
  return spec;
}

export function designGpu(caps: Capabilities, tier: Tier, strategy: Strategy, ctx: DesignContext): GpuSpec | null {
  if (!caps.categories.has('gpu') || caps.gpuUarch === 0 || caps.maxShaders === 0 || caps.nodes.length === 0) return null;
  const nodeNm = caps.nodes[caps.nodes.length - 1] as number;
  const node = nodeByNm(nodeNm);
  const pro = tier === 'pro';
  const mems = GPU_MEMORY.filter((m) => caps.gpuMemTypes.includes(m.id));
  const gddr = mems.filter((m) => !m.hbm).sort((a, b) => b.year - a.year)[0];
  const hbm = mems.filter((m) => m.hbm).sort((a, b) => b.year - a.year)[0];
  const mem = (pro && hbm) || gddr || hbm;
  if (!mem) return null;
  const share = { budget: 0.25, mainstream: 0.5, enthusiast: 1, pro: 0.9 }[tier];
  const shaders = Math.max(1, Math.round(caps.maxShaders * share));
  const vramWant = vramNeed(ctx.year) * { budget: 1, mainstream: 1.5, enthusiast: 2.5, pro: 4 }[tier];
  const vramGB = Math.min(mem.maxGB, snapNear(vramWant, VRAM_SIZES.filter((v) => v <= mem.maxGB)));
  const buses = caps.busWidths.length ? caps.busWidths : [BUS_WIDTHS[0] as number];
  const busIdx = { budget: 0.25, mainstream: 0.55, enthusiast: 1, pro: 1 }[tier];
  const busWidth = buses[Math.max(0, Math.ceil(buses.length * busIdx) - 1)] as number;
  const ceilMHz = node.fmaxGHz * 500;
  const boostMHz = Math.round(ceilMHz * { budget: 0.85, mainstream: 0.92, enthusiast: 1, pro: 0.85 }[tier] * (strategy === 'efficiency' ? 0.92 : 1));
  const vapor = caps.features.has('vapor');
  const cooler: GpuSpec['cooler'] = pro ? 'blower' : tier === 'enthusiast' && vapor ? 'vapor' : 'axial';
  const fans = pro ? 1 : { budget: 1, mainstream: 2, enthusiast: 3, pro: 1 }[tier];
  const spec: GpuSpec = {
    kind: 'gpu',
    target: pro ? 'professional' : 'consumer',
    uarchGen: caps.gpuUarch,
    nodeNm,
    shaders,
    baseMHz: Math.round(boostMHz * 0.8),
    boostMHz,
    memType: mem.id,
    vramGB,
    busWidth,
    rtCores: caps.features.has('rt') && tier !== 'budget',
    aiCores: caps.features.has('aicores') && (tier === 'enthusiast' || pro),
    cooler,
    fans,
    tbpW: 5000,
  };
  const power = computeGpu({ ...spec, tbpW: 5000, cooler: 'vapor', fans: 4 }, ctx).stats.powerW;
  if (power < 40 && tier === 'budget') spec.cooler = 'passive';
  spec.tbpW = Math.max(10, Math.round(Math.min(power, COOLER_CAPACITY[spec.cooler](spec.fans)) / 5) * 5);
  return spec;
}

// ---------------------------------------------------------------- era references

const refCache = new Map<string, { cpu: Record<string, number> | null; gpu: Record<string, number> | null }>();

/** Benchmarks of a mainstream product built with all historical technology of `year`. */
export function eraReference(year: number): { cpu: Record<string, number> | null; gpu: Record<string, number> | null } {
  const y = Math.floor(year);
  const key = String(y);
  const hit = refCache.get(key);
  if (hit) return hit;
  const caps = capabilitiesOf(techsUpToYear(y));
  const ctx: DesignContext = { year: y, priceIndex: 1, materialCost: 1, costMult: 1, powerMult: 1, quality: 60 };
  const c = designCpu(caps, 'mainstream', 'premium', ctx);
  const g = designGpu(caps, 'mainstream', 'premium', ctx);
  const res = { cpu: c ? computeCpu(c, ctx).stats.bench : null, gpu: g ? computeGpu(g, ctx).stats.bench : null };
  refCache.set(key, res);
  return res;
}
