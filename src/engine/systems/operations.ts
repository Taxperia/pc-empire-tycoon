/**
 * Company operations (phase 6): own factories and fabs, the supply chain (commodity prices,
 * suppliers, shipping, customs, warehousing), quality control and after-sales (warranty claims,
 * chronic issues, firmware fixes and recalls).
 *
 * Production can run at a contract manufacturer (default, no fixed costs, includes their margin)
 * or in an own factory (capital up front, monthly fixed costs, limited daily capacity, cheaper
 * units). Every unit carries a hidden defect probability set by design difficulty, build quality,
 * supplier tier, QC level and the factory; defects surface as warranty claims over the following
 * months and hurt reputation and demand.
 */
import { clamp, finite, lerp, round, sum } from '../core/math';
import { chance, gauss, int, range } from '../core/rng';
import { DAYS_PER_MONTH } from '../core/time';
import {
  MATERIALS, type CategoryId, type Company, type Factory, type FactoryType, type GameState, type Maintenance, type Material, type Operations, type Product,
  type QcLevel, type ShippingMode, type SupplierTier,
} from '../core/types';
import { nodeByNm } from '../data/hardware';
import {
  AUTOMATION, BOM, CONTRACT_COUNTRY, CONTRACT_MARGIN, DOMESTIC_SHIPPING, FAB_COST_MONTHS, FAB_VARIABLE_SHARE, FAB_WAFERS_PER_LINE, FACTORY_DEFS, FIRMWARE_CATEGORIES,
  HOLDING_PER_KG, HOLDING_SHARE, IMPORT_DUTY, LINE_RATE, MAINTENANCE, MAX_LINES, QC, SHIFTS, SHIPPING, SUPPLIERS, SUPPLY_EVENTS, UNIT_WEIGHT, WORKER_WAGE, WORK_PER_UNIT,
} from '../data/operations';
import { countryById } from '../data/world';
import { dieEconomics, type DesignContext } from './cpu';
import { recordPlayerSale, spend } from './finance';
import { operationsPower } from './hr';
import { capsOf, companyById, currentDate, currentYear, newId, player, productById, pushNews } from './state';

const emptyMonth = () => ({ warrantyClaims: 0, warrantyCost: 0, holdingCost: 0, factoryCost: 0, foundryRevenue: 0, defectsShipped: 0 });

export function initialOperations(): Operations {
  return {
    factories: [],
    materials: Object.fromEntries(MATERIALS.map((m) => [m, 1])) as Record<Material, number>,
    freight: 1,
    supplier: 'standard',
    shipping: 'sea',
    last: emptyMonth(),
    month: emptyMonth(),
  };
}

// ---------------------------------------------------------------- supply chain

/** Cost multiplier from commodity prices for a category (1 = normal). */
export function bomFactor(state: GameState, cat: CategoryId): number {
  const m = state.operations?.materials;
  if (!m) return 1;
  let f = 1;
  for (const [mat, share] of Object.entries(BOM[cat]) as Array<[Material, number]>) f += share * ((m[mat] ?? 1) - 1);
  return Math.max(0.5, f);
}

/** The commodity that dominates a category's bill of materials and its price index. */
export function mainMaterial(state: GameState, cat: CategoryId): { material: Material; index: number } | null {
  const entries = Object.entries(BOM[cat]) as Array<[Material, number]>;
  if (!entries.length) return null;
  const [material] = entries.sort((a, b) => b[1] - a[1])[0] as [Material, number];
  return { material, index: state.operations?.materials[material] ?? 1 };
}

export function shippingFor(state: GameState, cat: CategoryId, fromCountry: string): { mode: ShippingMode; perUnit: number; days: number } {
  const home = player(state).country;
  const mode = fromCountry === home ? DOMESTIC_SHIPPING : state.operations.shipping;
  const s = SHIPPING[mode];
  return { mode, perUnit: UNIT_WEIGHT[cat] * s.perKg * state.operations.freight * state.economy.priceIndex, days: s.days };
}

// ---------------------------------------------------------------- quality

/** Defect share of a design built at standard QC by a standard supplier at a contract manufacturer. */
export function baseDefectRate(p: Product): number {
  return clamp(0.006 + (p.stats.difficulty / 100) * 0.03 + (Math.max(0, 70 - p.stats.quality) / 100) * 0.04, 0.003, 0.2);
}

export const defectOf = (p: Product): number => p.defectRate ?? baseDefectRate(p);

export function productionDefectRate(state: GameState, p: Product, qc: QcLevel, supplier: SupplierTier, factory?: Factory): number {
  let d = baseDefectRate(p) * QC[qc].defects * SUPPLIERS[supplier].defects;
  if (factory) d *= (AUTOMATION[factory.automation - 1]?.defects ?? 1) * SHIFTS[factory.shifts].defects * (1 + (100 - factory.condition) / 200);
  if (p.companyId === state.playerId) d *= clamp(1 - operationsPower(state) * 0.004, 0.8, 1);
  return clamp(d, 0.001, 0.4);
}

export const qcAllowed = (state: GameState, qc: QcLevel): boolean => !QC[qc].requires || capsOf(state, state.playerId).features.has(QC[qc].requires as string);

// ---------------------------------------------------------------- factories

export const factoryById = (state: GameState, id: string): Factory | undefined => state.operations.factories.find((f) => f.id === id);

export function factoryBuildCost(state: GameState, type: FactoryType, lines: number, nodeNm?: number): number {
  const pi = state.economy.priceIndex;
  if (type === 'fab') return nodeByNm(nodeNm ?? 3000).waferCost * FAB_WAFERS_PER_LINE * FAB_COST_MONTHS * lines * pi;
  const d = FACTORY_DEFS[type];
  return (d.baseCost + d.lineCost * lines) * pi;
}

export const factoryReady = (state: GameState, f: Factory): boolean => state.day >= f.readyDay;

/** Daily output capacity: work units (factories) or wafer starts (fabs). */
export function factoryCapacity(state: GameState, f: Factory): number {
  if (!factoryReady(state, f) || f.downDays > 0) return 0;
  const cond = 0.85 + 0.15 * (f.condition / 100);
  if (f.type === 'fab') return ((f.lines * FAB_WAFERS_PER_LINE) / DAYS_PER_MONTH) * cond;
  return f.lines * LINE_RATE * (AUTOMATION[f.automation - 1]?.rate ?? 1) * SHIFTS[f.shifts].rate * cond;
}

/** Nominal capacity ignoring breakdowns and construction (for display). */
export function factoryNominalCapacity(f: Factory): number {
  if (f.type === 'fab') return (f.lines * FAB_WAFERS_PER_LINE) / DAYS_PER_MONTH;
  return f.lines * LINE_RATE * (AUTOMATION[f.automation - 1]?.rate ?? 1) * SHIFTS[f.shifts].rate;
}

export const factoryWorkers = (f: Factory): number =>
  Math.round(f.lines * FACTORY_DEFS[f.type].workers * (AUTOMATION[f.automation - 1]?.workers ?? 1) * (f.type === 'fab' ? 1 : f.shifts));

/** Monthly fixed cost: wages plus maintenance (none while under construction). */
export function factoryMonthlyCost(state: GameState, f: Factory): number {
  if (!factoryReady(state, f)) return 0;
  const labor = countryById(f.country).labor;
  const wages = factoryWorkers(f) * WORKER_WAGE * labor * SHIFTS[f.shifts].wage * state.economy.priceIndex;
  // Fabs are mostly clean-room equipment: upkeep is a smaller share of their huge capital cost.
  return wages + f.invested * MAINTENANCE[f.maintenance].share * (f.type === 'fab' ? 0.35 : 1);
}

export function canProduceAt(state: GameState, p: Product, f: Factory): boolean {
  if (!FACTORY_DEFS[f.type].categories.includes(p.category)) return false;
  if (f.type === 'fab') {
    const s = p.spec;
    if ((s.kind !== 'cpu' && s.kind !== 'gpu') || !p.stats.dieMm2) return false;
    return s.nodeNm >= (f.nodeNm ?? Infinity);
  }
  return true;
}

function designCtxNow(state: GameState): DesignContext {
  return { year: currentYear(state), priceIndex: state.economy.priceIndex, materialCost: state.economy.materialCost, costMult: 1, powerMult: 1, quality: 60 };
}

/** Fab economics for a chip at today's yields: wafers per good unit and the die's foundry cost. */
export function fabUnit(state: GameState, p: Product): { wafers: number; dieCost: number; yieldRate: number; diesPerWafer: number } | null {
  const s = p.spec;
  if ((s.kind !== 'cpu' && s.kind !== 'gpu') || !p.stats.dieMm2) return null;
  const d = dieEconomics(p.stats.dieMm2, s.nodeNm, designCtxNow(state));
  const good = d.diesPerWafer * Math.max(0.02, d.yieldRate);
  return { wafers: 1 / good, dieCost: d.cost, yieldRate: d.yieldRate, diesPerWafer: d.diesPerWafer };
}

// ---------------------------------------------------------------- production quotes

export interface ProductionQuote {
  unitCost: number;
  total: number;
  days: number;
  defectRate: number;
  /** Work (or wafers) per unit in the chosen factory. */
  workPerUnit?: number;
  breakdown: { base: number; materials: number; supplier: number; qc: number; shipping: number; duty: number };
  error?: string;
}

export function productionQuote(state: GameState, p: Product, units: number, factoryId?: string): ProductionQuote {
  const ops = operationsPower(state);
  const qc = p.qc ?? 'standard';
  const supplier = state.operations.supplier;
  const f = factoryId ? factoryById(state, factoryId) : undefined;
  const opsDiscount = clamp(1 - ops * 0.006, 0.9, 1);
  let base: number;
  let days: number;
  let workPerUnit: number | undefined;
  let error: string | undefined;
  if (f) {
    if (!canProduceAt(state, p, f)) error = 'error.factoryMismatch';
    if (f.type === 'fab') {
      const fu = fabUnit(state, p);
      const wafer = nodeByNm(f.nodeNm ?? 3000).waferCost * FAB_VARIABLE_SHARE * state.economy.priceIndex;
      base = fu ? (Math.max(p.stats.unitCost * 0.3, p.stats.unitCost - fu.dieCost) * (1 - CONTRACT_MARGIN) + wafer * fu.wafers) * opsDiscount : p.stats.unitCost;
      workPerUnit = fu ? fu.wafers * QC[qc].days : 1;
    } else {
      base = p.stats.unitCost * (1 - CONTRACT_MARGIN) * opsDiscount;
      workPerUnit = (WORK_PER_UNIT[p.category] ?? 1) * QC[qc].days;
    }
    const perDay = factoryNominalCapacity(f);
    days = Math.ceil((units * workPerUnit) / Math.max(1e-9, perDay)) + Math.max(0, f.readyDay - state.day);
  } else {
    const volume = clamp(1 - 0.035 * Math.log10(Math.max(1, units / 1000)), 0.85, 1);
    base = p.stats.unitCost * volume * opsDiscount;
    days = Math.round(clamp(8 + Math.log10(Math.max(10, units)) * 3 - ops * 0.3, 5, 40) * QC[qc].days);
  }
  const from = f?.country ?? CONTRACT_COUNTRY;
  const bom = bomFactor(state, p.category);
  const materials = base * (bom - 1);
  const sup = (base + materials) * (SUPPLIERS[supplier].cost - 1);
  const qcCost = (base + materials) * (QC[qc].cost - 1);
  const ship = shippingFor(state, p.category, from);
  const duty = from === player(state).country ? 0 : (base + materials + sup + qcCost) * IMPORT_DUTY;
  const unitCost = Math.max(0.01, base + materials + sup + qcCost + ship.perUnit + duty);
  const shortage = mainMaterial(state, p.category);
  const lead = Math.round(SUPPLIERS[supplier].leadDays * Math.max(1, shortage && shortage.index > 1.3 ? shortage.index : 1));
  return {
    unitCost: round(unitCost, 2),
    total: round(unitCost * units, 2),
    days: Math.round(days + lead + ship.days),
    defectRate: productionDefectRate(state, p, qc, supplier, f),
    workPerUnit,
    breakdown: { base: round(base, 2), materials: round(materials, 2), supplier: round(sup, 2), qc: round(qcCost, 2), shipping: round(ship.perUnit, 2), duty: round(duty, 2) },
    error,
  };
}

/** Adds finished units to stock, averaging unit cost and defect share. */
export function addToStock(p: Product, units: number, unitCost: number, defectRate: number): void {
  const total = p.inventory + units;
  if (total <= 0) return;
  p.avgUnitCost = (p.inventory * p.avgUnitCost + units * unitCost) / total;
  p.defectRate = (p.inventory * defectOf(p) + units * defectRate) / total;
  p.inventory = total;
}

// ---------------------------------------------------------------- factory commands

export function buildFactory(state: GameState, type: FactoryType, country: string, lines: number, nodeNm?: number): Factory | string {
  const caps = capsOf(state, state.playerId);
  const def = FACTORY_DEFS[type];
  if (!def) return 'error.badFactory';
  if (!caps.features.has(def.requires)) return 'error.factoryLocked';
  const n = Math.floor(lines);
  if (!(n >= 1 && n <= MAX_LINES)) return 'error.badQuantity';
  const c = countryById(country);
  if (c.id !== country) return 'error.badCountry';
  if (type === 'fab' && (!nodeNm || !caps.nodes.includes(nodeNm))) return 'error.lockedNode';
  const cost = factoryBuildCost(state, type, n, nodeNm);
  const sandbox = state.settings.mode === 'sandbox';
  if (!sandbox && player(state).cash < cost) return 'error.noCash';
  if (!sandbox) player(state).cash -= cost; // capital expenditure, depreciated monthly
  const f: Factory = {
    id: newId(state, 'f'),
    type,
    country: c.id,
    city: c.cities[0] ?? '',
    lines: n,
    automation: 1,
    shifts: type === 'fab' ? 3 : 1,
    maintenance: 'standard',
    condition: 100,
    downDays: 0,
    builtDay: state.day,
    readyDay: state.day + Math.round(def.buildDays * (type === 'fab' ? 1 : clamp(1 - operationsPower(state) * 0.01, 0.7, 1))),
    invested: sandbox ? 0 : cost,
    bookValue: sandbox ? 0 : cost,
    nodeNm: type === 'fab' ? nodeNm : undefined,
    foundryService: type === 'fab' ? true : undefined,
    month: { work: 0, capacity: 0, units: 0, foundry: 0, breakdowns: 0 },
  };
  state.operations.factories.push(f);
  pushNews(state, { kind: 'company', severity: 'info', key: 'news.factory.started', params: { type: `factory.type.${type}`, city: f.city }, player: true });
  return f;
}

function invest(state: GameState, f: Factory, cost: number): string | null {
  const sandbox = state.settings.mode === 'sandbox';
  if (!sandbox && player(state).cash < cost) return 'error.noCash';
  if (!sandbox) {
    player(state).cash -= cost;
    f.invested += cost;
    f.bookValue += cost;
  }
  return null;
}

export function expandCost(state: GameState, f: Factory): number {
  return f.type === 'fab' ? factoryBuildCost(state, 'fab', 1, f.nodeNm) : FACTORY_DEFS[f.type].lineCost * state.economy.priceIndex;
}

export function automateCost(state: GameState, f: Factory): number | null {
  const next = AUTOMATION[f.automation];
  if (!next) return null;
  return next.upgrade * factoryBuildCost(state, f.type, f.lines, f.nodeNm) * (f.type === 'fab' ? 0.15 : 1);
}

export function retoolCost(state: GameState, f: Factory, nodeNm: number): number {
  return factoryBuildCost(state, 'fab', f.lines, nodeNm) * 0.6;
}

export function expandFactory(state: GameState, id: string): string | null {
  const f = factoryById(state, id);
  if (!f) return 'error.unknownFactory';
  if (f.lines >= MAX_LINES) return 'error.maxLines';
  const err = invest(state, f, expandCost(state, f));
  if (err) return err;
  f.lines += 1;
  return null;
}

export function automateFactory(state: GameState, id: string): string | null {
  const f = factoryById(state, id);
  if (!f) return 'error.unknownFactory';
  const next = AUTOMATION[f.automation];
  const cost = automateCost(state, f);
  if (!next || cost === null) return 'error.maxAutomation';
  if (!capsOf(state, state.playerId).features.has(next.requires)) return 'error.factoryLocked';
  const err = invest(state, f, cost);
  if (err) return err;
  f.automation += 1;
  return null;
}

export function retoolFab(state: GameState, id: string, nodeNm: number): string | null {
  const f = factoryById(state, id);
  if (!f || f.type !== 'fab') return 'error.unknownFactory';
  if (!capsOf(state, state.playerId).nodes.includes(nodeNm) || nodeNm >= (f.nodeNm ?? Infinity)) return 'error.lockedNode';
  if (state.products.some((p) => p.orders.some((o) => o.factoryId === f.id))) return 'error.factoryBusy';
  const err = invest(state, f, retoolCost(state, f, nodeNm));
  if (err) return err;
  f.nodeNm = nodeNm;
  f.readyDay = state.day + 180;
  return null;
}

export function setShifts(state: GameState, id: string, shifts: number): string | null {
  const f = factoryById(state, id);
  if (!f) return 'error.unknownFactory';
  if (f.type === 'fab') return 'error.fabShifts';
  if (shifts !== 1 && shifts !== 2 && shifts !== 3) return 'error.badQuantity';
  f.shifts = shifts;
  return null;
}

export function setMaintenance(state: GameState, id: string, level: Maintenance): string | null {
  const f = factoryById(state, id);
  if (!f || !MAINTENANCE[level]) return 'error.unknownFactory';
  f.maintenance = level;
  return null;
}

export function sellFactory(state: GameState, id: string): string | null {
  const f = factoryById(state, id);
  if (!f) return 'error.unknownFactory';
  if (state.products.some((p) => p.orders.some((o) => o.factoryId === f.id))) return 'error.factoryBusy';
  const proceeds = f.bookValue * 0.6;
  player(state).cash += proceeds;
  state.ledger.depreciation += f.bookValue - proceeds; // loss on disposal (non-cash)
  state.operations.factories = state.operations.factories.filter((x) => x.id !== f.id);
  return null;
}

// ---------------------------------------------------------------- daily production

/** Breakdowns and output of the player's own factories. */
export function dailyFactories(state: GameState): void {
  const ops = state.operations;
  if (!ops?.factories.length) return;
  for (const f of ops.factories) {
    f.month ??= { work: 0, capacity: 0, units: 0, foundry: 0, breakdowns: 0 };
    if (!factoryReady(state, f)) continue;
    if (f.downDays > 0) {
      f.downDays -= 1;
      f.month.capacity += factoryNominalCapacity(f);
      continue;
    }
    const risk = ((100 - f.condition) / 100) ** 2 * 0.03 * SHIFTS[f.shifts].wear;
    if (risk > 0 && chance(state.rng, risk)) {
      f.downDays = int(state.rng, 2, 10);
      f.month.breakdowns += 1;
      pushNews(state, { kind: 'company', severity: 'warn', key: 'news.factory.breakdown', params: { city: f.city, days: f.downDays }, player: true });
      f.month.capacity += factoryNominalCapacity(f);
      continue;
    }
    const cap = factoryCapacity(state, f);
    f.month.capacity += factoryNominalCapacity(f);
    let left = cap;
    for (const p of state.products) {
      if (left <= 0) break;
      if (p.companyId !== state.playerId) continue;
      let finished = 0;
      for (const o of p.orders) {
        if (o.factoryId !== f.id || o.daysLeft > 0 || left <= 0) continue;
        const work = Math.max(1e-9, o.workPerUnit ?? WORK_PER_UNIT[p.category] ?? 1);
        const n = Math.min(o.units - (o.done ?? 0), Math.floor(left / work + 1e-9));
        if (n <= 0) continue;
        o.done = (o.done ?? 0) + n;
        left -= n * work;
        addToStock(p, n, o.unitCost, o.defectRate ?? defectOf(p));
        finished += n;
        f.month.units += n;
      }
      if (finished > 0) {
        const before = p.orders.length;
        p.orders = p.orders.filter((o) => !o.factoryId || (o.done ?? 0) < o.units);
        if (p.orders.length < before) pushNews(state, { kind: 'product', severity: 'info', key: 'news.factory.orderDone', params: { name: p.name, city: f.city }, player: true });
      }
    }
    f.month.work += cap - left;
  }
}

// ---------------------------------------------------------------- after-sales

export const hasFirmware = (cat: CategoryId): boolean => FIRMWARE_CATEGORIES.includes(cat);

/** Track units entering customers' hands (called from market sales and OEM supply). */
export function trackSale(p: Product, units: number): void {
  p.warrantyBase = (p.warrantyBase ?? 0) + units;
  p.pendingDefects = (p.pendingDefects ?? 0) + units * defectOf(p);
}

export function repairCost(state: GameState, p: Product): number {
  return p.stats.unitCost * 0.3 + 12 * state.economy.priceIndex;
}

function charge(state: GameState, c: Company, amount: number): void {
  if (amount <= 0) return;
  if (c.isPlayer) {
    if (state.settings.mode !== 'sandbox') spend(state, 'warranty', amount);
  } else c.cash -= amount;
}

export function recallCost(state: GameState, p: Product): number {
  const ship = UNIT_WEIGHT[p.category] * SHIPPING.road.perKg * state.economy.priceIndex;
  return (p.warrantyBase ?? 0) * 0.6 * (p.stats.unitCost * 0.2 + ship + 5 * state.economy.priceIndex) + p.inventory * p.avgUnitCost * 0.08;
}

export function firmwareCost(p: Product): number {
  return p.stats.devCost * 0.15;
}

export function recallProduct(state: GameState, id: string): string | null {
  const p = productById(state, id);
  const c = p ? companyById(state, p.companyId) : undefined;
  if (!p || !c) return 'error.unknownProduct';
  if (p.status === 'development') return 'error.notReady';
  const cost = recallCost(state, p);
  if (c.isPlayer && state.settings.mode !== 'sandbox' && c.cash < cost) return 'error.noCash';
  const hadIssue = !!p.issue && !p.issue.resolved;
  charge(state, c, cost);
  if (c.isPlayer) state.operations.month.warrantyCost += cost;
  p.pendingDefects = 0;
  p.defectRate = defectOf(p) * 0.4;
  p.recalls = (p.recalls ?? 0) + 1;
  if (p.issue) p.issue.resolved = true;
  c.reputation = clamp(c.reputation + (hadIssue ? 1 : 0.3), 1, 100);
  pushNews(state, { kind: c.isPlayer ? 'product' : 'competitor', severity: 'warn', key: 'news.issue.recall', params: { company: c.name, name: p.name }, player: c.isPlayer });
  return null;
}

export function firmwareFix(state: GameState, id: string): string | null {
  const p = productById(state, id);
  const c = p ? companyById(state, p.companyId) : undefined;
  if (!p || !c) return 'error.unknownProduct';
  if (!p.issue || p.issue.resolved || p.issue.kind !== 'firmware') return 'error.noIssue';
  if (p.issue.fixDay !== undefined) return 'error.fixInProgress';
  const cost = firmwareCost(p);
  if (c.isPlayer && state.settings.mode !== 'sandbox' && c.cash < cost) return 'error.noCash';
  if (c.isPlayer) {
    if (state.settings.mode !== 'sandbox') spend(state, 'development', cost);
  } else c.cash -= cost;
  p.issue.fixDay = state.day + 30;
  return null;
}

/** Month end: warranty claims for every company, chronic issues, firmware releases. */
export function monthlyAfterSales(state: GameState): void {
  const pi = state.economy.priceIndex;
  const companies = new Map(state.companies.map((c) => [c.id, c]));
  const failures = new Map<string, { fails: number; base: number }>();
  const opsDiscount = clamp(1 - operationsPower(state) * 0.01, 0.7, 1);
  for (const p of state.products) {
    const c = companies.get(p.companyId);
    if (!c || c.bankrupt) continue;
    const base0 = p.warrantyBase ?? 0;
    const pending = p.pendingDefects ?? 0;
    if (base0 <= 0 && pending <= 0) {
      p.claimsLast = 0;
      continue;
    }
    const W = p.warrantyMonths ?? 12;
    const manifested = pending * 0.3;
    p.pendingDefects = pending - manifested;
    const wear = base0 * ((100 - p.stats.durability) / 100) * 0.003;
    const claims = manifested * Math.min(1, W / 9) + wear;
    p.warrantyBase = base0 * (1 - 1 / W);
    if (p.warrantyBase < 1) p.warrantyBase = 0;
    if (p.pendingDefects < 0.5) p.pendingDefects = 0;
    p.failRate = base0 > 0 ? (manifested + wear) / base0 : 0;
    p.claimsLast = claims;
    const cost = claims * repairCost(state, p) * (c.isPlayer ? opsDiscount : 1);
    p.warrantyCost = (p.warrantyCost ?? 0) + cost;
    charge(state, c, cost);
    if (c.isPlayer) {
      state.operations.month.warrantyClaims += claims;
      state.operations.month.warrantyCost += cost;
    }
    const agg = failures.get(c.id) ?? { fails: 0, base: 0 };
    agg.fails += manifested + wear;
    agg.base += base0;
    failures.set(c.id, agg);

    // Firmware fix shipped.
    if (p.issue && !p.issue.resolved && p.issue.fixDay !== undefined && state.day >= p.issue.fixDay) {
      p.issue.resolved = true;
      p.pendingDefects *= 0.4;
      p.defectRate = defectOf(p) * 0.6;
      c.reputation = clamp(c.reputation + 0.5, 1, 100);
      pushNews(state, { kind: c.isPlayer ? 'product' : 'competitor', severity: 'good', key: 'news.issue.fixed', params: { company: c.name, name: p.name }, player: c.isPlayer });
    }
    // New chronic issue.
    if (p.status === 'onSale' && !p.issue) {
      const d = defectOf(p);
      if (d >= 0.015 && chance(state.rng, clamp((d - 0.012) * 1.2, 0, 0.3))) {
        const kind = hasFirmware(p.category) && chance(state.rng, 0.6) ? 'firmware' : 'hardware';
        p.issue = { day: state.day, kind, resolved: false };
        p.buzz = 0;
        c.reputation = clamp(c.reputation - 2, 1, 100);
        pushNews(state, { kind: c.isPlayer ? 'product' : 'competitor', severity: 'bad', key: `news.issue.${kind}`, params: { company: c.name, name: p.name }, player: c.isPlayer });
      }
    } else if (p.issue && !p.issue.resolved) {
      c.reputation = clamp(c.reputation - 0.5, 1, 100);
      // Rivals deal with problems after one to three months.
      if (!c.isPlayer && state.day - p.issue.day > range(state.rng, 30, 90)) {
        if (p.issue.kind === 'firmware') firmwareFix(state, p.id);
        else recallProduct(state, p.id);
      }
    }
  }
  for (const c of state.companies) {
    const a = failures.get(c.id);
    c.failRate = a && a.base > 0 ? a.fails / a.base : undefined;
  }
  void pi;
}

// ---------------------------------------------------------------- month close / open

export function holdingCost(state: GameState): number {
  const pi = state.economy.priceIndex;
  return sum(state.products.filter((p) => p.companyId === state.playerId && p.inventory > 0).map((p) => p.inventory * (p.avgUnitCost * HOLDING_SHARE + UNIT_WEIGHT[p.category] * HOLDING_PER_KG * pi)));
}

/** Fab capacity sold to other companies: price falls as the node ages. */
export function foundryPrice(state: GameState, nodeNm: number): { price: number; demand: number } {
  const node = nodeByNm(nodeNm);
  const gap = Math.max(0, currentYear(state) - node.year);
  const price = node.waferCost * state.economy.priceIndex * Math.max(0.25, 1 - 0.08 * gap);
  const demand = clamp(0.85 - 0.04 * gap, 0.2, 0.85) * (0.6 + 0.4 * player(state).awareness) * clamp(state.economy.demand, 0.6, 1.2);
  return { price, demand };
}

/** Month end (before the books close): foundry revenue, depreciation, warehousing, condition. */
export function closeOperationsMonth(state: GameState): void {
  const ops = state.operations;
  if (!ops) return;
  const sandbox = state.settings.mode === 'sandbox';
  for (const f of ops.factories) {
    f.month ??= { work: 0, capacity: 0, units: 0, foundry: 0, breakdowns: 0 };
    if (factoryReady(state, f) && f.type === 'fab' && f.foundryService && f.nodeNm) {
      const idle = Math.max(0, f.month.capacity - f.month.work);
      const { price, demand } = foundryPrice(state, f.nodeNm);
      const sold = idle * demand;
      const revenue = sold * price;
      const cogs = sold * nodeByNm(f.nodeNm).waferCost * FAB_VARIABLE_SHARE * state.economy.priceIndex;
      if (revenue > 0) {
        recordPlayerSale(state, revenue, cogs);
        f.month.foundry = revenue;
        ops.month.foundryRevenue += revenue;
      }
    }
    // Depreciation: 10 years for factories, 12 for fabs (non-cash).
    const dep = Math.min(f.bookValue, f.invested / (f.type === 'fab' ? 144 : 120));
    if (dep > 0 && factoryReady(state, f)) {
      f.bookValue -= dep;
      state.ledger.depreciation += dep;
    }
    if (factoryReady(state, f)) f.condition = clamp(f.condition + MAINTENANCE[f.maintenance].condition * (MAINTENANCE[f.maintenance].condition < 0 ? SHIFTS[f.shifts].wear : 1), 0, 100);
    f.last = {
      utilization: f.month.capacity > 0 ? clamp(f.month.work / f.month.capacity, 0, 1) : 0,
      units: f.month.units,
      cost: factoryMonthlyCost(state, f),
      foundry: f.month.foundry,
      breakdowns: f.month.breakdowns,
    };
    f.month = { work: 0, capacity: 0, units: 0, foundry: 0, breakdowns: 0 };
  }
  const hold = holdingCost(state);
  if (hold > 0 && !sandbox) spend(state, 'logistics', hold);
  ops.month.holdingCost += hold;
  ops.last = ops.month;
  ops.month = emptyMonth();
}

/** Month start: factory wages and maintenance, commodity markets. */
export function openOperationsMonth(state: GameState): void {
  const ops = state.operations;
  if (!ops) return;
  const sandbox = state.settings.mode === 'sandbox';
  let fixed = 0;
  for (const f of ops.factories) fixed += factoryMonthlyCost(state, f);
  if (fixed > 0 && !sandbox) spend(state, 'manufacturing', fixed);
  ops.month.factoryCost += fixed;
  monthlyMaterials(state);
}

function monthlyMaterials(state: GameState): void {
  const ops = state.operations;
  const r = state.rng;
  for (const m of MATERIALS) ops.materials[m] = finite(clamp(lerp(ops.materials[m], 1, 0.06) + gauss(r) * 0.02, 0.6, 3), 1);
  ops.freight = clamp(lerp(ops.freight, 1, 0.08) + gauss(r) * 0.01, 0.7, 4);
  const { year, month } = currentDate(state);
  const shock = (what: Material | 'freight', mult: number) => {
    if (what === 'freight') ops.freight = clamp(ops.freight * mult, 0.7, 4);
    else ops.materials[what] = clamp(ops.materials[what] * mult, 0.6, 3);
    pushNews(state, { kind: 'world', severity: 'warn', key: 'news.supply.shock', params: { material: `material.${what}` }, player: false });
  };
  if (state.settings.history === 'historical') {
    for (const [y, mo, what, mult] of SUPPLY_EVENTS) if (y === year && mo === month) shock(what, mult);
  } else {
    for (const m of MATERIALS) if (chance(r, 0.004)) shock(m, range(r, 1.3, 1.8));
    if (chance(r, 0.003)) shock('freight', range(r, 1.5, 2.5));
  }
}

/** Default warranty by rival strategy. */
export function aiWarranty(strategy: string | undefined): number {
  return strategy === 'premium' || strategy === 'enterprise' ? 36 : strategy === 'budget' || strategy === 'aggressive' ? 12 : 24;
}
