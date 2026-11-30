/**
 * Pre-built desktop systems. A PC is assembled from CPU/GPU products (the player's own or bought
 * from other companies at OEM prices) plus generic parts. Compatibility is enforced here, not just
 * displayed: incompatible systems cannot enter development, and marginal ones get stability
 * penalties that lower quality and reviews.
 */
import { clamp, finite, round } from '../core/math';
import type { ComponentRef, PartCategory, PartSpec, PcSpec, Product, ProductStats } from '../core/types';
import { declinedCost, memById, recommendedRamGB, storageById, storageMaxGB } from '../data/hardware';
import type { Capabilities } from './capabilities';
import { memoryCostPerGB, type DesignContext, type DesignIssue } from './cpu';
import { eraReference } from './designs';
import { CASE_FITS, partAttrs } from './parts';

export const PSU_TIERS: PcSpec['psuTier'][] = ['basic', 'bronze', 'gold', 'platinum', 'titanium'];
const PSU_MULT: Record<PcSpec['psuTier'], number> = { basic: 1, bronze: 1.2, gold: 1.5, platinum: 1.9, titanium: 2.4 };
const PSU_QUALITY: Record<PcSpec['psuTier'], number> = { basic: -8, bronze: 0, gold: 4, platinum: 6, titanium: 7 };
const CASE_COST: Record<PcSpec['formFactor'], number> = { mini: 35, mid: 45, full: 80 };
const CASE_COOLING: Record<PcSpec['formFactor'], number> = { mini: 220, mid: 450, full: 700 };
const COOLER_COST: Record<PcSpec['cooler'], number> = { stock: 0, tower: 25, aio: 70 };
const COOLER_LIMIT: Record<PcSpec['cooler'], number> = { stock: 95, tower: 200, aio: 300 };

/** OEM price when buying another company's component. */
export const OEM_DISCOUNT = 0.75;

/** OEM price for another company's component: list price minus the OEM discount, never below cost + 25% (the maker still has overhead and R&D to pay). */
export const oemPrice = (p: Product): number => Math.max(p.price * OEM_DISCOUNT, p.stats.unitCost * 1.25);

export function componentRef(p: Product, ownerIsBuyer: boolean, year = 2000): ComponentRef {
  const spec = p.spec;
  const part = spec.kind !== 'cpu' && spec.kind !== 'gpu' && spec.kind !== 'desktop' && spec.kind !== 'laptop' && spec.kind !== 'server';
  return {
    productId: p.id,
    companyId: p.companyId,
    name: p.name,
    unitCost: round(ownerIsBuyer ? p.stats.unitCost : oemPrice(p), 2),
    memType: spec.kind === 'cpu' ? spec.memType : undefined,
    igpu: spec.kind === 'cpu' ? spec.igpu : undefined,
    target: spec.kind === 'cpu' || spec.kind === 'gpu' ? spec.target : undefined,
    powerW: p.stats.powerW,
    bench: { ...p.stats.bench },
    ...(part ? { attrs: partAttrs(spec as PartSpec, year) } : {}),
  };
}

const attrNum = (ref: ComponentRef | undefined, key: string): number | undefined => {
  const v = ref?.attrs?.[key];
  return typeof v === 'number' ? v : undefined;
};
const attrStr = (ref: ComponentRef | undefined, key: string): string | undefined => {
  const v = ref?.attrs?.[key];
  return typeof v === 'string' ? v : undefined;
};
const part = (spec: PcSpec, cat: PartCategory): ComponentRef | undefined => spec.parts?.[cat];

/** Effective CPU cooling limit (W): a fitted cooler product or the generic choice. */
export const pcCoolerLimit = (spec: PcSpec): number => attrNum(part(spec, 'cooler'), 'capacity') ?? COOLER_LIMIT[spec.cooler];
/** Effective case heat removal (W). */
export const pcCaseCooling = (spec: PcSpec): number => attrNum(part(spec, 'case'), 'cooling') ?? CASE_COOLING[spec.formFactor];

/**
 * Keeps the generic fields of a system in step with its fitted parts, so every calculation can
 * read one place. Called by the editor when a part is chosen and before evaluation.
 */
export function syncPcParts(spec: PcSpec): PcSpec {
  const out: PcSpec = { ...spec };
  const ram = part(spec, 'ram');
  if (ram) {
    out.ramType = attrStr(ram, 'memType') ?? out.ramType;
    out.ramGB = attrNum(ram, 'totalGB') ?? out.ramGB;
  }
  const st = part(spec, 'storage');
  if (st) {
    out.storageType = attrStr(st, 'type') ?? out.storageType;
    out.storageGB = attrNum(st, 'capacityGB') ?? out.storageGB;
  }
  const psu = part(spec, 'psu');
  if (psu) {
    out.psuW = attrNum(psu, 'watts') ?? out.psuW;
    out.psuTier = (attrStr(psu, 'tier') as PcSpec['psuTier'] | undefined) ?? out.psuTier;
  }
  const cs = part(spec, 'case');
  if (cs) out.formFactor = (attrStr(cs, 'size') as PcSpec['formFactor'] | undefined) ?? out.formFactor;
  return out;
}

export { recommendedRamGB } from '../data/hardware';

export function systemDraw(spec: PcSpec): number {
  return (spec.cpu?.powerW ?? 0) + (spec.gpu?.powerW ?? 0) + 45 + (spec.storageType === 'hdd' ? 10 : 4);
}

export function validatePc(input: PcSpec, caps: Capabilities, year: number): DesignIssue[] {
  const spec = syncPcParts(input);
  const issues: DesignIssue[] = [];
  const err = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'error', key, params });
  const warn = (key: string, params?: Record<string, string | number>) => issues.push({ level: 'warning', key, params });
  if (!spec.cpu) err('issue.pcNoCpu');
  if (spec.cpu && spec.cpu.memType !== spec.ramType) err('issue.pcRamMismatch', { cpu: spec.cpu.memType ?? '?', ram: spec.ramType });
  if (spec.cpu && !spec.gpu && !spec.cpu.igpu) warn('issue.pcBasicGraphics');
  const ramPart = part(spec, 'ram');
  if (!ramPart && !memById(spec.ramType).sizes.includes(spec.ramGB)) err('issue.pcRamSize');
  // Generic parts are bought in and limited by the builder's technology; fitted products were already validated.
  if (!part(spec, 'storage')) {
    if (!caps.storage.includes(spec.storageType)) err('issue.lockedStorage');
    if (spec.storageGB > storageMaxGB(storageById(spec.storageType), year)) err('issue.storageTooBig');
  }
  if (!part(spec, 'cooler')) {
    if (spec.cooler === 'tower' && !caps.features.has('cooler-tower')) err('issue.lockedFeature', { f: 'Tower cooler' });
    if (spec.cooler === 'aio' && !caps.features.has('cooler-aio')) err('issue.lockedFeature', { f: 'AIO' });
  }
  if (!part(spec, 'psu') && spec.psuTier !== 'basic' && !caps.features.has(`psu-${spec.psuTier}`)) err('issue.lockedFeature', { f: `PSU ${spec.psuTier}` });

  const board = part(spec, 'motherboard');
  if (board) {
    const bMem = attrStr(board, 'memType');
    if (spec.cpu && bMem && spec.cpu.memType !== bMem) err('issue.pcBoardMem', { cpu: spec.cpu.memType ?? '?', board: bMem });
    const slots = attrNum(board, 'memSlots') ?? 4;
    if (ramPart && (attrNum(ramPart, 'modules') ?? 1) > slots) err('issue.pcRamSlots', { n: slots });
    const ff = attrStr(board, 'formFactor') as (typeof CASE_FITS)['mid'][number] | undefined;
    if (ff && !CASE_FITS[spec.formFactor].includes(ff)) err('issue.pcBoardFit');
    if (spec.storageType === 'nvme' && (attrNum(board, 'm2Slots') ?? 0) === 0) err('issue.pcNoM2');
    const vrm = attrNum(board, 'vrmW') ?? Infinity;
    if (spec.cpu && spec.cpu.powerW > vrm) warn('issue.pcVrmWeak');
  }
  const cooler = part(spec, 'cooler');
  const csPart = part(spec, 'case');
  const rad = attrNum(cooler, 'radiatorMm') ?? 0;
  if (rad > 0 && csPart && rad > (attrNum(csPart, 'radiatorMm') ?? 0)) err('issue.pcRadiatorFit', { mm: rad });
  const psuPart = part(spec, 'psu');
  if (psuPart && attrStr(psuPart, 'formFactor') === 'atx' && spec.formFactor === 'mini') warn('issue.pcPsuSize');

  const draw = systemDraw(spec);
  if (spec.psuW < draw) err('issue.pcPsuTooSmall', { w: Math.ceil(draw) });
  else if (spec.psuW < draw * 1.3) warn('issue.pcPsuTight', { w: Math.ceil(draw * 1.3) });
  if (spec.cpu && spec.cpu.powerW > pcCoolerLimit(spec)) warn('issue.pcCoolerWeak');
  if (draw > pcCaseCooling(spec)) warn('issue.pcCaseHot');
  if (spec.ramGB < recommendedRamGB(year) * 0.5) warn('issue.pcLowRam');
  return issues;
}

export function computePc(input: PcSpec, ctx: DesignContext): { stats: ProductStats; issues: DesignIssue[] } {
  const spec = syncPcParts(input);
  const issues: DesignIssue[] = [];
  const P = spec.parts ?? {};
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

  const ramF = Math.min(1.2, spec.ramGB / recommendedRamGB(ctx.year)) ** 0.25 * (attrNum(P.ram, 'speedF') ?? 1) ** 0.15;
  const seq = attrNum(P.storage, 'seq');
  const storF = seq !== undefined ? clamp(seq / 140, 0.5, 30) ** 0.12 : storageById(spec.storageType).speed ** 0.12;
  const draw = systemDraw(spec);
  const coolLimit = Math.min(pcCoolerLimit(spec), attrNum(P.motherboard, 'vrmW') ?? Infinity);
  const cpuThrottle = spec.cpu && spec.cpu.powerW > coolLimit ? (coolLimit / spec.cpu.powerW) ** 0.4 : 1;
  const caseCool = pcCaseCooling(spec);
  const caseHeat = draw > caseCool ? (caseCool / draw) ** 0.3 : 1;

  const harmonic = (a: number, b: number) => (a > 0 && b > 0 ? 2 / (1 / a + 1 / b) : 0);
  const gaming = 1000 * harmonic(cpuGame * cpuThrottle, gpuGame * caseHeat) * ramF;
  const office = 1000 * cpuST ** 0.7 * ramF * storF * cpuThrottle;
  const create = 1000 * (cpuMT * cpuThrottle) ** 0.7 * Math.max(0.05, gpuPro) ** 0.2 * ramF * storF;

  // ---------- cost
  const year = ctx.year;
  // Generic parts are bought at market cost; fitted part products at their contract price.
  const st = storageById(spec.storageType);
  const ram = P.ram ? P.ram.unitCost : memoryCostPerGB(spec.ramType, year, ctx.priceIndex) * spec.ramGB * ctx.materialCost;
  const storage = P.storage ? P.storage.unitCost : (declinedCost(st.costPerGB, year - st.year, st.decline, 0) * spec.storageGB + st.fixed) * ctx.priceIndex * ctx.materialCost;
  const psu = P.psu ? P.psu.unitCost : (spec.psuW * 0.08 * PSU_MULT[spec.psuTier] + 10) * ctx.priceIndex;
  const board = P.motherboard ? P.motherboard.unitCost : (55 + (spec.cpu && spec.cpu.powerW > 125 ? 40 : 0)) * ctx.priceIndex;
  const chassis = P.case ? P.case.unitCost : CASE_COST[spec.formFactor] * ctx.priceIndex;
  const cooling = P.cooler ? P.cooler.unitCost : COOLER_COST[spec.cooler] * ctx.priceIndex;
  const assembly = ((spec.os ? 40 : 0) + 25) * ctx.priceIndex;
  const unitCost = ((spec.cpu?.unitCost ?? 0) + (spec.gpu?.unitCost ?? 0) + ram + storage + psu + board + chassis + cooling + assembly) * ctx.costMult;

  // ---------- quality
  const psuMargin = spec.psuW / Math.max(1, draw);
  const stability = clamp(70 + (psuMargin - 1.3) * 40, 20, 100) * (cpuThrottle < 1 ? 0.85 : 1) * caseHeat;
  const quality = clamp(ctx.quality + PSU_QUALITY[spec.psuTier] + (spec.os ? 4 : -6) + (stability - 80) * 0.3, 0, 100);
  const thermal = clamp(100 * Math.min(1, caseCool / draw) * cpuThrottle, 0, 100);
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
