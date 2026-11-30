/**
 * Product lifecycle shared by player and AI: creation, development, contract manufacturing,
 * launch, pricing and discontinuation.
 */
import { clamp, round } from '../core/math';
import type { CategoryId, GameState, Product, ProductSpec } from '../core/types';
import { SEGMENTS } from '../data/world';
import { spend } from './finance';
import { developmentSpeed } from './hr';
import { reviewScore, segmentRefPrice } from './market';
import { assessDesign } from './products';
import { companyById, newId, player, productById, pushNews } from './state';
import { addToStock, defectOf, factoryById, factoryNominalCapacity, productionQuote, type ProductionQuote } from './operations';

export const MAX_ORDER_UNITS = 5_000_000;

export function makeProduct(
  state: GameState,
  companyId: string,
  spec: ProductSpec,
  name: string,
  series: string,
  /** Pass an explicit id for dry runs (editor previews) so the game's id counter is untouched. */
  id?: string,
): Product | string {
  const a = assessDesign(state, companyId, spec);
  if (!a.valid || !a.stats) return 'error.invalidDesign';
  return {
    id: id ?? newId(state, 'p'),
    companyId,
    category: spec.kind as CategoryId,
    name: name.trim().slice(0, 48) || 'Untitled',
    series: series.trim().slice(0, 32),
    tier: null,
    spec: structuredClone(spec),
    stats: a.stats,
    status: 'development',
    createdDay: state.day,
    devDaysDone: 0,
    launchedDay: null,
    discontinuedDay: null,
    price: 0,
    inventory: 0,
    avgUnitCost: a.stats.unitCost,
    orders: [],
    autoRestock: 0,
    marketingPerMonth: 0,
    reviewScore: null,
    buzz: 0,
    unitsSold: 0,
    revenue: 0,
    grossProfit: 0,
    monthUnits: 0,
    lastMonthUnits: 0,
    missedUnits: 0,
    infiniteStock: companyId !== state.playerId,
    qc: 'standard',
    warrantyMonths: 12,
  };
}

/** Player: start developing a product. Development cost is paid up-front. */
export function createPlayerProduct(state: GameState, spec: ProductSpec, name: string, series: string): Product | string {
  const p = makeProduct(state, state.playerId, spec, name, series);
  if (typeof p === 'string') return p;
  const sandbox = state.settings.mode === 'sandbox';
  if (!sandbox && player(state).cash < p.stats.devCost) return 'error.noCash';
  if (!sandbox) spend(state, 'development', p.stats.devCost);
  state.products.push(p);
  return p;
}

/** Suggested launch price: unit cost with a margin, nudged toward the best-fitting segment. */
export function suggestedPrice(state: GameState, p: Product, margin = 1.5): number {
  const segs = SEGMENTS.filter((s) => s.category === p.category);
  const base = p.stats.unitCost * margin;
  const ref = segs.map((s) => segmentRefPrice(state, s)).reduce((best, r) => (Math.abs(Math.log(r / base)) < Math.abs(Math.log(best / base)) ? r : best), base);
  return Math.max(p.stats.unitCost * 1.05, round((base * 0.7 + ref * 0.3) / 5) * 5 - 0.01);
}

export function dailyDevelopment(state: GameState): void {
  const speed = developmentSpeed(state);
  const instant = state.settings.mode === 'sandbox' && state.settings.sandbox.instantResearch;
  for (const p of state.products) {
    if (p.status !== 'development' || p.companyId !== state.playerId) continue;
    p.devDaysDone += instant ? p.stats.devDays : speed;
    if (p.devDaysDone >= p.stats.devDays) {
      p.status = 'ready';
      p.price = suggestedPrice(state, p);
      pushNews(state, { kind: 'product', severity: 'good', key: 'news.product.ready', params: { name: p.name }, player: true });
    }
  }
}

// ---------------------------------------------------------------- manufacturing

/** Production quote at a contract manufacturer or, with `factoryId`, in an own factory. */
export function orderQuote(state: GameState, p: Product, units: number, factoryId?: string): ProductionQuote {
  return productionQuote(state, p, units, factoryId);
}

/** Units still to be delivered by open orders. */
export const pipelineUnits = (p: Product): number => p.orders.reduce((s, o) => s + o.units - (o.done ?? 0), 0);

export function orderProduction(state: GameState, productId: string, units: number, factoryId?: string): string | null {
  const p = productById(state, productId);
  if (!p || p.companyId !== state.playerId) return 'error.unknownProduct';
  if (p.status !== 'ready' && p.status !== 'onSale') return 'error.notReady';
  const n = Math.floor(units);
  if (!(n > 0) || n > MAX_ORDER_UNITS) return 'error.badQuantity';
  if (factoryId && !factoryById(state, factoryId)) return 'error.unknownFactory';
  const q = orderQuote(state, p, n, factoryId);
  if (q.error) return q.error;
  const sandbox = state.settings.mode === 'sandbox';
  if (!sandbox && player(state).cash < q.total) return 'error.noCash';
  if (!sandbox) player(state).cash -= q.total; // capitalised into inventory, not an expense
  if (factoryId) {
    // Materials arrive after the supplier lead time and shipping; the factory then builds at its daily capacity.
    const f = factoryById(state, factoryId)!;
    const lead = Math.max(f.readyDay - state.day, 0) + q.days - Math.ceil((n * (q.workPerUnit ?? 1)) / Math.max(1e-9, factoryNominalCapacity(f)));
    p.orders.push({ units: n, daysLeft: Math.max(0, lead), unitCost: q.unitCost, factoryId, done: 0, defectRate: q.defectRate, workPerUnit: q.workPerUnit });
  } else {
    p.orders.push({ units: n, daysLeft: q.days, unitCost: q.unitCost, defectRate: q.defectRate });
  }
  state.operations.month.defectsShipped += n * q.defectRate;
  return null;
}

export function dailyProduction(state: GameState): void {
  for (const p of state.products) {
    if (p.companyId !== state.playerId) continue;
    if (p.orders.length) {
      for (const o of p.orders) if (o.daysLeft > 0) o.daysLeft -= 1;
      const done = p.orders.filter((o) => !o.factoryId && o.daysLeft <= 0);
      if (done.length) {
        for (const o of done) addToStock(p, o.units, o.unitCost, o.defectRate ?? defectOf(p));
        p.orders = p.orders.filter((o) => o.factoryId || o.daysLeft > 0);
        pushNews(state, { kind: 'product', severity: 'info', key: 'news.product.produced', params: { name: p.name, units: done.reduce((s, o) => s + o.units, 0) }, player: true });
      }
    }
    // Auto-restock: keep stock + pipeline at the target level (at the contract manufacturer).
    if (p.autoRestock > 0 && p.status === 'onSale') {
      const pipeline = p.inventory + pipelineUnits(p);
      if (pipeline < p.autoRestock * 0.5) {
        const err = orderProduction(state, p.id, p.autoRestock - pipeline, p.restockFactoryId && factoryById(state, p.restockFactoryId) ? p.restockFactoryId : undefined);
        if (err && state.day % 30 === 0) {
          pushNews(state, { kind: 'product', severity: 'warn', key: 'news.product.restockFailed', params: { name: p.name }, player: true });
        }
      }
    }
  }
}

// ---------------------------------------------------------------- launch & pricing

export function launchProduct(state: GameState, productId: string): string | null {
  const p = productById(state, productId);
  if (!p) return 'error.unknownProduct';
  if (p.status !== 'ready') return 'error.notReady';
  if (!(p.price > 0)) return 'error.badPrice';
  p.status = 'onSale';
  p.launchedDay = state.day;
  p.reviewScore = reviewScore(state, p);
  p.buzz = clamp(p.buzz + 0.3, 0, 1);
  const c = companyById(state, p.companyId);
  pushNews(state, {
    kind: c?.isPlayer ? 'product' : 'competitor',
    severity: p.reviewScore >= 7 ? 'good' : p.reviewScore < 4.5 ? 'warn' : 'info',
    key: 'news.product.launched',
    params: { company: c?.name ?? '', name: p.name, score: p.reviewScore },
    player: !!c?.isPlayer,
  });
  return null;
}

export function setPrice(state: GameState, productId: string, price: number): string | null {
  const p = productById(state, productId);
  if (!p) return 'error.unknownProduct';
  if (!(price > 0) || price > 1e7) return 'error.badPrice';
  p.price = round(price, 2);
  return null;
}

export function discontinue(state: GameState, productId: string): string | null {
  const p = productById(state, productId);
  if (!p) return 'error.unknownProduct';
  if (p.status === 'development') {
    state.products = state.products.filter((x) => x.id !== productId);
    return null;
  }
  p.status = 'discontinued';
  p.discontinuedDay = state.day;
  p.autoRestock = 0;
  return null;
}

