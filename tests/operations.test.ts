import { describe, expect, it } from 'vitest';
import {
  COMPETITORS, advanceDays, applyCommand, bomFactor, capsOf, deserialize, designContext, designCpu, designPart, designPeripheral, orderQuote, player, productUtility,
  SEGMENTS, serialize, type GameState, type Product,
} from '../src/engine';
import { newGame } from './helpers';

function ownProduct(s: GameState, spec: Parameters<typeof applyCommand>[1] extends never ? never : unknown, name = 'Test'): Product {
  const r = applyCommand(s, { type: 'product.create', spec: spec as never, name, series: '' });
  expect(r.ok).toBe(true);
  const p = s.products.find((x) => x.id === (r as { id: string }).id)!;
  p.status = 'ready';
  p.price = p.stats.unitCost * 1.6;
  return p;
}

const keyboard = (s: GameState) => ownProduct(s, designPeripheral('keyboard', capsOf(s, s.playerId), 'mainstream', designContext(s, s.playerId))!, 'Keys');

describe('own factories', () => {
  it('a factory makes cheaper units than the contract manufacturer, limited by its capacity', () => {
    const s = newGame({ startYear: 2010 }, 50_000_000);
    const kb = keyboard(s);
    const built = applyCommand(s, { type: 'factory.build', factoryType: 'peripherals', country: 'TR', lines: 1 });
    expect(built.ok).toBe(true);
    const fid = (built as { id: string }).id;
    const contract = orderQuote(s, kb, 100_000);
    const own = orderQuote(s, kb, 100_000, fid);
    expect(own.unitCost).toBeLessThan(contract.unitCost);
    expect(own.days).toBeGreaterThan(80); // still under construction

    advanceDays(s, 95);
    expect(applyCommand(s, { type: 'product.order', productId: kb.id, units: 100_000, factoryId: fid }).ok).toBe(true);
    advanceDays(s, 10);
    // 400 work/day ÷ 0.12 work per keyboard ≈ 3.3k/day: 100k cannot be done in 10 days.
    expect(kb.inventory).toBeLessThan(100_000);
    advanceDays(s, 40);
    expect(kb.inventory).toBe(100_000);
    expect(kb.avgUnitCost).toBeCloseTo(own.unitCost, 0);
    expect(s.reports.at(-1)!.ledger.manufacturing).toBeGreaterThan(0);
    expect(s.reports.at(-1)!.ledger.depreciation).toBeGreaterThan(0);
    expect(s.operations.factories[0]!.last!.utilization).toBeGreaterThan(0);
  });

  it('rejects products the factory cannot make and sells for 60% of book value', () => {
    const s = newGame({ startYear: 2010 }, 50_000_000);
    const kb = keyboard(s);
    const fid = (applyCommand(s, { type: 'factory.build', factoryType: 'assembly', country: 'TR', lines: 1 }) as { id: string }).id;
    expect(applyCommand(s, { type: 'product.order', productId: kb.id, units: 1000, factoryId: fid })).toEqual({ ok: false, error: 'error.factoryMismatch' });
    const f = s.operations.factories[0]!;
    const cash = player(s).cash;
    expect(applyCommand(s, { type: 'factory.sell', factoryId: fid }).ok).toBe(true);
    expect(player(s).cash - cash).toBeCloseTo(f.bookValue * 0.6, 0);
  });

  it('neglected factories break down', () => {
    const s = newGame({ startYear: 2010 }, 50_000_000);
    applyCommand(s, { type: 'factory.build', factoryType: 'peripherals', country: 'TR', lines: 1 });
    const f = s.operations.factories[0]!;
    f.readyDay = s.day;
    f.condition = 0;
    advanceDays(s, 120);
    expect(s.news.some((n) => n.key === 'news.factory.breakdown')).toBe(true);
  });

  it('automation and extra shifts raise capacity', () => {
    const s = newGame({ startYear: 2020 }, 100_000_000);
    const fid = (applyCommand(s, { type: 'factory.build', factoryType: 'peripherals', country: 'TR', lines: 1 }) as { id: string }).id;
    const kb = keyboard(s);
    const before = orderQuote(s, kb, 200_000, fid).days;
    expect(applyCommand(s, { type: 'factory.automate', factoryId: fid }).ok).toBe(true);
    expect(applyCommand(s, { type: 'factory.shifts', factoryId: fid, shifts: 2 }).ok).toBe(true);
    expect(orderQuote(s, kb, 200_000, fid).days).toBeLessThan(before);
  });
});

describe('semiconductor fab', () => {
  it('own fab chips are cheaper at volume and idle capacity is sold to other companies', () => {
    const s = newGame({ startYear: 2000 }, 2_000_000_000);
    const caps = capsOf(s, s.playerId);
    const cpuSpec = designCpu(caps, 'mainstream', 'premium', designContext(s, s.playerId))!;
    const cpu = ownProduct(s, cpuSpec, 'Chip');
    const built = applyCommand(s, { type: 'factory.build', factoryType: 'fab', country: 'TR', lines: 1, nodeNm: cpuSpec.nodeNm });
    expect(built.ok).toBe(true);
    const fid = (built as { id: string }).id;
    expect(orderQuote(s, cpu, 500_000, fid).unitCost).toBeLessThan(orderQuote(s, cpu, 500_000).unitCost);
    const f = s.operations.factories[0]!;
    f.readyDay = s.day; // skip construction
    advanceDays(s, 61);
    expect(f.last!.foundry).toBeGreaterThan(0);
    expect(s.reports.at(-1)!.revenue).toBeGreaterThan(0);
  });
});

describe('supply chain', () => {
  it('commodity prices move order costs', () => {
    const s = newGame({ startYear: 2015 }, 10_000_000);
    const ram = ownProduct(s, designPart('ram', capsOf(s, s.playerId), 'mainstream', designContext(s, s.playerId))!);
    const before = orderQuote(s, ram, 10_000).unitCost;
    s.operations.materials.dram = 2;
    expect(bomFactor(s, 'ram')).toBeCloseTo(1.7, 5);
    expect(orderQuote(s, ram, 10_000).unitCost).toBeGreaterThan(before * 1.5);
  });

  it('premium suppliers cost more and ship fewer defects; air freight is fast and expensive', () => {
    const s = newGame({ startYear: 2015 }, 10_000_000);
    const kb = keyboard(s);
    const std = orderQuote(s, kb, 10_000);
    applyCommand(s, { type: 'ops.supplier', tier: 'premium' });
    const prem = orderQuote(s, kb, 10_000);
    expect(prem.unitCost).toBeGreaterThan(std.unitCost);
    expect(prem.defectRate).toBeLessThan(std.defectRate);
    applyCommand(s, { type: 'ops.shipping', mode: 'air' });
    const air = orderQuote(s, kb, 10_000);
    expect(air.days).toBeLessThan(prem.days);
    expect(air.breakdown.shipping).toBeGreaterThan(prem.breakdown.shipping);
  });

  it('historical shocks hit the right commodity', () => {
    const s = newGame({ startYear: 2020 }, 10_000_000);
    advanceDays(s, 360 + 10 * 30 + 1); // into Nov 2021, after the Oct 2020 chip shortage and Mar 2021 freight crisis
    expect(s.news.some((n) => n.key === 'news.supply.shock' && n.params.material === 'material.silicon')).toBe(true);
    expect(s.news.some((n) => n.key === 'news.supply.shock' && n.params.material === 'material.freight')).toBe(true);
  });
});

describe('quality and after-sales', () => {
  it('stricter QC costs more and ships fewer defects', () => {
    const s = newGame({ startYear: 2015 }, 10_000_000);
    const kb = keyboard(s);
    applyCommand(s, { type: 'product.qc', productId: kb.id, level: 'minimal' });
    const lo = orderQuote(s, kb, 10_000);
    expect(applyCommand(s, { type: 'product.qc', productId: kb.id, level: 'sixSigma' }).ok).toBe(true);
    const hi = orderQuote(s, kb, 10_000);
    expect(hi.unitCost).toBeGreaterThan(lo.unitCost);
    expect(hi.defectRate).toBeLessThan(lo.defectRate / 5);
  });

  it('sold units create warranty claims and costs; a longer warranty is more attractive', () => {
    const s = newGame({ startYear: 2015 }, 50_000_000);
    const kb = keyboard(s);
    Object.assign(kb, { status: 'onSale', launchedDay: s.day, inventory: 500_000, avgUnitCost: kb.stats.unitCost, price: kb.stats.unitCost * 1.3, defectRate: 0.05 });
    advanceDays(s, 95);
    expect(kb.unitsSold).toBeGreaterThan(0);
    expect(kb.warrantyCost ?? 0).toBeGreaterThan(0);
    expect(s.reports.some((r) => r.ledger.warranty > 0)).toBe(true);
    const seg = SEGMENTS.find((x) => x.id === 'keyboard-office')!;
    const me = player(s);
    const u12 = productUtility(s, { ...kb, warrantyMonths: 12 }, me, seg, 300, 1);
    const u36 = productUtility(s, { ...kb, warrantyMonths: 36 }, me, seg, 300, 1);
    expect(u36).toBeGreaterThan(u12);
  });

  it('a recall clears hidden defects, costs money and resolves the issue', () => {
    const s = newGame({ startYear: 2015 }, 50_000_000);
    const kb = keyboard(s);
    Object.assign(kb, { status: 'onSale', launchedDay: s.day, inventory: 10_000, avgUnitCost: kb.stats.unitCost, warrantyBase: 200_000, pendingDefects: 8_000, issue: { day: s.day, kind: 'hardware', resolved: false } });
    const cash = player(s).cash;
    expect(applyCommand(s, { type: 'product.recall', productId: kb.id }).ok).toBe(true);
    expect(kb.pendingDefects).toBe(0);
    expect(kb.issue!.resolved).toBe(true);
    expect(player(s).cash).toBeLessThan(cash);
    expect(applyCommand(s, { type: 'product.firmware', productId: kb.id })).toEqual({ ok: false, error: 'error.noIssue' });
  });

  it('a firmware fix ships after a month', () => {
    const s = newGame({ startYear: 2015 }, 50_000_000);
    const kb = keyboard(s);
    Object.assign(kb, { status: 'onSale', launchedDay: s.day, warrantyBase: 100_000, pendingDefects: 5_000, issue: { day: s.day, kind: 'firmware', resolved: false } });
    expect(applyCommand(s, { type: 'product.firmware', productId: kb.id }).ok).toBe(true);
    advanceDays(s, 65);
    expect(kb.issue!.resolved).toBe(true);
  });
});

describe('economy with operations', () => {
  it('rivals stay solvent over a decade with warranty costs and commodity swings', { timeout: 120_000 }, () => {
    const s = newGame({ startYear: 2005 });
    advanceDays(s, 360 * 8);
    const bankrupt = s.companies.filter((c) => !c.isPlayer && c.bankrupt).map((c) => c.id);
    expect(bankrupt.length).toBeLessThanOrEqual(1);
    expect(s.products.some((p) => (p.warrantyCost ?? 0) > 0 && p.companyId !== s.playerId)).toBe(true);
  });

  it('upgrades version 4 saves with operations', () => {
    const s = newGame({ startYear: 2010 });
    const raw = JSON.parse(serialize(s)) as GameState & { version: number; operations?: unknown };
    raw.version = 4;
    delete (raw as { operations?: unknown }).operations;
    raw.researched = raw.researched.filter((t) => t !== 'own-factory');
    for (const k of ['manufacturing', 'warranty', 'logistics', 'depreciation'] as const) delete (raw.ledger as Partial<typeof raw.ledger>)[k];
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.version).toBe(6);
    expect(loaded.operations.factories).toEqual([]);
    expect(loaded.ledger.warranty).toBe(0);
    expect(loaded.researched).toContain('own-factory');
    advanceDays(loaded, 40);
    expect(COMPETITORS.length).toBeGreaterThan(0);
  });
});

describe('operations translations', () => {
  it('every factory type, commodity, QC level and option has a label in both languages', async () => {
    const { tr } = await import('../src/renderer/i18n/tr');
    const { en } = await import('../src/renderer/i18n/en');
    const { FACTORY_TYPES, MATERIALS, QC_LEVELS, MAINTENANCE_LEVELS, SUPPLIER_TIERS, SHIPPING_MODES, LEDGER_KEYS } = await import('../src/engine');
    const keys = [
      ...FACTORY_TYPES.flatMap((f) => [`factory.type.${f}`, `factory.type.${f}.desc`]),
      ...[...MATERIALS, 'freight'].map((m) => `material.${m}`),
      ...QC_LEVELS.map((q) => `qc.${q}`),
      ...MAINTENANCE_LEVELS.map((m) => `ops.maint.${m}`),
      ...SUPPLIER_TIERS.map((s) => `ops.supplier.${s}`),
      ...SHIPPING_MODES.map((s) => `ops.ship.${s}`),
      ...['firmware', 'hardware'].flatMap((k) => [`issue.kind.${k}`, `issue.text.${k}`, `news.issue.${k}`]),
      ...LEDGER_KEYS.filter((k) => k !== 'sales' && k !== 'cogs').map((k) => `fin.${k}`),
    ];
    for (const dict of [tr, en] as Array<Record<string, string>>) expect(keys.filter((k) => !dict[k])).toEqual([]);
  });
});
