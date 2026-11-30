/**
 * Graphics card design model: shader throughput vs. memory bandwidth, VRAM capacity pressure
 * that grows over the years, a power limit, and a cooler that must actually remove the heat.
 */
import { clamp, finite, round } from '../core/math';
import type { GpuSpec, ProductStats } from '../core/types';
import { declinedCost, gpuMemById, gpuUarch, nodeByNm } from '../data/hardware';
import type { Capabilities } from './capabilities';
import { dieEconomics, type DesignContext, type DesignIssue } from './cpu';

export const COOLER_CAPACITY: Record<GpuSpec['cooler'], (fans: number) => number> = {
  passive: () => 40,
  blower: () => 200,
  axial: (fans) => 110 + 85 * fans,
  vapor: (fans) => 200 + 95 * fans,
};

const COOLER_COST: Record<GpuSpec['cooler'], (fans: number) => number> = {
  passive: () => 3,
  blower: () => 10,
  axial: (fans) => 8 + 6 * fans,
  vapor: (fans) => 25 + 6 * fans,
};

/** VRAM a 1080p game of the era wants, in GB. */
export function vramNeed(year: number): number {
  return 0.25 * 2 ** ((year - 2005) / 3.5);
}

export function gpuClockCeilingMHz(nodeNm: number): number {
  return nodeByNm(nodeNm).fmaxGHz * 0.5 * 1000;
}

export function effectiveBusWidth(spec: Pick<GpuSpec, 'memType' | 'busWidth'>): number {
  return gpuMemById(spec.memType).hbm ? 4096 : spec.busWidth;
}

export function validateGpu(spec: GpuSpec, caps: Capabilities): DesignIssue[] {
  const issues: DesignIssue[] = [];
  const need = (ok: boolean, key: string, params?: Record<string, string | number>) => {
    if (!ok) issues.push({ level: 'error', key, params });
  };
  need(caps.categories.has('gpu'), 'issue.lockedCategory');
  need(caps.nodes.includes(spec.nodeNm), 'issue.lockedNode', { nm: spec.nodeNm });
  need(spec.uarchGen >= 1 && spec.uarchGen <= caps.gpuUarch, 'issue.lockedUarch');
  need(spec.shaders >= 1 && spec.shaders <= caps.maxShaders, 'issue.tooManyShaders');
  need(caps.gpuMemTypes.includes(spec.memType), 'issue.lockedMem', { mem: spec.memType });
  const mem = gpuMemById(spec.memType);
  need(spec.vramGB > 0 && spec.vramGB <= mem.maxGB, 'issue.vramMax', { gb: mem.maxGB });
  need(mem.hbm === true || caps.busWidths.includes(spec.busWidth), 'issue.busWidth');
  need(!spec.rtCores || caps.features.has('rt'), 'issue.lockedFeature', { f: 'Ray Tracing' });
  need(!spec.aiCores || caps.features.has('aicores'), 'issue.lockedFeature', { f: 'AI cores' });
  need(spec.cooler !== 'vapor' || caps.features.has('vapor'), 'issue.lockedFeature', { f: 'Vapor chamber' });
  need(spec.baseMHz > 0 && spec.baseMHz <= spec.boostMHz, 'issue.baseAboveBoost');
  if (caps.nodes.includes(spec.nodeNm)) {
    const ceil = gpuClockCeilingMHz(spec.nodeNm);
    if (spec.boostMHz > ceil * 1.1) issues.push({ level: 'error', key: 'issue.clockCeiling', params: { ghz: round((ceil * 1.1) / 1000, 2) } });
    else if (spec.boostMHz > ceil) issues.push({ level: 'warning', key: 'issue.overClock' });
  }
  return issues;
}

export function computeGpu(spec: GpuSpec, ctx: DesignContext): { stats: ProductStats; issues: DesignIssue[]; sustainedMHz: number } {
  const issues: DesignIssue[] = [];
  const node = nodeByNm(spec.nodeNm);
  const ua = gpuUarch(spec.uarchGen);
  const mem = gpuMemById(spec.memType);
  const bus = effectiveBusWidth(spec);

  // ---------- die
  const extras = (spec.rtCores ? 0.15 : 0) + (spec.aiCores ? 0.1 : 0);
  const transistorsM = spec.shaders * ua.shaderMTr * (1 + extras) + bus * 0.4 + 30;
  const area = transistorsM / node.density;
  const die = dieEconomics(area, spec.nodeNm, ctx);

  // ---------- power & cooling
  const ceil = node.fmaxGHz * 0.5;
  const vAt = (ghz: number) => node.voltage * (0.85 + 0.3 * (ghz / ceil));
  const coreW = (ghz: number) => spec.shaders * ua.shaderMTr * (1 + extras * 0.5) * node.cap * ghz * vAt(ghz) ** 2 * ctx.powerMult;
  const memW = spec.vramGB * (mem.hbm ? 1 : 1.6) + 4;
  const boardW = 12;
  const limit = Math.min(spec.tbpW, COOLER_CAPACITY[spec.cooler](spec.fans));
  let ghz = spec.boostMHz / 1000;
  if (coreW(ghz) + memW + boardW > limit) {
    let lo = 0.001;
    let hi = ghz;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (coreW(mid) + memW + boardW > limit) hi = mid;
      else lo = mid;
    }
    ghz = lo;
    if (ghz * 1000 < spec.baseMHz * 0.98) issues.push({ level: 'warning', key: 'issue.gpuThrottle' });
  }
  const powerW = coreW(ghz) + memW + boardW;
  const coolerCap = COOLER_CAPACITY[spec.cooler](spec.fans);
  if (coreW(spec.baseMHz / 1000) + memW + boardW > coolerCap) issues.push({ level: 'warning', key: 'issue.coolerWeak' });

  // ---------- performance
  const compute = spec.shaders * ghz * ua.eff; // abstract GFLOP-ish
  const bandwidth = (bus / 8) * mem.gbps; // GB/s
  const raster = 100 * compute ** 0.72 * (bandwidth * 4) ** 0.28;
  const need = vramNeed(ctx.year);
  const vramPen = (want: number) => Math.min(1, spec.vramGB / want) ** 0.6;
  const fps1080 = raster * 0.35 * vramPen(need);
  const fps1440 = raster * 0.22 * vramPen(need * 1.4);
  const fps4k = raster * 0.1 * vramPen(need * 2.2);
  const ray = raster * (spec.rtCores ? 0.55 : 0.08);
  const neuro = 100 * compute * (spec.aiCores ? 2.5 : 0.6);
  const prism = 100 * (compute * 0.8 * vramPen(need * 2) + (spec.target === 'professional' ? compute * 0.15 : 0));

  // ---------- thermal, quality, cost
  const headroom = coolerCap / Math.max(1, powerW);
  const overclock = Math.max(0, spec.boostMHz / 1000 / ceil - 1);
  const thermal = clamp(30 + 45 * Math.min(1.5, headroom) - overclock * 150, 0, 100);
  const quality = clamp(ctx.quality - overclock * 120, 0, 100);
  const durability = clamp(50 + quality * 0.35 + thermal * 0.3 - overclock * 200, 0, 100);
  const vramCost = declinedCost(mem.costPerGB, ctx.year - mem.year, 0.75, 0.1) * spec.vramGB * ctx.priceIndex * ctx.materialCost;
  const pcb = (18 + (bus > 1024 ? 60 : (bus / 32) * 6)) * ctx.priceIndex;
  const vrm = 0.06 * spec.tbpW * ctx.priceIndex;
  const cooler = COOLER_COST[spec.cooler](spec.fans) * ctx.priceIndex;
  const packaging = (3 + area * 0.02 + (mem.hbm ? 40 : 0)) * ctx.priceIndex;
  const unitCost = (die.cost + vramCost + pcb + vrm + cooler + packaging + 6 * ctx.priceIndex) * ctx.costMult;

  const complexity = Math.log2(1 + spec.shaders / 64) + (spec.rtCores ? 1 : 0) + (spec.aiCores ? 0.8 : 0) + (mem.hbm ? 0.8 : 0);
  const devDays = Math.round(75 + complexity * 10);
  const devCost = devDays * 1500 * ctx.priceIndex * (1 + complexity * 0.2);
  const difficulty = clamp((1 - die.yieldRate) * 100 + Math.max(0, node.year + 2 - ctx.year) * 8, 0, 100);

  return {
    stats: {
      bench: {
        vista1080: round(finite(fps1080), 1),
        vista1440: round(finite(fps1440), 1),
        vista4k: round(finite(fps4k), 1),
        raybench: round(finite(ray), 1),
        neuroGpu: round(finite(neuro), 1),
        prismGpu: round(finite(prism), 1),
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
      transistorsM: round(transistorsM, 1),
      yield: round(die.yieldRate, 3),
    },
    issues,
    sustainedMHz: Math.round(ghz * 1000),
  };
}
