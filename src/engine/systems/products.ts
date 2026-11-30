/**
 * Category registry: one place that maps a product category to its calculator and validator.
 * Adding a new category means adding a spec type, a calculator, and one entry here.
 */
import { clamp } from '../core/math';
import type { CategoryId, GameState, PartSpec, PeripheralSpec, ProductSpec, ProductStats } from '../core/types';
import { yearFrac } from '../core/time';
import { DIFFICULTY } from '../data/world';
import type { Capabilities } from './capabilities';
import { computeCpu, validateCpu, type DesignContext, type DesignIssue } from './cpu';
import { computeGpu, validateGpu } from './gpu';
import { computePc, validatePc } from './pc';
import { computePart, validatePart } from './parts';
import { capsOf } from './state';
import { engineeringPower } from './hr';
import { computeLaptop, validateLaptop } from './laptop';
import { computeServer, validateServer } from './server';
import { computePeripheral, isPeripheralCategory, validatePeripheral } from './peripherals';

export function evaluate(spec: ProductSpec, ctx: DesignContext): { stats: ProductStats; issues: DesignIssue[] } {
  switch (spec.kind) {
    case 'cpu':
      return computeCpu(spec, ctx);
    case 'gpu':
      return computeGpu(spec, ctx);
    case 'desktop':
      return computePc(spec, ctx);
    case 'laptop':
      return computeLaptop(spec, ctx);
    case 'server':
      return computeServer(spec, ctx);
    default:
      return isPeripheralSpec(spec) ? computePeripheral(spec, ctx) : computePart(spec, ctx);
  }
}

export function validate(spec: ProductSpec, caps: Capabilities, year: number): DesignIssue[] {
  if (!caps.categories.has(spec.kind)) return [{ level: 'error', key: 'issue.lockedCategory' }];
  switch (spec.kind) {
    case 'cpu':
      return validateCpu(spec, caps);
    case 'gpu':
      return validateGpu(spec, caps);
    case 'desktop':
      return validatePc(spec, caps, year);
    case 'laptop':
      return validateLaptop(spec, caps, year);
    case 'server':
      return validateServer(spec, caps, year);
    default:
      return isPeripheralSpec(spec) ? validatePeripheral(spec, caps, year) : validatePart(spec, caps, year);
  }
}

const isPeripheralSpec = (spec: PartSpec | PeripheralSpec): spec is PeripheralSpec => isPeripheralCategory(spec.kind);

export function categoryOfSpec(spec: ProductSpec): CategoryId {
  return spec.kind;
}

/** Design context for a company at the current date (player: team quality; AI: size-based). */
export function designContext(state: GameState, companyId: string): DesignContext {
  const caps = capsOf(state, companyId);
  const diff = DIFFICULTY[state.settings.difficulty];
  const company = state.companies.find((c) => c.id === companyId);
  let quality: number;
  if (company?.isPlayer) {
    const eng = engineeringPower(state);
    quality = 42 + 30 * Math.min(1, eng / 4) + caps.qualityBonus + state.founder.skills.design;
  } else {
    quality = 55 + (company?.reputation ?? 50) * 0.2 + caps.qualityBonus;
  }
  return {
    year: Math.floor(yearFrac(state.settings.startYear, state.day)),
    priceIndex: state.economy.priceIndex,
    materialCost: state.economy.materialCost,
    costMult: caps.costMult * (company?.isPlayer ? diff.cost : 1),
    powerMult: caps.powerMult,
    quality: clamp(quality, 0, 100),
  };
}

/** Full check used by the editor and by the create-product command. */
export function assessDesign(state: GameState, companyId: string, spec: ProductSpec) {
  const ctx = designContext(state, companyId);
  const caps = capsOf(state, companyId);
  const issues = validate(spec, caps, ctx.year);
  const hasError = issues.some((i) => i.level === 'error');
  // Calculators assume structurally valid input; still evaluate for live preview when possible.
  let result: { stats: ProductStats; issues: DesignIssue[] } | null = null;
  try {
    result = evaluate(spec, ctx);
  } catch {
    result = null;
  }
  return { ctx, issues: [...issues, ...(result?.issues ?? [])], stats: result?.stats ?? null, valid: !hasError && result !== null };
}
