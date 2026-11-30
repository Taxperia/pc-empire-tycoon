/**
 * CPU design model. Performance comes from micro-architecture IPC, clocks, cache hierarchy,
 * memory bandwidth, power limits and the ISA; cost comes from die area, wafer price and yield.
 * Every number the editor shows is derived here, so the player cannot win by maxing sliders:
 * more cores and clocks mean bigger, hotter, lower-yield and more expensive dies.
 */
import { clamp, finite, round } from '../core/math';
import type { CpuSpec, ProductStats } from '../core/types';
import { cpuUarch, declinedCost, isaById, isaCompat, memById, nodeByNm } from '../data/hardware';
import type { Capabilities } from './capabilities';

export interface DesignContext {
  year: number;
  priceIndex: number;
  materialCost: number;
  costMult: number;
  powerMult: number;
  /** 0..100 product build quality from team + QA research. */
  quality: number;
}

export interface DesignIssue {
  level: 'error' | 'warning';
  key: string;
  params?: Record<string, string | number>;
}

const WAFER_MM2 = 70_000;

/** Defect density (defects per cm²) falls as a process matures. */
export function defectDensity(nodeYear: number, year: number): number {
  return 0.55 * Math.exp(-0.45 * Math.max(0, year - nodeYear)) + 0.07;
}

export function dieEconomics(areaMm2: number, nodeNm: number, ctx: DesignContext) {
  const node = nodeByNm(nodeNm);
  const d0 = defectDensity(node.year, ctx.year);
  const yieldRate = Math.exp(-d0 * (areaMm2 / 100));
  const diesPerWafer = Math.max(1, Math.floor(WAFER_MM2 / (areaMm2 * 1.1)));
  const waferCost = node.waferCost * ctx.priceIndex * ctx.materialCost;
  return { yieldRate, diesPerWafer, cost: waferCost / (diesPerWafer * Math.max(0.02, yieldRate)) };
}

/** Max cores for a target; server parts can double the consumer limit when chiplets exist. */
export function cpuCoreLimit(caps: Capabilities, target: CpuSpec['target'], chiplet: boolean): number {
  let max = caps.maxCores;
  if (chiplet) max *= 2;
  if (target === 'server') max *= 2;
  return max;
}

export function validateCpu(spec: CpuSpec, caps: Capabilities): DesignIssue[] {
  const issues: DesignIssue[] = [];
  const need = (ok: boolean, key: string, params?: Record<string, string | number>) => {
    if (!ok) issues.push({ level: 'error', key, params });
  };
  need(caps.nodes.includes(spec.nodeNm), 'issue.lockedNode', { nm: spec.nodeNm });
  need(caps.isas.includes(spec.arch), 'issue.lockedIsa', { isa: spec.arch });
  need(spec.uarchGen >= 1 && spec.uarchGen <= caps.cpuUarch, 'issue.lockedUarch');
  need(spec.cores >= 1 && spec.cores <= cpuCoreLimit(caps, spec.target, spec.chiplet), 'issue.tooManyCores');
  need(caps.memTypes.includes(spec.memType), 'issue.lockedMem', { mem: spec.memType });
  need(spec.memChannels >= 1 && spec.memChannels <= caps.memChannels * (spec.target === 'server' ? 2 : 1), 'issue.memChannels');
  need(spec.l2KBPerCore <= caps.maxL2KB, 'issue.l2');
  need(spec.l3MB <= caps.maxL3PerCore * spec.cores * (spec.cache3d ? 3 : 1) + 1e-9, 'issue.l3');
  need(!spec.smt || caps.features.has('smt'), 'issue.lockedFeature', { f: 'SMT' });
  need(!spec.igpu || caps.features.has('igpu'), 'issue.lockedFeature', { f: 'iGPU' });
  need(!spec.chiplet || caps.features.has('chiplet'), 'issue.lockedFeature', { f: 'Chiplet' });
  need(!spec.cache3d || (caps.features.has('cache3d') && spec.chiplet), 'issue.lockedFeature', { f: '3D Cache' });
  need(!spec.npu || caps.features.has('npu'), 'issue.lockedFeature', { f: 'NPU' });
  need(spec.baseGHz > 0 && spec.baseGHz <= spec.boostGHz, 'issue.baseAboveBoost');
  need(spec.tdpW >= 1, 'issue.tdp');
  const node = caps.nodes.includes(spec.nodeNm) ? nodeByNm(spec.nodeNm) : null;
  if (node && spec.boostGHz > node.fmaxGHz * 1.1) issues.push({ level: 'error', key: 'issue.clockCeiling', params: { ghz: round(node.fmaxGHz * 1.1, 2) } });
  else if (node && spec.boostGHz > node.fmaxGHz) issues.push({ level: 'warning', key: 'issue.overClock' });
  if (isaById(spec.arch).bits < 64 && memById(spec.memType).sizes.some((s) => s > 4)) {
    issues.push({ level: 'warning', key: 'issue.addressSpace' });
  }
  return issues;
}

export interface CpuDerived {
  stats: ProductStats;
  /** Sustained all-core clock under the TDP limit. */
  allCoreGHz: number;
  issues: DesignIssue[];
}

export function computeCpu(spec: CpuSpec, ctx: DesignContext): CpuDerived {
  const issues: DesignIssue[] = [];
  const node = nodeByNm(spec.nodeNm);
  const ua = cpuUarch(spec.uarchGen);
  const isa = isaById(spec.arch);
  const mem = memById(spec.memType);
  const cores = Math.max(1, Math.round(spec.cores));

  // ---------- transistor budget & die
  const l2MTr = (spec.l2KBPerCore / 1024) * 50;
  const coreMTr = ua.coreMTr + l2MTr;
  const uncoreMTr = ua.coreMTr * 0.6 + spec.memChannels * ua.coreMTr * 0.05;
  const l3MTr = spec.l3MB * 52;
  const igpuMTr = spec.igpu ? ua.coreMTr * 3 : 0;
  const npuMTr = spec.npu ? 160 : 0;
  const transistorsM = cores * coreMTr + uncoreMTr + l3MTr + igpuMTr + npuMTr;
  const area = transistorsM / node.density;

  let dieCost: number;
  let yieldRate: number;
  if (spec.chiplet) {
    // Cores + L3 on compute dies of up to 8 cores; I/O on a separate die at 1.6x area/transistor.
    const ccds = Math.ceil(cores / 8);
    const ccdArea = (Math.min(8, cores) * coreMTr + l3MTr / ccds) / node.density;
    const ioArea = ((uncoreMTr + igpuMTr + npuMTr) / node.density) * 1.6;
    const ccd = dieEconomics(ccdArea, spec.nodeNm, ctx);
    const io = dieEconomics(ioArea, spec.nodeNm, ctx);
    dieCost = ccd.cost * ccds + io.cost * 0.7;
    yieldRate = ccd.yieldRate;
  } else {
    const d = dieEconomics(area, spec.nodeNm, ctx);
    dieCost = d.cost;
    yieldRate = d.yieldRate;
  }

  // ---------- power
  const vAt = (ghz: number) => node.voltage * (0.85 + 0.3 * (ghz / node.fmaxGHz));
  const corePowerAt = (ghz: number) => coreMTr * node.cap * ghz * vAt(ghz) ** 2 * ua.power * isa.power * ctx.powerMult;
  const staticShare = 1.12;
  const uncoreW = (uncoreMTr + l3MTr * 0.15 + igpuMTr * 0.3 + npuMTr * 0.2) * node.cap * spec.boostGHz * 0.4 * node.voltage ** 2 * ctx.powerMult;
  const allCoreTarget = spec.boostGHz * (cores > 1 ? 0.92 : 1);
  const fullPower = (cores * corePowerAt(allCoreTarget) + uncoreW) * staticShare;
  let allCoreGHz = allCoreTarget;
  if (fullPower > spec.tdpW) {
    // P ~ f * V(f)^2: solve by bisection for the clock that fits the power limit.
    let lo = 0.01 * allCoreTarget;
    let hi = allCoreTarget;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      const p = (cores * corePowerAt(mid) + uncoreW) * staticShare;
      if (p > spec.tdpW) hi = mid;
      else lo = mid;
    }
    allCoreGHz = lo;
    if (allCoreGHz < spec.baseGHz * 0.98) issues.push({ level: 'warning', key: 'issue.tdpBelowBase' });
  }
  const powerW = Math.min(fullPower, Math.max(spec.tdpW, (cores * corePowerAt(spec.baseGHz) + uncoreW) * staticShare));

  // ---------- performance
  const cacheF = 1 + 0.08 * Math.log2(1 + spec.l2KBPerCore / 256) + 0.06 * Math.log2(1 + spec.l3MB / cores) + (spec.cache3d ? 0.03 : 0);
  const bw = mem.bw * spec.memChannels;
  const ipc = ua.ipc * isa.ipc;
  const memST = Math.min(1, bw / (ipc * spec.boostGHz * 0.4)) ** 0.15;
  const memMT = Math.min(1, bw / (cores * ipc * allCoreGHz * 0.3)) ** 0.3;
  const chipletPenalty = spec.chiplet ? 0.97 : 1;
  const st = 1000 * ipc * spec.boostGHz * cacheF * memST * chipletPenalty;
  const mt = (st / spec.boostGHz) * allCoreGHz * cores ** 0.95 * (spec.smt ? 1.22 : 1) * memMT;
  const gameThreads = Math.min(cores, 8);
  const arena = st * (0.45 + 0.2 * Math.log2(gameThreads + 1)) * (spec.cache3d ? 1.15 : 1) * (0.9 + 0.1 * memMT);
  const compile = mt * (0.75 + 0.25 * cacheF);
  const neuro = mt * 0.25 + (spec.npu ? st * 6 : 0);
  const server = mt * (spec.memChannels / 2) ** 0.3 * (spec.target === 'server' ? 1.15 : 1);
  const compat = isaCompat(isa, ctx.year);

  // ---------- thermals, quality, cost
  const density = powerW / Math.max(1, area);
  const overclock = Math.max(0, spec.boostGHz / node.fmaxGHz - 1);
  const thermal = clamp(100 - 40 * Math.max(0, density - 0.5) - 0.18 * Math.max(0, powerW - 65) - overclock * 200, 0, 100);
  const quality = clamp(ctx.quality - overclock * 150, 0, 100);
  const durability = clamp(55 + quality * 0.35 + thermal * 0.25 - overclock * 250, 0, 100);
  const packaging = (2 + area * 0.02 + (spec.chiplet ? 8 : 0) + (spec.cache3d ? 15 : 0)) * ctx.priceIndex;
  const boxAndCooler = (spec.tdpW <= 125 && spec.target !== 'server' ? 7 : 3) * ctx.priceIndex;
  const test = 1.5 * ctx.priceIndex;
  const unitCost = (dieCost + packaging + boxAndCooler + test) * ctx.costMult;

  const complexity = Math.log2(1 + cores) + (spec.chiplet ? 1 : 0) + (spec.igpu ? 0.6 : 0) + (spec.npu ? 0.6 : 0) + (spec.cache3d ? 0.5 : 0);
  const devDays = Math.round(70 + complexity * 14);
  const devCost = devDays * 1500 * ctx.priceIndex * (1 + complexity * 0.25);
  const difficulty = clamp((1 - yieldRate) * 100 + Math.max(0, node.year + 2 - ctx.year) * 8, 0, 100);

  const stats: ProductStats = {
    bench: {
      forgeST: round(finite(st * compat), 1),
      forgeMT: round(finite(mt * compat), 1),
      arena: round(finite(arena * compat), 1),
      prism: round(finite(mt * 0.98 * compat), 1),
      compile: round(finite(compile * compat), 1),
      neuro: round(finite(neuro * compat), 1),
      server: round(finite(server), 1),
    },
    powerW: round(finite(powerW), 1),
    thermal: round(finite(thermal), 1),
    durability: round(finite(durability), 1),
    quality: round(finite(quality), 1),
    unitCost: round(finite(unitCost, 1e9), 2),
    devCost: Math.round(finite(devCost)),
    devDays,
    difficulty: round(finite(difficulty), 1),
    dieMm2: round(area, 1),
    transistorsM: round(transistorsM, 2),
    yield: round(yieldRate, 3),
  };
  return { stats, allCoreGHz: round(allCoreGHz, 2), issues };
}

/** Memory cost per GB at a given year, used by systems and by the editor's memory hints. */
export function memoryCostPerGB(memType: string, year: number, priceIndex: number): number {
  const m = memById(memType);
  // DRAM prices fell ~40%/year until the early 2000s and ~18%/year since.
  let f = 1;
  for (let y = m.year + 1; y <= year; y++) f *= y < 2003 ? 0.6 : 0.82;
  return m.costPerGB * Math.max(0.02, f) * priceIndex;
}
