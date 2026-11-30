/**
 * Pre-built desktop systems. A PC is assembled from CPU/GPU products (the player's own or bought
 * from other companies at OEM prices) plus generic parts. Compatibility is enforced here, not just
 * displayed: incompatible systems cannot enter development, and marginal ones get stability
 * penalties that lower quality and reviews.
 */
import { clamp, finite, round } from '../core/math';
import type { ComponentRef, PcSpec, Product, ProductStats } from '../core/types';
import { declinedCost, memById, storageById, storageMaxGB } from '../data/hardware';
import type { Capabilities } from './capabilities';
import { memoryCostPerGB, type DesignContext, type DesignIssue } from './cpu';
import { eraReference } from './designs';

export const PSU_TIERS: PcSpec['psuTier'][] = ['basic', 'bronze', 'gold', 'platinum'];
const PSU_MULT: Record<PcSpec['psuTier'], number> = { basic: 1, bronze: 1.2, gold: 1.5, platinum: 1.9 };
const PSU_QUALITY: Record<PcSpec['psuTier'], number> = { basic: -8, bronze: 0, gold: 4, platinum: 6 };
const CASE_COST: Record<PcSpec['formFactor'], number> = { mini: 35, mid: 45, full: 80 };
const CASE_COOLING: Record<PcSpec['formFactor'], number> = { mini: 220, mid: 450, full: 700 };
const COOLER_COST: Record<PcSpec['cooler'], number> = { stock: 0, tower: 25, aio: 70 };
const COOLER_LIMIT: Record<PcSpec['cooler'], number> = { stock: 95, tower: 200, aio: 300 };

/** OEM price when buying another company's component. */
export const OEM_DISCOUNT = 0.75;

export function componentRef(p: Product, ownerIsBuyer: boolean): ComponentRef {
  const spec = p.spec;
  return {
    productId: p.id,
    companyId: p.companyId,
    name: p.name,
    unitCost: round(ownerIsBuyer ? p.stats.unitCost : p.price * OEM_DISCOUNT, 2),
    memType: spec.kind === 'cpu' ? spec.memType : undefined,
    igpu: spec.kind === 'cpu' ? spec.igpu : undefined,
    powerW: p.stats.powerW,
    bench: { ...p.stats.bench },
  };
}

const RAM_ANCHORS: ReadonlyArray<[number, number]> = [
  [1978, 0.0625 / 1024], [1990, 2 / 1024], [2000, 128 / 1024], [2005, 1], [2010, 4], [2015, 8], [2020, 16], [2025, 32], [2030, 64],
];

/** Typical system memory of an era (log-interpolated), in GB. */
export function recommendedRamGB(year: number): number {
  let prev = RAM_ANCHORS[0] as [number, number];
  if (year <= prev[0]) return prev[1];
  for (const a of RAM_ANCHORS) {
    if (year <= a[0]) return Math.exp(Math.log(prev[1]) + ((Math.log(a[1]) - Math.log(prev[1])) * (year - prev[0])) / (a[0] - prev[0]));
    prev = a;
  }
  return prev[1];
}

export function systemDraw(spec: PcSpec): number {
  return (spec.cpu?.powerW ?? 0) + (spec.gpu?.powerW ?? 0) + 45 + (spec.storageType === 'hdd' ? 10 : 4);
}

export function validatePc(spec: PcSpec, caps: Capabilities, year: number): DesignIssue[] {
  const issues: DesignIssue[] = [];
  const err = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'error', key, params });
  const warn = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'warning', key, params });
  if (!spec.cpu) err('issue.pcNoCpu');
  if (spec.cpu && spec.cpu.memType !== spec.ramType) err('issue.pcRamMismatch', { cpu: spec.cpu.memType ?? '?', ram: spec.ramType });
  if (spec.cpu && !spec.gpu && !spec.cpu.igpu) warn('issue.pcBasicGraphics');
  if (!memById(spec.ramType).sizes.includes(spec.ramGB)) err('issue.pcRamSize');
  if (!caps.storage.includes(spec.storageType)) err('issue.lockedStorage');
  if (spec.storageGB > storageMaxGB(storageById(spec.storageType), year)) err('issue.storageTooBig');
  if (spec.cooler === 'tower' && !caps.features.has('cooler-tower')) err('issue.lockedFeature', { f: 'Tower cooler' });
  if (spec.cooler === 'aio' && !caps.features.has('cooler-aio')) err('issue.lockedFeature', { f: 'AIO' });
  if (spec.psuTier !== 'basic' && !caps.features.has(`psu-${spec.psuTier}`)) err('issue.lockedFeature', { f: `PSU ${spec.psuTier}` });
  const draw = systemDraw(spec);
  if (spec.psuW < draw) err('issue.pcPsuTooSmall', { w: Math.ceil(draw) });
  else if (spec.psuW < draw * 1.3) warn('issue.pcPsuTight', { w: Math.ceil(draw * 1.3) });
  if (spec.cpu && spec.cpu.powerW > COOLER_LIMIT[spec.cooler]) warn('issue.pcCoolerWeak');
  if (draw > CASE_COOLING[spec.formFactor]) warn('issue.pcCaseHot');
  if (spec.ramGB < recommendedRamGB(year) * 0.5) warn('issue.pcLowRam');
  return issues;
}

export function computePc(spec: PcSpec, ctx: DesignContext): { stats: ProductStats; issues: DesignIssue[] } {
  const issues: DesignIssue[] = [];
  const ref = eraReference(ctx.year);
  const cpuB = spec.cpu?.bench ?? {};
  const gpuB = spec.gpu?.bench ?? {};
  const rel = (v: number | undefined, r: number | undefined) => (v && r ? v / r : 0);

  const cpuGame = rel(cpuB.arena, ref.cpu?.arena);
  const cpuST = rel(cpuB.forgeST, ref.cpu?.forgeST);
  const cpuMT = rel(cpuB.forgeMT, ref.cpu?.forgeMT);
  // Integrated graphics sit far below a discrete mainstream card of the era.
  const gpuGame = spec.gpu ? rel(gpuB.vista1080, ref.gpu?.vista1080 ?? gpuB.vista1080) : spec.cpu?.igpu ? 0.12 * Math.max(0.2, cpuST) : 0.05;
  const gpuPro = spec.gpu ? rel(gpuB.prismGpu, ref.gpu?.prismGpu ?? gpuB.prismGpu) : 0.08;

  const ramF = Math.min(1.2, spec.ramGB / recommendedRamGB(ctx.year)) ** 0.25;
  const storF = storageById(spec.storageType).speed ** 0.12;
  const draw = systemDraw(spec);
  const cpuThrottle = spec.cpu && spec.cpu.powerW > COOLER_LIMIT[spec.cooler] ? (COOLER_LIMIT[spec.cooler] / spec.cpu.powerW) ** 0.4 : 1;
  const caseHeat = draw > CASE_COOLING[spec.formFactor] ? (CASE_COOLING[spec.formFactor] / draw) ** 0.3 : 1;

  const harmonic = (a: number, b: number) => (a > 0 && b > 0 ? 2 / (1 / a + 1 / b) : 0);
  const gaming = 1000 * harmonic(cpuGame * cpuThrottle, gpuGame * caseHeat) * ramF;
  const office = 1000 * cpuST ** 0.7 * ramF * storF * cpuThrottle;
  const create = 1000 * (cpuMT * cpuThrottle) ** 0.7 * Math.max(0.05, gpuPro) ** 0.2 * ramF * storF;

  // ---------- cost
  const year = ctx.year;
  const ram = memoryCostPerGB(spec.ramType, year, ctx.priceIndex) * spec.ramGB;
  const st = storageById(spec.storageType);
  const storage = (declinedCost(st.costPerGB, year - st.year, st.decline, 0) * spec.storageGB + st.fixed) * ctx.priceIndex;
  const psu = (spec.psuW * 0.08 * PSU_MULT[spec.psuTier] + 10) * ctx.priceIndex;
  const board = (55 + (spec.cpu && spec.cpu.powerW > 125 ? 40 : 0)) * ctx.priceIndex;
  const generic = (CASE_COST[spec.formFactor] + COOLER_COST[spec.cooler] + (spec.os ? 40 : 0) + 25) * ctx.priceIndex;
  const unitCost = ((spec.cpu?.unitCost ?? 0) + (spec.gpu?.unitCost ?? 0) + (ram + storage) * ctx.materialCost + psu + board + generic) * ctx.costMult;

  // ---------- quality
  const psuMargin = spec.psuW / Math.max(1, draw);
  const stability = clamp(70 + (psuMargin - 1.3) * 40, 20, 100) * (cpuThrottle < 1 ? 0.85 : 1) * caseHeat;
  const quality = clamp(ctx.quality + PSU_QUALITY[spec.psuTier] + (spec.os ? 4 : -6) + (stability - 80) * 0.3, 0, 100);
  const thermal = clamp(100 * Math.min(1, CASE_COOLING[spec.formFactor] / draw) * cpuThrottle, 0, 100);
  const durability = clamp(40 + quality * 0.4 + thermal * 0.2, 0, 100);
  const devDays = 40 + (spec.gpu ? 8 : 0) + (spec.formFactor === 'mini' ? 10 : 0);

  return {
    stats: {
      bench: { sysGaming: round(finite(gaming), 1), sysOffice: round(finite(office), 1), sysCreate: round(finite(create), 1) },
      powerW: round(finite(draw), 1),
      thermal: round(finite(thermal), 1),
      durability: round(finite(durability), 1),
      quality: round(finite(quality), 1),
      unitCost: round(finite(unitCost, 1e9), 2),
      devCost: Math.round(devDays * 900 * ctx.priceIndex),
      devDays,
      difficulty: round(clamp(20 + (spec.formFactor === 'mini' ? 15 : 0) + (100 - stability) * 0.3, 0, 100), 1),
    },
    issues,
  };
}
