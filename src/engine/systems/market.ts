/**
 * Market simulation. Demand is aggregated per customer segment (no per-customer records).
 * Each segment scores every product on sale with a utility built from relative performance,
 * price vs. the segment's reference price, brand, reviews/quality, efficiency and buzz; shares
 * follow a multinomial-logit with brand awareness as reach and a "don't buy" outside option.
 */
import { clamp, finite, logistic, median } from '../core/math';
import { next } from '../core/rng';
import { DAYS_PER_MONTH, yearFrac } from '../core/time';
import type { CategoryId, Company, ComponentRef, GameState, PcSpec, Product } from '../core/types';
import { ADOPTION, DIFFICULTY, ERA_PRICE, SEGMENTS, type SegmentDef } from '../data/world';
import { recordPlayerSale } from './finance';
import { systemComponents } from './sourcing';
import { bomFactor, trackSale } from './operations';

export function interpolate(anchors: ReadonlyArray<[number, number]>, x: number): number {
  let prev = anchors[0] as [number, number];
  if (x <= prev[0]) return prev[1];
  for (const a of anchors) {
    if (x <= a[0]) return prev[1] + ((a[1] - prev[1]) * (x - prev[0])) / Math.max(1e-9, a[0] - prev[0]);
    prev = a;
  }
  return prev[1];
}

/** Segment reference price in current nominal money. */
export function segmentRefPrice(state: GameState, seg: SegmentDef): number {
  const y = yearFrac(state.settings.startYear, state.day);
  return seg.refPrice * state.economy.priceIndex * interpolate(ERA_PRICE[seg.category], y);
}

export function segmentScore(p: Product, seg: SegmentDef): number {
  let s = 0;
  for (const [k, w] of Object.entries(seg.bench)) s += (p.stats.bench[k] ?? 0) * w;
  return s;
}

/** Potential buyers per month for a segment right now. */
export function segmentSize(state: GameState, seg: SegmentDef): number {
  const y = yearFrac(state.settings.startYear, state.day);
  const a = ADOPTION[seg.category];
  const adoption = logistic(y, a.mid, a.slope) * Math.max(0.6, 1 + a.growth * (y - 2000));
  return seg.baseUnits * adoption * state.economy.demand * DIFFICULTY[state.settings.difficulty].demand;
}

export interface SegmentView {
  segment: SegmentDef;
  size: number;
  reference: number;
  products: Array<{ product: Product; utility: number; share: number }>;
  /** Share of potential buyers who buy anything. */
  conversion: number;
}

function targetOf(p: Product): string | undefined {
  const s = p.spec;
  return s.kind === 'cpu' || s.kind === 'gpu' ? s.target : undefined;
}

export function productUtility(state: GameState, p: Product, company: Company, seg: SegmentDef, reference: number, effRef: number): number {
  const score = segmentScore(p, seg);
  if (score <= 0 || p.price <= 0) return -Infinity;
  const x = score / Math.max(1e-9, reference * seg.expect);
  const perf = x >= 1 ? seg.perfW * 0.45 * Math.log(x) : seg.perfW * Math.log(x);
  const refPrice = segmentRefPrice(state, seg);
  const price = -seg.priceW * Math.log(p.price / refPrice);
  const brand = seg.brandW * ((company.reputation - 50) / 50);
  const q = p.reviewScore !== null ? p.reviewScore * 10 : p.stats.quality;
  const quality = seg.qualityW * ((q - 60) / 40);
  const eff = effRef > 0 ? seg.efficiencyW * clamp(Math.log(score / Math.max(1, p.stats.powerW) / effRef), -2, 1) : 0;
  const t = targetOf(p);
  const mismatch = seg.target && t && t !== seg.target ? -2.5 : 0;
  const ageYears = p.launchedDay !== null ? (state.day - p.launchedDay) / 360 : 0;
  // After-sales (phase 6): longer warranty reassures, visible failures and open issues scare buyers.
  const warranty = 0.15 * Math.log2((p.warrantyMonths ?? 12) / 12) * Math.max(0.6, seg.qualityW);
  const reliability = -seg.qualityW * clamp(((p.failRate ?? 0.002) - 0.002) * 150, -0.3, 1.5);
  const issue = p.issue && !p.issue.resolved ? -0.6 : 0;
  const u = clamp(perf, -6, 1.6) + price + brand + quality + eff + mismatch + p.buzz * 0.6 - ageYears * 0.08 + warranty + reliability + issue;
  return finite(u, -Infinity);
}

export function analyzeSegment(state: GameState, seg: SegmentDef, onSale: Product[], companies: Map<string, Company>): SegmentView {
  const items = onSale.filter((p) => p.category === seg.category);
  const scores = items.map((p) => segmentScore(p, seg)).sort((a, b) => b - a);
  const reference = Math.max(1e-6, median(scores.slice(0, 5)));
  const effRef = median(items.map((p) => segmentScore(p, seg) / Math.max(1, p.stats.powerW)));
  const rows = items.map((product) => {
    const company = companies.get(product.companyId);
    const utility = company ? productUtility(state, product, company, seg, reference, effRef) : -Infinity;
    const reach = clamp(company?.awareness ?? 0, 0.01, 1) ** 1.2;
    return { product, utility, weight: Number.isFinite(utility) ? reach * Math.exp(Math.min(utility, 8)) : 0 };
  });
  const total = 1 + rows.reduce((s, r) => s + r.weight, 0);
  return {
    segment: seg,
    size: segmentSize(state, seg),
    reference,
    conversion: (total - 1) / total,
    products: rows.map((r) => ({ product: r.product, utility: r.utility, share: r.weight / total })),
  };
}

export function analyzeMarket(state: GameState): SegmentView[] {
  const onSale = state.products.filter((p) => p.status === 'onSale');
  const companies = new Map(state.companies.map((c) => [c.id, c]));
  return SEGMENTS.map((seg) => analyzeSegment(state, seg, onSale, companies));
}

/** Integer units from an expected value using the seeded RNG (keeps totals unbiased). */
function stochasticRound(state: GameState, x: number): number {
  const f = Math.floor(x);
  return f + (next(state.rng) < x - f ? 1 : 0);
}

export function dailySales(state: GameState): void {
  const views = analyzeMarket(state);
  const companies = new Map(state.companies.map((c) => [c.id, c]));
  const byId = new Map(state.products.map((p) => [p.id, p]));
  const bom = new Map<CategoryId, number>();
  const bomOf = (c: CategoryId) => {
    let f = bom.get(c);
    if (f === undefined) bom.set(c, (f = bomFactor(state, c)));
    return f;
  };
  for (const v of views) {
    const daily = v.size / DAYS_PER_MONTH;
    for (const row of v.products) {
      if (row.share <= 0) continue;
      const p = row.product;
      const demand = stochasticRound(state, daily * row.share);
      if (demand <= 0) continue;
      const company = companies.get(p.companyId);
      if (!company) continue;
      const sold = p.infiniteStock ? demand : Math.min(demand, p.inventory);
      if (!p.infiniteStock) {
        p.missedUnits += demand - sold;
        if (sold <= 0) continue;
        p.inventory -= sold;
      }
      const revenue = sold * p.price;
      const unitCost = p.infiniteStock ? p.stats.unitCost * bomOf(p.category) : p.avgUnitCost;
      trackSale(p, sold);
      p.unitsSold += sold;
      p.monthUnits += sold;
      p.revenue += revenue;
      p.grossProfit += revenue - sold * unitCost;
      const bucket = (state.market.current[company.id] ??= {});
      bucket[p.category] = (bucket[p.category] ?? 0) + sold;
      if (company.isPlayer) recordPlayerSale(state, revenue, sold * unitCost);
      else company.cash += revenue - sold * unitCost;
      if (p.spec.kind === 'desktop' || p.spec.kind === 'laptop' || p.spec.kind === 'server') supplyComponents(state, p, sold, byId, companies, bomOf);
    }
  }
}

/** Every component in a desktop: processor, graphics card and fitted parts. */
export function pcComponents(spec: PcSpec): ComponentRef[] {
  return systemComponents(spec).map((c) => c.ref);
}

/**
 * OEM supply: when a system sells, each component bought from another company is sold by its
 * maker at the OEM price agreed when the system was designed. The player's components come out of
 * their stock; if the shelf is empty the system maker falls back to a generic part and the player
 * loses that sale. Rivals build to order.
 */
function supplyComponents(state: GameState, pc: Product, units: number, byId: Map<string, Product>, companies: Map<string, Company>, bomOf: (c: CategoryId) => number): void {
  for (const { ref, qty } of systemComponents(pc.spec)) {
    if (ref.companyId === pc.companyId) continue;
    const part = byId.get(ref.productId);
    const maker = companies.get(ref.companyId);
    if (!part || !maker || maker.bankrupt) continue;
    const want = units * qty;
    let n = want;
    if (!part.infiniteStock) {
      n = Math.min(want, part.inventory);
      part.missedUnits += want - n;
      if (n <= 0) continue;
      part.inventory -= n;
    }
    const revenue = n * ref.unitCost;
    const unitCost = part.infiniteStock ? part.stats.unitCost * bomOf(part.category) : part.avgUnitCost;
    trackSale(part, n);
    part.oemUnitsSold = (part.oemUnitsSold ?? 0) + n;
    part.oemRevenue = (part.oemRevenue ?? 0) + revenue;
    part.oemMonthUnits = (part.oemMonthUnits ?? 0) + n;
    part.oemMonthRevenue = (part.oemMonthRevenue ?? 0) + revenue;
    part.revenue += revenue;
    part.grossProfit += revenue - n * unitCost;
    const bucket = (state.market.current[maker.id] ??= {});
    bucket[part.category] = (bucket[part.category] ?? 0) + n;
    if (maker.isPlayer) recordPlayerSale(state, revenue, n * unitCost);
    else maker.cash += revenue - n * unitCost;
  }
}

/** Review score (0..10) given at launch, judged in the product's best-fitting segment. */
export function reviewScore(state: GameState, p: Product): number {
  const views = analyzeMarket({ ...state, products: [...state.products.filter((x) => x.status === 'onSale' && x.id !== p.id), { ...p, status: 'onSale' }] });
  let best = -Infinity;
  let value = 0.5;
  for (const v of views) {
    if (v.segment.category !== p.category) continue;
    const score = segmentScore(p, v.segment);
    const perfRel = score / Math.max(1e-9, v.reference * v.segment.expect);
    const priceRel = p.price / segmentRefPrice(state, v.segment);
    const row = v.products.find((r) => r.product.id === p.id);
    if (row && row.utility > best) {
      best = row.utility;
      value = perfRel / priceRel ** 0.7;
    }
  }
  const s = 4.6 + 2.0 * Math.log(Math.max(0.05, value)) + (p.stats.quality - 60) / 25 + (p.stats.thermal - 50) / 80;
  return Math.round(clamp(finite(s, 5), 1, 10) * 10) / 10;
}

/** Monthly brand dynamics: awareness from marketing & sales, reputation from reviews. */
export function monthlyBrand(state: GameState, marketingSpend: Map<string, number>, marketingPower: number): void {
  for (const c of state.companies) {
    if (c.bankrupt) continue;
    const products = state.products.filter((p) => p.companyId === c.id && p.status === 'onSale');
    const spend = marketingSpend.get(c.id) ?? 0;
    const pi = state.economy.priceIndex;
    const units = products.reduce((s, p) => s + p.monthUnits, 0);
    const fromSpend = 1 - Math.exp(-spend / (1_500_000 * pi));
    const fromSales = 1 - Math.exp(-units / 400_000);
    const fromTeam = c.isPlayer ? marketingPower * 0.004 : 0;
    const gain = (1 - c.awareness) * (0.25 * fromSpend + 0.08 * fromSales + fromTeam);
    c.awareness = clamp(c.awareness * 0.985 + gain, 0.01, 0.98);

    const reviewed = products.filter((p) => p.reviewScore !== null);
    if (reviewed.length) {
      const w = reviewed.reduce((s, p) => s + p.monthUnits + 1, 0);
      const avg = reviewed.reduce((s, p) => s + (p.reviewScore as number) * 10 * (p.monthUnits + 1), 0) / w;
      // Failing products drag the brand down (phase 6).
      const failPenalty = clamp(((c.failRate ?? 0.002) - 0.002) * 2000, -2, 20);
      c.reputation = clamp(c.reputation + (avg - failPenalty - c.reputation) * 0.08, 1, 100);
    } else {
      c.reputation = clamp(c.reputation + (40 - c.reputation) * 0.01, 1, 100);
    }
    c.fans = Math.round(c.fans * 0.995 + products.reduce((s, p) => s + p.monthUnits * ((p.reviewScore ?? 5) / 10) * 0.02, 0));
  }
  for (const p of state.products) {
    if (p.status !== 'onSale') continue;
    const target = 1 - Math.exp(-p.marketingPerMonth / (120_000 * state.economy.priceIndex));
    p.buzz = clamp(p.buzz * 0.8 + (target - p.buzz * 0.8) * 0.5, 0, 1);
  }
}

export function closeMarketMonth(state: GameState): void {
  state.market.units = state.market.current;
  state.market.current = {};
  const totals: Partial<Record<CategoryId, number>> = {};
  for (const byCat of Object.values(state.market.units)) {
    for (const [cat, n] of Object.entries(byCat) as Array<[CategoryId, number]>) totals[cat] = (totals[cat] ?? 0) + n;
  }
  state.market.totalUnits = totals;
  for (const p of state.products) {
    p.lastMonthUnits = p.monthUnits;
    p.monthUnits = 0;
    if (p.oemMonthUnits !== undefined) {
      p.oemLastMonthUnits = p.oemMonthUnits;
      p.oemMonthUnits = 0;
      p.oemMonthRevenue = 0;
    }
    p.missedUnits = 0;
  }
}

export function marketShare(state: GameState, companyId: string, cat: CategoryId): number {
  const total = state.market.totalUnits[cat] ?? 0;
  if (!total) return 0;
  return (state.market.units[companyId]?.[cat] ?? 0) / total;
}

/** Editor preview: how a not-yet-launched product would fare today (best segment, share, units). */
export function previewMarket(state: GameState, p: Product): { segmentId: string | null; share: number; units: number; review: number } {
  const others = state.products.filter((x) => x.status === 'onSale' && x.id !== p.id);
  const test: Product = { ...p, status: 'onSale', launchedDay: state.day, reviewScore: null };
  const companies = new Map(state.companies.map((c) => [c.id, c]));
  let best: { segmentId: string | null; share: number; units: number } = { segmentId: null, share: 0, units: 0 };
  for (const seg of SEGMENTS) {
    if (seg.category !== p.category) continue;
    const v = analyzeSegment(state, seg, [...others, test], companies);
    const row = v.products.find((r) => r.product.id === p.id);
    const units = (row?.share ?? 0) * v.size;
    if (units > best.units) best = { segmentId: seg.id, share: row?.share ?? 0, units };
  }
  return { ...best, review: reviewScore(state, test) };
}
