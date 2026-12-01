/**
 * Corporate deals and tenders (phase 7, spec §46). Clients (governments, universities, schools,
 * data centres, corporations, OEMs and bulk buyers) post tenders with a quantity, a maximum unit
 * price, minimum performance and quality and a delivery window with late penalties. The player
 * bids one of their products at a unit price; rivals bid their best eligible product. Bids are
 * scored on price, performance and brand (weights depend on the client). A won tender becomes a
 * contract delivered from stock before retail sales; late deliveries pay monthly penalties and a
 * contract that is far too late fails.
 */
import { clamp, median } from '../core/math';
import { int, pick, range } from '../core/rng';
import { DAYS_PER_MONTH } from '../core/time';
import { type CategoryId, type Contract, type Deals, type GameState, type Product, type Tender, type TenderKind } from '../core/types';
import { COUNTRIES, SEGMENTS, type SegmentDef } from '../data/world';
import { groupIds } from './capital';
import { recordPlayerSale, spend } from './finance';
import { segmentRefPrice, segmentScore } from './market';
import { trackSale } from './operations';
import { companyById, currentYear, newId, player, productById, pushNews } from './state';

export const initialDeals = (): Deals => ({ tenders: [], contracts: [], won: 0, lost: 0 });

interface KindDef {
  segments: string[];
  /** Contract value range in year-2000 USD (millions). */
  value: [number, number];
  minPerf: [number, number];
  minQuality: [number, number];
  /** Award weights: price, performance, brand. */
  weights: [number, number, number];
  delivery: [number, number];
  penalty: [number, number];
  discount: number;
}

export const TENDER_DEFS: Record<TenderKind, KindDef> = {
  government: { segments: ['pc-office', 'laptop-budget'], value: [3, 15], minPerf: [0.35, 0.55], minQuality: [50, 65], weights: [0.6, 0.25, 0.15], delivery: [90, 180], penalty: [0.08, 0.15], discount: 0.95 },
  university: { segments: ['laptop-ultrabook', 'pc-workstation', 'server-small'], value: [1, 6], minPerf: [0.45, 0.7], minQuality: [50, 65], weights: [0.45, 0.35, 0.2], delivery: [60, 150], penalty: [0.05, 0.1], discount: 0.97 },
  school: { segments: ['pc-budget', 'laptop-budget'], value: [1, 5], minPerf: [0.25, 0.4], minQuality: [45, 60], weights: [0.65, 0.2, 0.15], delivery: [60, 120], penalty: [0.06, 0.12], discount: 0.92 },
  datacenter: { segments: ['server-enterprise', 'server-small', 'server-ai'], value: [5, 30], minPerf: [0.5, 0.8], minQuality: [60, 75], weights: [0.3, 0.45, 0.25], delivery: [60, 150], penalty: [0.1, 0.2], discount: 1 },
  corporate: { segments: ['pc-office', 'laptop-ultrabook', 'monitor-office'], value: [2, 10], minPerf: [0.35, 0.55], minQuality: [55, 70], weights: [0.45, 0.3, 0.25], delivery: [60, 150], penalty: [0.06, 0.12], discount: 0.95 },
  oemCpu: { segments: ['cpu-mainstream', 'cpu-budget'], value: [10, 40], minPerf: [0.4, 0.7], minQuality: [55, 70], weights: [0.5, 0.35, 0.15], delivery: [90, 180], penalty: [0.08, 0.15], discount: 0.85 },
  oemGpu: { segments: ['gpu-mainstream', 'gpu-budget'], value: [8, 30], minPerf: [0.4, 0.7], minQuality: [55, 70], weights: [0.5, 0.35, 0.15], delivery: [90, 180], penalty: [0.08, 0.15], discount: 0.85 },
  bulk: { segments: ['ram-mainstream', 'storage-mainstream', 'monitor-office', 'keyboard-office', 'mouse-office'], value: [1, 5], minPerf: [0.3, 0.5], minQuality: [45, 60], weights: [0.65, 0.2, 0.15], delivery: [45, 120], penalty: [0.05, 0.1], discount: 0.88 },
};

/** Days between a tender's posting and the award. */
export const TENDER_OPEN_DAYS = 21;
/** A contract this many days late fails. */
export const CONTRACT_GRACE = 120;

const segmentById = (id: string): SegmentDef | undefined => SEGMENTS.find((s) => s.id === id);

/** Best segment score among products on sale in the segment's category. */
function bestScore(state: GameState, seg: SegmentDef): number {
  let best = 0;
  for (const p of state.products) if (p.status === 'onSale' && p.category === seg.category) best = Math.max(best, segmentScore(p, seg));
  return best;
}

/** Performance of a product relative to the best on sale for the tender's segment (0..1). */
export function relativePerformance(state: GameState, p: Product, segmentId: string): number {
  const seg = segmentById(segmentId);
  if (!seg) return 0;
  const best = bestScore(state, seg);
  return best > 0 ? clamp(segmentScore(p, seg) / best, 0, 1) : 0;
}

export function eligibility(state: GameState, t: Tender, p: Product): string | null {
  if (p.category !== t.category) return 'error.tenderCategory';
  if (p.status !== 'onSale') return 'error.notOnSale';
  if (relativePerformance(state, p, t.segmentId) + 1e-9 < t.minPerf) return 'error.tenderPerf';
  if (p.stats.quality + 1e-9 < t.minQuality) return 'error.tenderQuality';
  return null;
}

export function bidScore(state: GameState, t: Tender, p: Product, price: number): number {
  const [wp, wf, wb] = TENDER_DEFS[t.kind].weights;
  const c = companyById(state, p.companyId);
  const perf = relativePerformance(state, p, t.segmentId);
  const priceScore = clamp(1 - price / t.maxPrice, 0, 1) * 3;
  return wp * priceScore + wf * (perf - t.minPerf) * 2 + wb * ((c?.reputation ?? 30) / 100) - (c?.failRate ?? 0) * 20;
}

function pickCountry(state: GameState): string {
  const w = COUNTRIES.map((c) => Math.sqrt(c.population) * c.income);
  let r = range(state.rng, 0, w.reduce((a, b) => a + b, 0));
  for (let i = 0; i < COUNTRIES.length; i++) {
    r -= w[i] ?? 0;
    if (r <= 0) return COUNTRIES[i]?.id ?? 'US';
  }
  return 'US';
}

function postTender(state: GameState): void {
  const year = currentYear(state);
  const kinds = (Object.keys(TENDER_DEFS) as TenderKind[]).filter((k) => {
    if (k === 'datacenter' && year < 1985) return false;
    return TENDER_DEFS[k].segments.some((s) => {
      const seg = segmentById(s);
      return seg && state.products.filter((p) => p.status === 'onSale' && p.category === seg.category).length >= 2;
    });
  });
  if (!kinds.length) return;
  const kind = pick(state.rng, kinds);
  const def = TENDER_DEFS[kind];
  const segs = def.segments.filter((s) => {
    const seg = segmentById(s);
    return seg && state.products.filter((p) => p.status === 'onSale' && p.category === seg.category).length >= 2 && !(s === 'server-ai' && year < 2016);
  });
  const seg = segmentById(pick(state.rng, segs));
  if (!seg) return;
  // Budget: what capable products cost on the market today, minus a volume discount.
  const minPerf = Math.round(range(state.rng, def.minPerf[0], def.minPerf[1]) * 100) / 100;
  const best = bestScore(state, seg);
  const capable = state.products.filter((p) => p.status === 'onSale' && p.category === seg.category && best > 0 && segmentScore(p, seg) / best >= minPerf).map((p) => p.price);
  const ref = capable.length ? median(capable) : segmentRefPrice(state, seg);
  const maxPrice = Math.round(ref * def.discount * range(state.rng, 1.0, 1.2) * 100) / 100;
  const value = range(state.rng, def.value[0], def.value[1]) * 1_000_000 * state.economy.priceIndex * clamp(state.economy.demand, 0.6, 1.3);
  const units = Math.max(50, Math.round(value / maxPrice / 50) * 50);
  const tender: Tender = {
    id: newId(state, 'tn'),
    kind,
    category: seg.category,
    segmentId: seg.id,
    country: pickCountry(state),
    units,
    maxPrice,
    minPerf,
    minQuality: Math.round(range(state.rng, def.minQuality[0], def.minQuality[1])),
    deliveryDays: Math.round(range(state.rng, def.delivery[0], def.delivery[1]) / 15) * 15,
    penalty: Math.round(range(state.rng, def.penalty[0], def.penalty[1]) * 100) / 100,
    postedDay: state.day,
    closeDay: state.day + TENDER_OPEN_DAYS,
    status: 'open',
  };
  state.deals.tenders.push(tender);
}

/** Month start: new tenders, late penalties and failed contracts. */
export function monthlyDeals(state: GameState): void {
  const deals = state.deals;
  if (!deals) return;
  const count = int(state.rng, 1, 3);
  for (let i = 0; i < count; i++) postTender(state);
  // Keep open tenders and the 40 most recent decided ones.
  const decided = deals.tenders.filter((t) => t.status !== 'open');
  if (decided.length > 40) {
    const drop = new Set(decided.slice(0, decided.length - 40).map((t) => t.id));
    deals.tenders = deals.tenders.filter((t) => !drop.has(t.id));
  }
  const p = player(state);
  for (const c of deals.contracts) {
    if (c.status !== 'active' || state.day <= c.dueDay) continue;
    const open = (c.units - c.delivered) * c.price;
    if (state.day > c.dueDay + CONTRACT_GRACE) {
      const fine = open * 0.2;
      spend(state, 'other', fine);
      c.penaltiesPaid += fine;
      c.status = 'failed';
      p.reputation = Math.max(0, p.reputation - 3);
      pushNews(state, { kind: 'company', severity: 'bad', key: 'news.deals.failed', params: { client: `tender.kind.${c.kind}`, country: c.country, fine: Math.round(fine) }, player: true });
      continue;
    }
    const fine = open * c.penalty;
    spend(state, 'other', fine);
    c.penaltiesPaid += fine;
    pushNews(state, { kind: 'company', severity: 'warn', key: 'news.deals.late', params: { client: `tender.kind.${c.kind}`, country: c.country, fine: Math.round(fine) }, player: true });
  }
  const finished = deals.contracts.filter((c) => c.status !== 'active');
  if (finished.length > 40) {
    const drop = new Set(finished.slice(0, finished.length - 40).map((c) => c.id));
    deals.contracts = deals.contracts.filter((c) => !drop.has(c.id));
  }
}

function award(state: GameState, t: Tender): void {
  const bids: Array<{ companyId: string; productId: string; price: number; score: number }> = [];
  const group = new Set(groupIds(state));
  if (t.bid) {
    const p = productById(state, t.bid.productId);
    if (p && p.companyId === state.playerId && !eligibility(state, t, p) && t.bid.price <= t.maxPrice) {
      bids.push({ companyId: state.playerId, productId: p.id, price: t.bid.price, score: bidScore(state, t, p, t.bid.price) });
    }
  }
  // Each rival bids its best eligible product a little under list price.
  const best = new Map<string, { product: Product; price: number; score: number }>();
  for (const p of state.products) {
    if (p.companyId === state.playerId || group.has(p.companyId) || p.status !== 'onSale' || p.category !== t.category) continue;
    if (eligibility(state, t, p)) continue;
    const floor = p.stats.unitCost * 1.05;
    const price = clamp(p.price * range(state.rng, 0.84, 0.97), floor, t.maxPrice);
    if (price > t.maxPrice || floor > t.maxPrice) continue;
    const score = bidScore(state, t, p, price);
    const cur = best.get(p.companyId);
    if (!cur || score > cur.score) best.set(p.companyId, { product: p, price, score });
  }
  for (const [companyId, b] of best) bids.push({ companyId, productId: b.product.id, price: b.price, score: b.score });
  if (!bids.length) {
    t.status = 'lost';
    return;
  }
  const win = bids.reduce((a, b) => (b.score > a.score ? b : a));
  t.winnerId = win.companyId;
  t.winPrice = Math.round(win.price * 100) / 100;
  if (win.companyId === state.playerId) {
    t.status = 'won';
    state.deals.won += 1;
    const c: Contract = {
      id: newId(state, 'ct'),
      tenderId: t.id,
      kind: t.kind,
      category: t.category,
      country: t.country,
      productId: win.productId,
      units: t.units,
      delivered: 0,
      price: win.price,
      startDay: state.day,
      dueDay: state.day + t.deliveryDays,
      penalty: t.penalty,
      penaltiesPaid: 0,
      status: 'active',
    };
    state.deals.contracts.push(c);
    pushNews(state, { kind: 'company', severity: 'good', key: 'news.deals.won', params: { client: `tender.kind.${t.kind}`, country: t.country, units: t.units, value: Math.round(t.units * win.price) }, player: true });
  } else {
    t.status = 'lost';
    if (t.bid) state.deals.lost += 1;
    const rival = companyById(state, win.companyId);
    // Rivals build to order: the margin on the contract lands as cash.
    if (rival) rival.cash += t.units * win.price * 0.15;
    if (t.bid) pushNews(state, { kind: 'company', severity: 'warn', key: 'news.deals.lost', params: { client: `tender.kind.${t.kind}`, country: t.country, winner: rival?.name ?? '' }, player: true });
  }
}

/** Daily: award closed tenders, deliver contracts from stock (before retail sales). */
export function dailyDeals(state: GameState): void {
  const deals = state.deals;
  if (!deals) return;
  for (const t of deals.tenders) if (t.status === 'open' && state.day >= t.closeDay) award(state, t);
  const p = player(state);
  for (const c of deals.contracts) {
    if (c.status !== 'active') continue;
    const prod = productById(state, c.productId);
    if (!prod || prod.companyId !== state.playerId || prod.inventory <= 0) continue;
    const n = Math.min(prod.inventory, c.units - c.delivered);
    if (n <= 0) continue;
    const revenue = n * c.price;
    prod.inventory -= n;
    recordPlayerSale(state, revenue, n * prod.avgUnitCost);
    trackSale(prod, n);
    prod.unitsSold += n;
    prod.monthUnits += n;
    prod.revenue += revenue;
    prod.grossProfit += revenue - n * prod.avgUnitCost;
    const bucket = (state.market.current[p.id] ??= {});
    bucket[prod.category as CategoryId] = (bucket[prod.category as CategoryId] ?? 0) + n;
    c.delivered += n;
    if (c.delivered >= c.units) {
      c.status = 'done';
      p.reputation = Math.min(100, p.reputation + (state.day <= c.dueDay ? 1 : 0.3));
      pushNews(state, { kind: 'company', severity: 'good', key: 'news.deals.done', params: { client: `tender.kind.${c.kind}`, country: c.country }, player: true });
    }
  }
}

export function placeBid(state: GameState, tenderId: string, productId: string, price: number): string | null {
  const t = state.deals.tenders.find((x) => x.id === tenderId);
  if (!t || t.status !== 'open') return 'error.tenderClosed';
  const p = productById(state, productId);
  if (!p || p.companyId !== state.playerId) return 'error.unknownProduct';
  const err = eligibility(state, t, p);
  if (err) return err;
  if (!(price > 0) || price > t.maxPrice) return 'error.tenderPrice';
  t.bid = { productId, price: Math.round(price * 100) / 100 };
  return null;
}

export function withdrawBid(state: GameState, tenderId: string): string | null {
  const t = state.deals.tenders.find((x) => x.id === tenderId);
  if (!t || t.status !== 'open') return 'error.tenderClosed';
  t.bid = undefined;
  return null;
}

/** Walk away from a contract: 25% of the undelivered value and reputation. */
export function cancelContract(state: GameState, contractId: string): string | null {
  const c = state.deals.contracts.find((x) => x.id === contractId);
  if (!c || c.status !== 'active') return 'error.unknownContract';
  const fine = (c.units - c.delivered) * c.price * 0.25;
  spend(state, 'other', fine);
  c.penaltiesPaid += fine;
  c.status = 'cancelled';
  const p = player(state);
  p.reputation = Math.max(0, p.reputation - 2);
  return null;
}

/** Units still owed on active contracts for a product (reserved stock). */
export const contractDemand = (state: GameState, productId: string): number =>
  (state.deals?.contracts ?? []).filter((c) => c.status === 'active' && c.productId === productId).reduce((s, c) => s + c.units - c.delivered, 0);

export const daysLeft = (state: GameState, c: Contract): number => c.dueDay - state.day;
export const monthsLate = (state: GameState, c: Contract): number => Math.max(0, Math.ceil((state.day - c.dueDay) / DAYS_PER_MONTH));
