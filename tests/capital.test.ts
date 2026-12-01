import { describe, expect, it } from 'vitest';
import {
  STAKE_CAP, advanceDays, applyCommand, capsOf, deserialize, designContext, designPeripheral, emptyLedger, player, serialize, stakeOf, worldView,
  type GameState, type MonthlyReport, type Product, type Tender,
} from '../src/engine';
import { newGame } from './helpers';

const listedRivals = (s: GameState) => Object.values(s.capital.stocks).filter((st) => st.listed && st.companyId !== s.playerId);
const smallest = (s: GameState) => listedRivals(s).reduce((a, b) => (a.price * a.shares < b.price * b.shares ? a : b));

/** Fake a year of strong results so the player qualifies for an IPO. */
function fakeHistory(s: GameState, revenue: number, profit: number) {
  for (let i = 0; i < 12; i++) {
    const ledger = { ...emptyLedger(), sales: revenue, cogs: revenue - profit };
    const r: MonthlyReport = {
      year: 2020, month: i + 1, ledger, revenue, grossProfit: profit, operatingProfit: profit, netProfit: profit, cash: player(s).cash, inventoryValue: 0, debt: 0,
      companyValue: 0, unitsSold: 0, marketShare: {}, reputation: 50,
    };
    s.reports.push(r);
  }
}

describe('stock market', () => {
  it('lists rivals with finite prices that move daily and keeps an index', () => {
    const s = newGame({ startYear: 2010 });
    expect(listedRivals(s).length).toBeGreaterThan(5);
    advanceDays(s, 95);
    for (const st of listedRivals(s)) {
      expect(st.calibrated).toBe(true);
      expect(Number.isFinite(st.price) && st.price > 0).toBe(true);
      expect(st.price).toBeLessThan(2000);
    }
    expect(s.capital.indexDaily.length).toBeGreaterThan(60);
    expect(new Set(s.capital.indexDaily.slice(-10)).size).toBeGreaterThan(1);
  }, 60_000);

  it('buys up to the stake cap on the market and books realised gains on sale', () => {
    const s = newGame({ startYear: 2010 }, 20_000_000);
    advanceDays(s, 35);
    const st = smallest(s);
    player(s).cash = st.price * st.shares; // plenty
    const cash0 = player(s).cash;
    const n = Math.floor(st.shares * 0.1);
    expect(applyCommand(s, { type: 'stock.buy', companyId: st.companyId, shares: n }).ok).toBe(true);
    expect(player(s).cash).toBeLessThan(cash0);
    expect(stakeOf(s, st.companyId)).toBeCloseTo(0.1, 2);
    const over = applyCommand(s, { type: 'stock.buy', companyId: st.companyId, shares: Math.ceil(st.shares * (STAKE_CAP - 0.05)) });
    expect(over).toEqual({ ok: false, error: 'error.stakeCap' });
    expect(applyCommand(s, { type: 'stock.sell', companyId: st.companyId, shares: n }).ok).toBe(true);
    expect(s.capital.holdings[st.companyId]).toBeUndefined();
    // Buying and selling at once loses the fees and price impact.
    expect(s.ledger.investment).toBeLessThan(0);
  }, 60_000);
});

describe('the player company on the stock market', () => {
  it('refuses an IPO without a track record, then goes public and manages its shares', () => {
    const s = newGame({ startYear: 2010 }, 20_000_000);
    expect(applyCommand(s, { type: 'own.ipo', float: 0.2 })).toEqual({ ok: false, error: 'error.ipoNotReady' });
    fakeHistory(s, 8_000_000 * s.economy.priceIndex, 1_500_000 * s.economy.priceIndex);
    const cash0 = player(s).cash;
    expect(applyCommand(s, { type: 'own.ipo', float: 0.2 }).ok).toBe(true);
    const own = s.capital.own;
    expect(own.listed).toBe(true);
    expect(own.founderShares / own.shares).toBeCloseTo(0.8, 2);
    expect(player(s).cash).toBeGreaterThan(cash0);
    expect(s.capital.stocks[s.playerId]?.listed).toBe(true);
    // Buyback raises the founder's control; issuing new shares lowers it.
    expect(applyCommand(s, { type: 'own.buyback', pct: 0.05 }).ok).toBe(true);
    const afterBuyback = own.founderShares / own.shares;
    expect(afterBuyback).toBeGreaterThan(0.8);
    expect(applyCommand(s, { type: 'own.issue', pct: 0.1 }).ok).toBe(true);
    expect(own.founderShares / own.shares).toBeLessThan(afterBuyback);
    expect(applyCommand(s, { type: 'own.payout', payout: 0.3 }).ok).toBe(true);
    advanceDays(s, 100);
    expect(Number.isFinite(s.capital.stocks[s.playerId]!.price)).toBe(true);
    expect(own.lastSurprise).toBeDefined();
  }, 60_000);
});

describe('acquisitions and holding', () => {
  it('negotiates, takes over, manages and merges a subsidiary', () => {
    const s = newGame({ startYear: 2010 }, 20_000_000);
    advanceDays(s, 35);
    const st = smallest(s);
    const id = st.companyId;
    player(s).cash = st.price * st.shares * 10;
    // Due diligence costs money and reveals the board's price range.
    const cash0 = player(s).cash;
    expect(applyCommand(s, { type: 'deal.diligence', companyId: id }).ok).toBe(true);
    expect(player(s).cash).toBeLessThan(cash0);
    const dd = s.capital.talks[id]!.diligence!;
    expect(dd.high).toBeGreaterThan(dd.low);
    // A lowball offer is rejected and talks pause.
    const low = applyCommand(s, { type: 'deal.offer', companyId: id, target: 1, premium: 0 });
    expect(low.ok).toBe(true);
    expect(['rejected', 'countered']).toContain((low as { id: string }).id);
    if ((low as { id: string }).id === 'rejected') expect(applyCommand(s, { type: 'deal.offer', companyId: id, target: 1, premium: 1 })).toEqual({ ok: false, error: 'error.talksCooldown' });
    // A generous offer for another company goes through.
    const other = listedRivals(s).filter((x) => x.companyId !== id).reduce((a, b) => (a.price * a.shares < b.price * b.shares ? a : b));
    player(s).cash = other.price * other.shares * 10;
    const ok = applyCommand(s, { type: 'deal.offer', companyId: other.companyId, target: 1, premium: 0.9 });
    expect(ok).toEqual({ ok: true, id: 'accepted' });
    const sub = s.companies.find((c) => c.id === other.companyId)!;
    expect(sub.parentId).toBe(s.playerId);
    expect(stakeOf(s, sub.id)).toBeCloseTo(1, 5);
    expect(s.capital.stocks[sub.id]!.listed).toBe(false);
    // Brand strategy and price policy of the subsidiary.
    expect(applyCommand(s, { type: 'sub.set', companyId: sub.id, patch: { strategy: 'premium', priceBias: 0.1, payout: 0.8 } }).ok).toBe(true);
    expect(sub.ai!.strategy).toBe('premium');
    expect(applyCommand(s, { type: 'sub.inject', companyId: sub.id, amount: 1_000_000 }).ok).toBe(true);
    advanceDays(s, 60);
    // Merge: products, technology and brand move to the player.
    const products = s.products.filter((p) => p.companyId === sub.id && p.status === 'onSale').length;
    const techs = s.researched.length;
    expect(applyCommand(s, { type: 'sub.merge', companyId: sub.id }).ok).toBe(true);
    expect(sub.merged).toBe(true);
    expect(s.products.filter((p) => p.companyId === s.playerId && p.status === 'onSale').length).toBeGreaterThanOrEqual(products);
    expect(s.researched.length).toBeGreaterThanOrEqual(techs);
    advanceDays(s, 40);
    expect(Number.isFinite(player(s).cash)).toBe(true);
  }, 90_000);
});

describe('tenders and contracts', () => {
  it('posts tenders every month', () => {
    const s = newGame({ startYear: 2010 });
    advanceDays(s, 100);
    expect(s.deals.tenders.length).toBeGreaterThan(2);
    for (const t of s.deals.tenders) {
      expect(t.maxPrice).toBeGreaterThan(0);
      expect(t.units).toBeGreaterThan(0);
    }
  }, 60_000);

  it('a winning bid becomes a contract delivered from stock; late contracts pay penalties', () => {
    const s = newGame({ startYear: 2015 }, 20_000_000);
    const spec = designPeripheral('keyboard', capsOf(s, s.playerId), 'mainstream', designContext(s, s.playerId))!;
    const r = applyCommand(s, { type: 'product.create', spec, name: 'Keys', series: '' });
    const kb = s.products.find((p) => p.id === (r as { id: string }).id) as Product;
    kb.status = 'onSale';
    kb.launchedDay = s.day;
    kb.price = kb.stats.unitCost * 1.5;
    const tender = (units: number, closeIn: number): Tender => ({
      id: `t${units}`, kind: 'bulk', category: 'keyboard', segmentId: 'keyboard-office', country: 'DE', units, maxPrice: kb.price * 3, minPerf: 0, minQuality: 0,
      deliveryDays: 30, penalty: 0.1, postedDay: s.day, closeDay: s.day + closeIn, status: 'open',
    });
    const a = tender(500, 1);
    const b = tender(2000, 1);
    s.deals.tenders.push(a, b);
    expect(applyCommand(s, { type: 'tender.bid', tenderId: a.id, productId: kb.id, price: kb.stats.unitCost * 1.01 }).ok).toBe(true);
    expect(applyCommand(s, { type: 'tender.bid', tenderId: b.id, productId: kb.id, price: kb.stats.unitCost * 1.01 }).ok).toBe(true);
    expect(applyCommand(s, { type: 'tender.bid', tenderId: a.id, productId: kb.id, price: a.maxPrice * 2 })).toEqual({ ok: false, error: 'error.tenderPrice' });
    kb.inventory = 600;
    kb.avgUnitCost = kb.stats.unitCost;
    advanceDays(s, 2);
    expect(a.status).toBe('won');
    expect(b.status).toBe('won');
    const ca = s.deals.contracts.find((c) => c.tenderId === a.id)!;
    const cb = s.deals.contracts.find((c) => c.tenderId === b.id)!;
    // Contract a was delivered first; b got what was left.
    expect(ca.status).toBe('done');
    expect(cb.delivered).toBe(100);
    advanceDays(s, 70);
    expect(cb.penaltiesPaid).toBeGreaterThan(0);
    expect(applyCommand(s, { type: 'contract.cancel', contractId: cb.id }).ok).toBe(true);
    expect(cb.status).toBe('cancelled');
  }, 60_000);
});

describe('world view and saves', () => {
  it('spreads sales over countries and upgrades version 5 saves', () => {
    const s = newGame({ startYear: 2010 });
    advanceDays(s, 65);
    const w = worldView(s);
    expect(w.length).toBe(15);
    expect(w.reduce((a, c) => a + c.units, 0)).toBeGreaterThan(0);
    expect(w.find((c) => c.id === 'US')!.units).toBeGreaterThan(w.find((c) => c.id === 'SE')!.units);

    const raw = JSON.parse(serialize(s)) as Record<string, unknown> & { ledger: Record<string, number>; reports: Array<{ ledger: Record<string, number> }> };
    raw.version = 5;
    delete raw.capital;
    delete raw.deals;
    delete raw.ledger.investment;
    for (const r of raw.reports) delete r.ledger.investment;
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.version).toBe(6);
    expect(loaded.capital.own.listed).toBe(false);
    expect(loaded.deals.tenders).toEqual([]);
    expect(loaded.ledger.investment).toBe(0);
    advanceDays(loaded, 40);
    expect(Object.keys(loaded.capital.stocks).length).toBeGreaterThan(5);
  }, 60_000);
});
