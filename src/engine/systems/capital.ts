/**
 * Capital markets (phase 7, spec §44–45): a stock market where every listed company has a daily
 * share price that drifts towards its fundamental value (cash, earnings, revenue, brand, growth,
 * economic cycle and investor sentiment), dividends, the player's IPO and later share issues,
 * buybacks and dividend policy, investor expectations and annual shareholder meetings; and
 * acquisitions: minority stakes on the market, takeover offers with negotiation and due
 * diligence, subsidiaries with their own brand strategy and price policy, cash upstreaming and
 * full mergers that transfer products, technology, staff and brand.
 *
 * Rivals' accounts are derived from their cash flow (no separate ledger), so revenue and profit
 * per month come from products sold and the change in cash.
 */
import { clamp, finite, sum } from '../core/math';
import { chance, gauss, range } from '../core/rng';
import {
  CATEGORY_IDS, type Capital, type CategoryId, type Company, type CompanyBooks, type DealTalk, type Employee, type GameState, type Stock, type Strategy,
} from '../core/types';
import { TECHS, type ResearchCategory } from '../data/technologies';
import { COMPETITORS } from '../data/world';
import { CYCLE_DAYS } from './competitors';
import { companyValue, spend } from './finance';
import { generateCandidates, office } from './hr';
import { marketShare } from './market';
import { companyById, currentDate, currentYear, player, pushNews } from './state';

export const STRATEGIES: readonly Strategy[] = ['premium', 'budget', 'performance', 'efficiency', 'enterprise', 'research', 'gamer', 'aggressive'];

/** On-market purchases stop at this stake; above it a takeover offer is required. */
export const STAKE_CAP = 0.3;
export const TRADE_FEE = 0.005;
export const IPO_FEE = 0.06;
export const IPO_FLOATS = [0.1, 0.2, 0.3, 0.4] as const;
export const PLAYER_SHARES = 10_000_000;
const DILIGENCE_DAYS = 180;
const OFFER_COOLDOWN = 90;

export function initialCapital(): Capital {
  return {
    stocks: {},
    books: {},
    holdings: {},
    subsidiaries: {},
    talks: {},
    own: { shares: PLAYER_SHARES, founderShares: PLAYER_SHARES, listed: false, payout: 0, expected: 0, founderCash: 0, approval: 50 },
    index: 1000,
    indexDaily: [1000],
    indexMonthly: [1000],
    sentiment: 0,
  };
}

const sizeOf = (c: Company): number => COMPETITORS.find((d) => d.id === c.id)?.size ?? 0.3;
const push = (xs: number[], v: number, max: number) => {
  xs.push(v);
  if (xs.length > max) xs.splice(0, xs.length - max);
};

export const annualized = (xs: readonly number[], n = 12): number => {
  const r = xs.slice(-n);
  return r.length ? (sum(r) / r.length) * 12 : 0;
};

/** Revenue growth of the last 6 months over the 6 before (0 without enough history). */
export function growthOf(xs: readonly number[]): number {
  if (xs.length < 12) return 0;
  const a = sum(xs.slice(-6));
  const b = sum(xs.slice(-12, -6));
  return b > 0 ? clamp(a / b - 1, -0.6, 1) : 0;
}

function booksOf(state: GameState, c: Company): CompanyBooks {
  return (state.capital.books[c.id] ??= { revenue: [], profit: [], lastCash: c.cash, adj: 0 });
}

/** Price/earnings multiple from the economic cycle, growth and investor mood. */
export function peMultiple(state: GameState, growth: number): number {
  const phase = { expansion: 1.15, recovery: 1, slowdown: 0.92, recession: 0.75 }[state.economy.phase];
  return clamp(12 * phase * (1 + clamp(growth, -0.4, 0.6)) * (1 + state.capital.sentiment), 4, 30);
}

/** Fundamental value of a rival: cash, earnings multiple, revenue weighted by brand strength. */
export function rivalValue(state: GameState, c: Company): number {
  const b = booksOf(state, c);
  const rev = annualized(b.revenue);
  const profit = annualized(b.profit);
  const growth = growthOf(b.revenue);
  const brand = (c.reputation / 50) * (0.5 + c.awareness);
  let v = Math.max(0, c.cash) * 0.9 + Math.min(0, c.cash) + Math.max(0, profit) * peMultiple(state, growth) + rev * 0.35 * brand;
  if (profit < 0) v += profit * 2;
  return Math.max(finite(v), (1_000_000 + rev * 0.05) * state.economy.priceIndex);
}

/** Fair value of any company (the player's uses the full balance-sheet valuation). */
export const valueOf = (state: GameState, c: Company): number => (c.isPlayer ? companyValue(state) : rivalValue(state, c));

export function ensureStock(state: GameState, c: Company): Stock {
  const cap = state.capital;
  let st = cap.stocks[c.id];
  if (st) return st;
  const def = COMPETITORS.find((d) => d.id === c.id);
  const value = Math.max(c.cash, 0) * 1.4 + 5_000_000 * state.economy.priceIndex;
  const price = 40 * state.economy.priceIndex;
  const shares = Math.max(1_000_000, Math.round(value / price / 1000) * 1000);
  st = { companyId: c.id, shares, price, fair: price, daily: [price], monthly: [price], listed: !def?.parts || def.size >= 0.3, dividend: 0 };
  cap.stocks[c.id] = st;
  booksOf(state, c);
  return st;
}

export const stakeOf = (state: GameState, id: string): number => {
  const h = state.capital.holdings[id];
  const st = state.capital.stocks[id];
  return h && st && st.shares > 0 ? h.shares / st.shares : 0;
};

export const isSubsidiary = (state: GameState, id: string): boolean => companyById(state, id)?.parentId === state.playerId;

/** Share price the player would pay as the basis of an offer (market price, or fair value if private). */
export const basePrice = (st: Stock): number => (st.listed ? st.price : st.fair);

// ---------------------------------------------------------------- daily market

export function dailyCapital(state: GameState): void {
  const cap = state.capital;
  if (!cap) return;
  cap.sentiment = clamp(cap.sentiment * 0.99 + gauss(state.rng) * 0.01, -0.35, 0.35);
  const drift = { expansion: 0.0004, recovery: 0.0003, slowdown: -0.0001, recession: -0.0006 }[state.economy.phase];
  const market = drift + gauss(state.rng) * 0.007 + cap.sentiment * 0.0005;
  let before = 0;
  let after = 0;
  for (const st of Object.values(cap.stocks)) {
    if (!st.listed) continue;
    if (st.companyId === state.playerId) st.fair = companyValue(state) / Math.max(1, cap.own.shares);
    const fair = Math.max(0.01, st.fair);
    const r = market + 0.025 * Math.log(fair / Math.max(0.01, st.price)) + gauss(state.rng) * 0.013;
    const next = clamp(st.price * Math.exp(clamp(r, -0.25, 0.25)), 0.01, 1e9);
    before += st.shares * st.price;
    after += st.shares * next;
    st.price = next;
    push(st.daily, next, 120);
  }
  if (before > 0) cap.index = Math.max(1, cap.index * (after / before));
  push(cap.indexDaily, cap.index, 120);
}

// ---------------------------------------------------------------- monthly close

function writeOff(state: GameState, id: string): void {
  const cap = state.capital;
  const h = cap.holdings[id];
  if (h && h.shares > 0) {
    state.ledger.investment = (state.ledger.investment ?? 0) - h.cost;
    const c = companyById(state, id);
    pushNews(state, { kind: 'finance', severity: 'bad', key: 'news.capital.writeOff', params: { name: c?.name ?? id }, player: true });
  }
  delete cap.holdings[id];
  delete cap.subsidiaries[id];
}

/** Rival books, fair values, dividends, subsidiaries' upstream cash and rival takeovers. Runs before the market month closes. */
export function closeCapitalMonth(state: GameState): void {
  const cap = state.capital;
  if (!cap) return;
  const quarter = currentDate(state).month % 3 === 1;
  const revenueOf = new Map<string, number>();
  for (const p of state.products) revenueOf.set(p.companyId, (revenueOf.get(p.companyId) ?? 0) + p.monthUnits * p.price + (p.oemMonthRevenue ?? 0));

  for (const c of state.companies) {
    if (c.isPlayer || c.merged) continue;
    const st = ensureStock(state, c);
    const b = booksOf(state, c);
    if (c.bankrupt) {
      if (st.listed || cap.holdings[c.id]) {
        st.listed = false;
        st.price = 0;
        st.fair = 0;
        writeOff(state, c.id);
      }
      continue;
    }
    push(b.revenue, revenueOf.get(c.id) ?? 0, 24);
    push(b.profit, c.cash - b.lastCash + b.adj, 24);
    b.adj = 0;
    if (!st.calibrated) calibrate(state, c, st);
    st.fair = rivalValue(state, c) / st.shares;

    // Subsidiaries send part of their profit up; independent companies pay quarterly dividends.
    const monthProfit = b.profit[b.profit.length - 1] ?? 0;
    if (c.parentId) {
      const payout = c.parentId === state.playerId ? (cap.subsidiaries[c.id]?.payout ?? 0.5) : 0.5;
      const amount = monthProfit > 0 && c.cash > 0 ? Math.min(c.cash, monthProfit * payout) : 0;
      if (amount > 0) {
        c.cash -= amount;
        b.adj += amount;
        if (c.parentId === state.playerId) {
          const toPlayer = amount * stakeOf(state, c.id);
          state.ledger.investment = (state.ledger.investment ?? 0) + toPlayer;
          player(state).cash += toPlayer;
        } else {
          const parent = companyById(state, c.parentId);
          if (parent) parent.cash += amount;
        }
      }
      // A rival parent keeps its subsidiary afloat.
      const parent = companyById(state, c.parentId);
      if (parent && !parent.isPlayer && c.cash < 0 && parent.cash > -c.cash * 3) {
        parent.cash += c.cash;
        b.adj += c.cash;
        c.cash = 0;
        c.negativeCashMonths = 0;
      }
    } else if (quarter) {
      const annual = annualized(b.profit);
      const share = c.ai?.strategy === 'research' || c.ai?.strategy === 'aggressive' ? 0.1 : 0.3;
      st.dividend = annual > 0 ? (annual * share) / st.shares : 0;
      const total = (st.dividend / 4) * st.shares;
      if (total > 0 && c.cash > total * 3) {
        c.cash -= total;
        b.adj += total;
        const h = cap.holdings[c.id];
        if (h && h.shares > 0) {
          const mine = (st.dividend / 4) * h.shares;
          state.ledger.investment = (state.ledger.investment ?? 0) + mine;
          player(state).cash += mine;
        }
      }
    }
    b.lastCash = c.cash;
    push(st.monthly, st.price, 240);
  }
  const own = cap.stocks[state.playerId];
  if (own && own.listed) push(own.monthly, own.price, 240);
  for (const st of Object.values(cap.stocks)) if (st.listed) splitIfHigh(state, st);
  push(cap.indexMonthly, cap.index, 240);
  rivalTakeovers(state);
}

/** First month: set the share count so the price starts in a normal range ($20–100). */
function calibrate(state: GameState, c: Company, st: Stock): void {
  const value = rivalValue(state, c);
  const target = (20 + sizeOf(c) * 80) * state.economy.priceIndex;
  const shares = Math.max(100_000, Math.round(value / target / 1000) * 1000);
  const ratio = shares / st.shares;
  const h = state.capital.holdings[c.id];
  if (h) h.shares = Math.round(h.shares * ratio);
  st.shares = shares;
  st.price = st.fair = value / shares;
  st.daily = [st.price];
  st.monthly = [];
  st.calibrated = true;
}

/** Stock split 4:1 when the price gets very high, as real companies do. */
function splitIfHigh(state: GameState, st: Stock): void {
  if (st.price < 400 * state.economy.priceIndex) return;
  const k = 4;
  st.shares *= k;
  st.price /= k;
  st.fair /= k;
  st.dividend /= k;
  st.daily = st.daily.map((x) => x / k);
  st.monthly = st.monthly.map((x) => x / k);
  const h = state.capital.holdings[st.companyId];
  if (h) h.shares *= k;
  if (st.companyId === state.playerId) {
    const own = state.capital.own;
    own.shares *= k;
    own.founderShares *= k;
    pushNews(state, { kind: 'finance', severity: 'info', key: 'news.capital.split', params: { k }, player: true });
  }
}

/** Cash-rich rivals buy distressed companies in their field instead of letting them fail. */
function rivalTakeovers(state: GameState): void {
  const cap = state.capital;
  for (const t of state.companies) {
    if (t.isPlayer || t.bankrupt || t.merged || t.parentId || !t.ai || t.negativeCashMonths < 2) continue;
    if (!chance(state.rng, 0.35)) continue;
    const value = rivalValue(state, t);
    const inject = sizeOf(t) * 20_000_000 * state.economy.priceIndex;
    const need = value * 1.25 + Math.max(0, -t.cash) + inject;
    const buyers = state.companies.filter(
      (b) => !b.isPlayer && !b.bankrupt && !b.merged && !b.parentId && b.id !== t.id && b.ai && b.cash > need * 3 && b.ai.focus.some((f) => t.ai?.focus.includes(f)),
    );
    if (!buyers.length) continue;
    const buyer = buyers.reduce((a, b) => (b.cash > a.cash ? b : a));
    buyer.cash -= need;
    t.cash = inject;
    t.negativeCashMonths = 0;
    t.parentId = buyer.id;
    const st = ensureStock(state, t);
    const b = booksOf(state, t);
    b.lastCash = t.cash;
    // Minority shareholders, the player included, are bought out at the offer price.
    const h = cap.holdings[t.id];
    if (h && h.shares > 0) {
      const proceeds = h.shares * basePrice(st) * 1.25;
      state.ledger.investment = (state.ledger.investment ?? 0) + proceeds - h.cost;
      player(state).cash += proceeds;
      delete cap.holdings[t.id];
    }
    st.listed = false;
    pushNews(state, { kind: 'competitor', severity: 'info', key: 'news.capital.rivalAcquired', params: { buyer: buyer.name, name: t.name }, player: false });
  }
}

/** The player's listed company: quarterly results vs. expectations, dividends and the annual meeting. Runs after the month's report. */
export function playerCapitalMonth(state: GameState): void {
  const cap = state.capital;
  const own = cap?.own;
  if (!own?.listed) return;
  const st = cap.stocks[state.playerId];
  if (!st) return;
  const { month } = currentDate(state);
  if (month % 3 === 1 && state.reports.length >= 3) {
    const quarter = state.reports.slice(-3);
    const profit = sum(quarter.map((r) => r.netProfit));
    const revenue = sum(quarter.map((r) => r.revenue));
    const surprise = (profit - own.expected) / Math.max(Math.abs(own.expected), revenue * 0.03, 1);
    const move = clamp(surprise * 0.08, -0.15, 0.12);
    st.price *= Math.exp(move);
    own.lastSurprise = surprise;
    pushNews(state, {
      kind: 'finance', severity: surprise >= 0 ? 'good' : 'bad', key: surprise >= 0 ? 'news.capital.beat' : 'news.capital.miss',
      params: { profit: Math.round(profit), expected: Math.round(own.expected), move: Math.round(move * 1000) / 10 }, player: true,
    });
    own.expected = own.expected * 0.5 + profit * 0.5 * 1.02;
    // Dividends: a share of the quarter's profit; the founder's part becomes personal wealth.
    if (own.payout > 0 && profit > 0) {
      const total = profit * own.payout;
      const p = player(state);
      if (p.cash > total * 1.5) {
        p.cash -= total;
        own.founderCash += total * (own.founderShares / own.shares);
        st.dividend = (total * 4) / own.shares;
        pushNews(state, { kind: 'finance', severity: 'info', key: 'news.capital.dividendPaid', params: { amount: Math.round(total) }, player: true });
      } else st.dividend = 0;
    } else st.dividend = 0;
  }
  if (month === 1 && st.monthly.length >= 13) {
    const ret = st.price / Math.max(0.01, st.monthly[st.monthly.length - 13] ?? st.price) - 1;
    own.approval = Math.round(clamp(50 + ret * 120 + (st.dividend > 0 ? 5 : 0), 5, 95));
    const control = own.founderShares / own.shares;
    const pressure = control < 0.5 && own.approval < 30;
    if (pressure) player(state).reputation = Math.max(0, player(state).reputation - 2);
    pushNews(state, {
      kind: 'finance', severity: pressure ? 'bad' : own.approval >= 50 ? 'good' : 'warn', key: pressure ? 'news.capital.boardPressure' : 'news.capital.meeting',
      params: { approval: own.approval }, player: true,
    });
  }
}

// ---------------------------------------------------------------- the player's own shares

export interface IpoCheck {
  ok: boolean;
  months: number;
  revenue: number;
  value: number;
  minRevenue: number;
  minValue: number;
}

export function ipoCheck(state: GameState): IpoCheck {
  const recent = state.reports.slice(-12);
  const revenue = sum(recent.map((r) => r.revenue));
  const value = companyValue(state);
  const minRevenue = 25_000_000 * state.economy.priceIndex;
  const minValue = 60_000_000 * state.economy.priceIndex;
  return { ok: recent.length >= 12 && revenue >= minRevenue && value >= minValue, months: recent.length, revenue, value, minRevenue, minValue };
}

export function ipoQuote(state: GameState, float: number): { price: number; newShares: number; proceeds: number } {
  const own = state.capital.own;
  const price = (companyValue(state) / own.shares) * 0.9;
  const newShares = Math.round((own.shares * float) / (1 - float));
  return { price, newShares, proceeds: newShares * price * (1 - IPO_FEE) };
}

export function goPublic(state: GameState, float: number): string | null {
  const own = state.capital.own;
  if (own.listed) return 'error.alreadyListed';
  if (!IPO_FLOATS.some((f) => Math.abs(f - float) < 1e-9)) return 'error.badFloat';
  if (!ipoCheck(state).ok && state.settings.mode !== 'sandbox') return 'error.ipoNotReady';
  const q = ipoQuote(state, float);
  if (!(q.price > 0)) return 'error.ipoNotReady';
  player(state).cash += q.proceeds;
  own.shares += q.newShares;
  own.listed = true;
  own.ipoDay = state.day;
  own.expected = sum(state.reports.slice(-3).map((r) => r.netProfit));
  state.capital.stocks[state.playerId] = { companyId: state.playerId, shares: own.shares, price: q.price, fair: q.price, daily: [q.price], monthly: [q.price], listed: true, dividend: 0 };
  pushNews(state, { kind: 'finance', severity: 'good', key: 'news.capital.ipo', params: { name: player(state).name, amount: Math.round(q.proceeds), price: Math.round(q.price * 100) / 100 }, player: true });
  return null;
}

/** Secondary offering: new shares at a small discount to the market price. */
export function issueShares(state: GameState, pct: number): string | null {
  const own = state.capital.own;
  const st = state.capital.stocks[state.playerId];
  if (!own.listed || !st) return 'error.notListed';
  if (!(pct >= 0.01 && pct <= 0.25)) return 'error.badAmount';
  const n = Math.round(own.shares * pct);
  const proceeds = n * st.price * 0.95 * 0.97;
  player(state).cash += proceeds;
  own.shares += n;
  st.shares = own.shares;
  st.price *= 0.97;
  pushNews(state, { kind: 'finance', severity: 'info', key: 'news.capital.issue', params: { shares: n, amount: Math.round(proceeds) }, player: true });
  return null;
}

/** Buy back public shares at a small premium; the founder's control rises. */
export function buyback(state: GameState, pct: number): string | null {
  const own = state.capital.own;
  const st = state.capital.stocks[state.playerId];
  if (!own.listed || !st) return 'error.notListed';
  if (!(pct >= 0.01 && pct <= 0.25)) return 'error.badAmount';
  const n = Math.round(own.shares * pct);
  if (n > (own.shares - own.founderShares) * 0.9) return 'error.floatTooSmall';
  const cost = n * st.price * 1.02;
  const p = player(state);
  if (p.cash < cost && state.settings.mode !== 'sandbox') return 'error.noCash';
  p.cash -= cost;
  own.shares -= n;
  st.shares = own.shares;
  st.price *= 1.01;
  pushNews(state, { kind: 'finance', severity: 'info', key: 'news.capital.buyback', params: { shares: n, amount: Math.round(cost) }, player: true });
  return null;
}

export function setPayout(state: GameState, payout: number): string | null {
  if (!state.capital.own.listed) return 'error.notListed';
  if (!(payout >= 0 && payout <= 0.8)) return 'error.badAmount';
  state.capital.own.payout = payout;
  return null;
}

// ---------------------------------------------------------------- trading other companies' shares

export function tradeQuote(state: GameState, id: string, shares: number): { price: number; total: number } {
  const st = state.capital.stocks[id];
  if (!st) return { price: 0, total: 0 };
  const impact = (Math.abs(shares) / st.shares) * 3;
  const price = shares >= 0 ? st.price * (1 + impact / 2) : st.price * (1 - impact / 2);
  const gross = Math.abs(shares) * price;
  return { price, total: shares >= 0 ? gross * (1 + TRADE_FEE) : gross * (1 - TRADE_FEE) };
}

function tradable(state: GameState, id: string): Stock | string {
  const c = companyById(state, id);
  if (!c || c.isPlayer) return 'error.unknownCompany';
  if (c.bankrupt || c.merged) return 'error.companyGone';
  const st = state.capital.stocks[id];
  if (!st || !st.listed) return 'error.notListed';
  return st;
}

export function buyShares(state: GameState, id: string, shares: number): string | null {
  const st = tradable(state, id);
  if (typeof st === 'string') return st;
  const n = Math.floor(shares);
  if (!(n > 0)) return 'error.badAmount';
  const h = state.capital.holdings[id];
  const after = ((h?.shares ?? 0) + n) / st.shares;
  if (after > STAKE_CAP + 1e-9 && !isSubsidiary(state, id)) return 'error.stakeCap';
  if (after > 1) return 'error.badAmount';
  const q = tradeQuote(state, id, n);
  const p = player(state);
  if (p.cash < q.total && state.settings.mode !== 'sandbox') return 'error.noCash';
  p.cash -= q.total;
  const hold = (state.capital.holdings[id] ??= { shares: 0, cost: 0 });
  hold.shares += n;
  hold.cost += q.total;
  st.price *= 1 + (n / st.shares) * 3;
  return null;
}

export function sellShares(state: GameState, id: string, shares: number): string | null {
  const st = tradable(state, id);
  if (typeof st === 'string') return st;
  const h = state.capital.holdings[id];
  const n = Math.floor(shares);
  if (!h || !(n > 0) || n > h.shares) return 'error.badAmount';
  const q = tradeQuote(state, id, -n);
  const basis = (h.cost * n) / h.shares;
  state.ledger.investment = (state.ledger.investment ?? 0) + q.total - basis;
  player(state).cash += q.total;
  h.shares -= n;
  h.cost -= basis;
  st.price *= Math.max(0.05, 1 - (n / st.shares) * 3);
  if (h.shares <= 0) delete state.capital.holdings[id];
  const c = companyById(state, id);
  if (c && c.parentId === state.playerId && stakeOf(state, id) < 0.5) {
    c.parentId = undefined;
    delete state.capital.subsidiaries[id];
    pushNews(state, { kind: 'finance', severity: 'info', key: 'news.capital.lostControl', params: { name: c.name }, player: true });
  }
  return null;
}

// ---------------------------------------------------------------- takeovers

export function talkOf(state: GameState, id: string): DealTalk {
  const cap = state.capital;
  let t = cap.talks[id];
  if (!t) {
    const c = companyById(state, id);
    const st = c ? ensureStock(state, c) : undefined;
    const value = st ? basePrice(st) * st.shares : 0;
    t = { noise: range(state.rng, -0.08, 0.08), liabilities: chance(state.rng, 0.45) ? value * range(state.rng, 0.03, 0.15) : 0 };
    cap.talks[id] = t;
  }
  return t;
}

/** Premium over the share price the target's board will accept (hidden from the player). */
export function requiredPremium(state: GameState, c: Company, target: number): number {
  const st = ensureStock(state, c);
  const b = booksOf(state, c);
  let r = 0.32 + talkOf(state, c.id).noise;
  if (c.negativeCashMonths > 0 || c.cash < 0) r -= 0.18;
  if (annualized(b.profit, 6) < 0) r -= 0.08;
  r += growthOf(b.revenue) * 0.2;
  r -= stakeOf(state, c.id) * 0.35;
  if (target >= 1) r += 0.05;
  if (!st.listed) r += 0.05;
  return clamp(r, 0.03, 0.75);
}

export function diligenceCost(state: GameState, id: string): number {
  const st = state.capital.stocks[id];
  return Math.max(80_000 * state.economy.priceIndex, st ? basePrice(st) * st.shares * 0.002 : 0);
}

export const diligenceValid = (state: GameState, t: DealTalk | undefined): boolean => !!t?.diligence && state.day - t.diligence.day <= DILIGENCE_DAYS;

/** Paid investigation: reveals the board's price range and hidden liabilities. */
export function dueDiligence(state: GameState, id: string): string | null {
  const c = companyById(state, id);
  if (!c || c.isPlayer) return 'error.unknownCompany';
  if (c.bankrupt || c.merged) return 'error.companyGone';
  const cost = diligenceCost(state, id);
  if (player(state).cash < cost && state.settings.mode !== 'sandbox') return 'error.noCash';
  spend(state, 'other', cost);
  const t = talkOf(state, id);
  const r = requiredPremium(state, c, 1);
  t.diligence = { day: state.day, low: Math.max(0, Math.floor((r - 0.04) * 100) / 100), high: Math.ceil((r + 0.04) * 100) / 100, liabilities: t.liabilities };
  return null;
}

/** Combined market share above which the competition authority blocks a takeover. */
export const ANTITRUST_SHARE = 0.6;

export function antitrustBlock(state: GameState, id: string): CategoryId | null {
  const group = [state.playerId, ...Object.keys(state.capital.subsidiaries), id];
  for (const cat of CATEGORY_IDS) {
    const target = marketShare(state, id, cat);
    if (target < 0.05) continue;
    if (sum(group.map((g) => marketShare(state, g, cat))) > ANTITRUST_SHARE) return cat;
  }
  return null;
}

export function offerCost(state: GameState, id: string, target: number, premium: number): { shares: number; price: number; total: number } {
  const st = state.capital.stocks[id];
  if (!st) return { shares: 0, price: 0, total: 0 };
  const held = state.capital.holdings[id]?.shares ?? 0;
  const shares = Math.max(0, Math.ceil(st.shares * target) - held);
  const price = basePrice(st) * (1 + premium);
  let total = shares * price * 1.01;
  const t = state.capital.talks[id];
  if (diligenceValid(state, t)) total = Math.max(0, total - (t?.liabilities ?? 0));
  return { shares, price, total };
}

export type OfferOutcome = 'accepted' | 'countered' | 'rejected';

export function makeOffer(state: GameState, id: string, target: number, premium: number): OfferOutcome | string {
  const c = companyById(state, id);
  if (!c || c.isPlayer) return 'error.unknownCompany';
  if (c.bankrupt || c.merged) return 'error.companyGone';
  if (c.parentId && c.parentId !== state.playerId) return 'error.ownedByRival';
  if (!(target === 0.51 || target === 1)) return 'error.badAmount';
  if (!(premium >= 0 && premium <= 1.5)) return 'error.badAmount';
  const t = talkOf(state, id);
  if (t.cooldownDay && state.day < t.cooldownDay) return 'error.talksCooldown';
  if (stakeOf(state, id) >= target - 1e-9) return 'error.alreadyOwned';
  const blocked = antitrustBlock(state, id);
  if (blocked) return 'error.antitrust';
  const q = offerCost(state, id, target, premium);
  const p = player(state);
  if (p.cash < q.total && state.settings.mode !== 'sandbox') return 'error.noCash';
  const r = requiredPremium(state, c, target);
  if (premium + 1e-9 < r) {
    if (premium >= r - 0.1) {
      t.counter = Math.ceil(r * 100) / 100;
      return 'countered';
    }
    t.counter = undefined;
    t.cooldownDay = state.day + OFFER_COOLDOWN;
    pushNews(state, { kind: 'finance', severity: 'warn', key: 'news.capital.offerRejected', params: { name: c.name }, player: true });
    return 'rejected';
  }
  // Accepted.
  const st = ensureStock(state, c);
  p.cash -= q.total;
  const hold = (state.capital.holdings[id] ??= { shares: 0, cost: 0 });
  hold.shares += q.shares;
  hold.cost += q.total;
  if (target >= 1) st.listed = false;
  else st.price = Math.max(st.price, q.price * 0.97);
  c.parentId = state.playerId;
  state.capital.subsidiaries[id] ??= { payout: 0.5, acquiredDay: state.day };
  t.counter = undefined;
  if (!diligenceValid(state, t) && t.liabilities > 0) {
    spend(state, 'other', t.liabilities);
    pushNews(state, { kind: 'finance', severity: 'bad', key: 'news.capital.liabilities', params: { name: c.name, amount: Math.round(t.liabilities) }, player: true });
  }
  t.liabilities = 0;
  pushNews(state, { kind: 'finance', severity: 'good', key: target >= 1 ? 'news.capital.acquired' : 'news.capital.majority', params: { name: c.name, amount: Math.round(q.total) }, player: true });
  return 'accepted';
}

// ---------------------------------------------------------------- holding management

export interface SubsidiaryPatch {
  payout?: number;
  strategy?: Strategy;
  priceBias?: number;
  focus?: CategoryId[];
}

export function setSubsidiary(state: GameState, id: string, patch: SubsidiaryPatch): string | null {
  const c = companyById(state, id);
  if (!c || c.parentId !== state.playerId || !c.ai) return 'error.notSubsidiary';
  const sub = (state.capital.subsidiaries[id] ??= { payout: 0.5, acquiredDay: state.day });
  if (patch.payout !== undefined) {
    if (!(patch.payout >= 0 && patch.payout <= 1)) return 'error.badAmount';
    sub.payout = patch.payout;
  }
  if (patch.strategy !== undefined) {
    if (!STRATEGIES.includes(patch.strategy)) return 'error.badStrategy';
    c.ai.strategy = patch.strategy;
    c.ai.cycleDays = CYCLE_DAYS[patch.strategy];
  }
  if (patch.priceBias !== undefined) {
    if (!(patch.priceBias >= -0.2 && patch.priceBias <= 0.2)) return 'error.badAmount';
    const ratio = (1 + patch.priceBias) / (1 + (c.ai.priceBias ?? 0));
    for (const prod of state.products) if (prod.companyId === id && prod.status === 'onSale') prod.price = Math.round(prod.price * ratio * 100) / 100;
    c.ai.priceBias = patch.priceBias;
  }
  if (patch.focus !== undefined) {
    const f = [...new Set(patch.focus)].filter((x) => CATEGORY_IDS.includes(x));
    if (f.length < 1 || f.length > 5) return 'error.badFocus';
    c.ai.focus = f;
  }
  return null;
}

export function injectCash(state: GameState, id: string, amount: number): string | null {
  const c = companyById(state, id);
  if (!c || c.parentId !== state.playerId) return 'error.notSubsidiary';
  if (!(amount > 0)) return 'error.badAmount';
  const p = player(state);
  if (p.cash < amount && state.settings.mode !== 'sandbox') return 'error.noCash';
  p.cash -= amount;
  c.cash += amount;
  booksOf(state, c).adj -= amount;
  const h = (state.capital.holdings[id] ??= { shares: 0, cost: 0 });
  h.cost += amount;
  return null;
}

/** Sell a fully owned (delisted) subsidiary back to the market at 90% of its fair value. */
export function divest(state: GameState, id: string): string | null {
  const c = companyById(state, id);
  if (!c || c.parentId !== state.playerId) return 'error.notSubsidiary';
  const st = ensureStock(state, c);
  const h = state.capital.holdings[id];
  if (!h) return 'error.notSubsidiary';
  const proceeds = h.shares * st.fair * 0.9;
  state.ledger.investment = (state.ledger.investment ?? 0) + proceeds - h.cost;
  player(state).cash += proceeds;
  delete state.capital.holdings[id];
  delete state.capital.subsidiaries[id];
  c.parentId = undefined;
  st.listed = true;
  st.price = st.fair * 0.9;
  pushNews(state, { kind: 'finance', severity: 'info', key: 'news.capital.divested', params: { name: c.name, amount: Math.round(proceeds) }, player: true });
  return null;
}

const TECH_AREAS: Record<CategoryId, ResearchCategory[]> = {
  cpu: ['cpu', 'semiconductor'], gpu: ['gpu', 'semiconductor'], desktop: ['systems'], laptop: ['systems'], server: ['systems'],
  motherboard: ['systems'], ram: ['memory'], storage: ['storage'], psu: ['systems'], case: ['systems'], cooler: ['systems'],
  monitor: ['peripherals'], keyboard: ['peripherals'], mouse: ['peripherals'], headset: ['peripherals'], microphone: ['peripherals'],
  webcam: ['peripherals'], speakers: ['peripherals'], gamepad: ['peripherals'],
};

/** What a merger would transfer (for the UI and the merge itself). */
export function mergePreview(state: GameState, id: string): { products: number; techs: string[]; staff: number; cash: number } {
  const c = companyById(state, id);
  if (!c?.ai) return { products: 0, techs: [], staff: 0, cash: 0 };
  const known = new Set(state.researched);
  const areas = new Set(c.ai.focus.flatMap((f) => TECH_AREAS[f]));
  const year = currentYear(state) - c.ai.techLag;
  const techs: string[] = [];
  for (const t of TECHS) {
    if (known.has(t.id) || t.year > year || !areas.has(t.category)) continue;
    if (t.prereqs.every((p) => known.has(p))) {
      techs.push(t.id);
      known.add(t.id);
    }
  }
  const free = Math.max(0, office(state).capacity - state.employees.length);
  return {
    products: state.products.filter((p) => p.companyId === id && p.status === 'onSale').length,
    techs,
    staff: Math.min(free, Math.round(sizeOf(c) * 25) + 2),
    cash: c.cash,
  };
}

/** Fold a fully owned subsidiary into the player: products, technology, staff, brand and cash. */
export function mergeSubsidiary(state: GameState, id: string): string | null {
  const c = companyById(state, id);
  if (!c || c.parentId !== state.playerId) return 'error.notSubsidiary';
  if (stakeOf(state, id) < 0.999) return 'error.needFullOwnership';
  const p = player(state);
  const preview = mergePreview(state, id);
  p.cash += c.cash;
  for (const prod of state.products) {
    if (prod.companyId !== id || prod.status !== 'onSale') continue;
    prod.companyId = p.id;
    prod.infiniteStock = false;
    prod.inventory = Math.max(0, Math.round(prod.lastMonthUnits));
    prod.avgUnitCost = prod.stats.unitCost;
    prod.autoRestock = Math.max(0, Math.round(prod.lastMonthUnits));
    prod.orders = [];
    prod.qc ??= 'standard';
    prod.warrantyMonths ??= 12;
  }
  state.researched.push(...preview.techs);
  const staff = generateCandidates(state, preview.staff);
  for (const cand of staff) {
    const { expiresDay: _expires, ...rest } = cand;
    const e: Employee = { ...rest, morale: 60, hiredDay: state.day };
    state.employees.push(e);
  }
  p.awareness = Math.max(p.awareness, c.awareness * 0.9);
  p.reputation = Math.max(p.reputation, (p.reputation + c.reputation) / 2);
  p.fans += c.fans;
  c.cash = 0;
  c.merged = true;
  c.bankrupt = true;
  delete state.capital.holdings[id];
  delete state.capital.subsidiaries[id];
  const st = state.capital.stocks[id];
  if (st) st.listed = false;
  pushNews(state, { kind: 'company', severity: 'good', key: 'news.capital.merged', params: { name: c.name, products: preview.products, techs: preview.techs.length, staff: staff.length }, player: true });
  return null;
}

/** Players' group: the player and its subsidiaries. */
export const groupIds = (state: GameState): string[] => [state.playerId, ...state.companies.filter((c) => c.parentId === state.playerId && !c.bankrupt).map((c) => c.id)];
