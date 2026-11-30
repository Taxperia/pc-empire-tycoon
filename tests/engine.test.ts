import { describe, expect, it } from 'vitest';
import {
  advanceDay, advanceDays, applyCommand, capsOf, computeCpu, computeGpu, designContext, designCpu, designGpu, deserialize,
  netProfitOf, player, researchBlock, serialize, techsUpToYear, capabilitiesOf, validatePc, annuityPayment, analyzeMarket,
  TECHS, techById, type CpuSpec, type GameState, type PcSpec,
} from '../src/engine';
import { createRng, next } from '../src/engine/core/rng';
import { newGame } from './helpers';

const allFinite = (o: unknown): boolean => {
  if (typeof o === 'number') return Number.isFinite(o);
  if (Array.isArray(o)) return o.every(allFinite);
  if (o && typeof o === 'object') return Object.values(o).every(allFinite);
  return true;
};

describe('rng', () => {
  it('is deterministic and serialisable', () => {
    const a = createRng(99);
    const b = createRng(99);
    for (let i = 0; i < 100; i++) expect(next(a)).toBe(next(b));
    const c = { ...a };
    expect(next(c)).toBe(next(a));
  });
});

describe('technology tree', () => {
  it('has unique ids and valid prerequisites without cycles', () => {
    const ids = new Set(TECHS.map((t) => t.id));
    expect(ids.size).toBe(TECHS.length);
    for (const t of TECHS) for (const p of t.prereqs) expect(ids.has(p), `${t.id} -> ${p}`).toBe(true);
    // every tech becomes researchable by walking prerequisites in year order
    const done = new Set<string>();
    let progress = true;
    while (progress) {
      progress = false;
      for (const t of TECHS) if (!done.has(t.id) && t.prereqs.every((p) => done.has(p))) { done.add(t.id); progress = true; }
    }
    expect(done.size).toBe(TECHS.length);
  });

  it('gates research by prerequisites and history', () => {
    const researched = new Set(techsUpToYear(2000));
    expect(researchBlock('node-90', researched, 2000, true)).toBe('prereq');
    expect(researchBlock('node-130', researched, 2001, true)).toBe(null);
    expect(researchBlock('node-130', researched, 1995, true)).toBe('year');
    expect(researchBlock('node-130', researched, 1995, false)).toBe(null);
    expect(researchBlock('node-180', researched, 2000, true)).toBe('researched');
  });
});

describe('CPU model', () => {
  const caps = capabilitiesOf(techsUpToYear(2020));
  const ctx = { year: 2020, priceIndex: 1.5, materialCost: 1, costMult: 1, powerMult: 1, quality: 70 };
  const base = designCpu(caps, 'mainstream', 'premium', ctx) as CpuSpec;

  it('produces finite stats', () => {
    const r = computeCpu(base, ctx);
    expect(allFinite(r.stats)).toBe(true);
    expect(r.stats.unitCost).toBeGreaterThan(0);
  });

  it('more cores cost more and use more power, but raise MT performance', () => {
    const a = computeCpu({ ...base, cores: 4, tdpW: 500 }, ctx).stats;
    const b = computeCpu({ ...base, cores: 8, tdpW: 500 }, ctx).stats;
    expect(b.unitCost).toBeGreaterThan(a.unitCost);
    expect(b.powerW).toBeGreaterThan(a.powerW);
    expect(b.bench.forgeMT as number).toBeGreaterThan(a.bench.forgeMT as number);
  });

  it('a tight power limit throttles multi-core performance (no free lunch from maxing sliders)', () => {
    const open = computeCpu({ ...base, cores: 16, tdpW: 1000 }, ctx);
    const limited = computeCpu({ ...base, cores: 16, tdpW: 65 }, ctx);
    expect(limited.allCoreGHz).toBeLessThan(open.allCoreGHz);
    expect(limited.stats.bench.forgeMT as number).toBeLessThan(open.stats.bench.forgeMT as number);
  });

  it('newer micro-architecture beats older at the same clock', () => {
    const old = computeCpu({ ...base, uarchGen: base.uarchGen - 2 }, ctx).stats.bench.forgeST as number;
    expect(computeCpu(base, ctx).stats.bench.forgeST as number).toBeGreaterThan(old);
  });
});

describe('GPU model', () => {
  const caps = capabilitiesOf(techsUpToYear(2020));
  const ctx = { year: 2020, priceIndex: 1.5, materialCost: 1, costMult: 1, powerMult: 1, quality: 70 };
  it('VRAM shortage hurts high resolution, cooler limits throttle', () => {
    const spec = designGpu(caps, 'enthusiast', 'premium', ctx)!;
    const full = computeGpu(spec, ctx).stats;
    const starved = computeGpu({ ...spec, vramGB: 2 }, ctx).stats;
    expect(starved.bench.vista4k as number).toBeLessThan(full.bench.vista4k as number);
    const weak = computeGpu({ ...spec, cooler: 'passive', fans: 0 }, ctx);
    expect(weak.stats.bench.vista1080 as number).toBeLessThan(full.bench.vista1080 as number);
    expect(allFinite(full)).toBe(true);
  });
});

describe('PC compatibility', () => {
  it('rejects RAM generation mismatch and undersized PSU', () => {
    const s = newGame();
    const cpu = s.products.find((p) => p.category === 'cpu' && p.status === 'onSale')!;
    const caps = capsOf(s, s.playerId);
    const spec: PcSpec = {
      kind: 'desktop', formFactor: 'mid',
      cpu: { productId: cpu.id, companyId: cpu.companyId, name: cpu.name, unitCost: 100, memType: 'DDR3', igpu: true, powerW: 95, bench: cpu.stats.bench },
      gpu: null, ramGB: 16, ramType: 'DDR4', storageType: 'hdd', storageGB: 1000, psuW: 100, psuTier: 'basic', cooler: 'stock', os: true,
    };
    const keys = validatePc(spec, caps, 2020).map((i) => i.key);
    expect(keys).toContain('issue.pcRamMismatch');
    expect(keys).toContain('issue.pcPsuTooSmall');
  });
});

describe('finance', () => {
  it('annuity repays the principal', () => {
    let bal = 100_000;
    const pay = annuityPayment(bal, 0.12, 24);
    for (let i = 0; i < 24; i++) bal = bal * 1.01 - pay;
    expect(Math.abs(bal)).toBeLessThan(0.01);
  });

  it('cash reconciles with the books (no money is created or lost)', () => {
    const s = newGame({}, 5_000_000);
    const start = player(s).cash;
    expect(applyCommand(s, { type: 'bank.borrow', bankId: 'northgate', amount: 200_000, months: 24 }).ok).toBe(true);
    const spec = designCpu(capsOf(s, s.playerId), 'budget', 'budget', designContext(s, s.playerId))!;
    const id = (applyCommand(s, { type: 'product.create', spec, name: 'Ledger', series: '' }) as { id: string }).id;
    let production = 0;
    for (let d = 0; d < 360; d++) {
      const p = s.products.find((x) => x.id === id)!;
      if (p.status === 'ready') {
        const before = player(s).cash;
        applyCommand(s, { type: 'product.order', productId: id, units: 2000 });
        production += before - player(s).cash;
        applyCommand(s, { type: 'product.launch', productId: id });
      }
      advanceDay(s);
    }
    const flows = [...s.reports.map((r) => r.ledger), s.ledger].reduce((a, l) => a + netProfitOf(l) + l.cogs, 0);
    const repaid = 200_000 - s.loans.reduce((a, l) => a + l.balance, 0);
    expect(player(s).cash - start).toBeCloseTo(flows - production + 200_000 - repaid, 2);
  });
});

describe('simulation', () => {
  it('runs 15 years from 2000 without NaN, negative stock or crashes', { timeout: 30_000 }, () => {
    const s = newGame({ startYear: 2000, seed: 77 });
    for (let d = 0; d < 360 * 15; d++) {
      advanceDay(s);
      if (s.gameOver) break;
    }
    expect(allFinite(s.companies.map((c) => [c.cash, c.reputation, c.awareness]))).toBe(true);
    expect(s.products.every((p) => p.inventory >= 0 && Number.isFinite(p.price))).toBe(true);
    expect(allFinite(s.economy)).toBe(true);
    // rivals keep releasing products with technology that advances over time
    const recent = s.products.filter((p) => p.category === 'cpu' && (p.launchedDay ?? 0) > 360 * 12);
    expect(recent.length).toBeGreaterThan(0);
  });

  it('is deterministic for a seed', () => {
    const a = newGame({ seed: 5 });
    const b = newGame({ seed: 5 });
    advanceDays(a, 400);
    advanceDays(b, 400);
    expect(serialize(a)).toBe(serialize(b));
  });

  it('market shares are probabilities', () => {
    const s = newGame();
    advanceDays(s, 60);
    for (const v of analyzeMarket(s)) {
      const total = v.products.reduce((a, r) => a + r.share, 0);
      expect(total).toBeLessThanOrEqual(1 + 1e-9);
      expect(v.products.every((r) => r.share >= 0)).toBe(true);
    }
  });
});

describe('end-to-end player loop (spec §77)', () => {
  it('found company → hire → research → design CPU → develop → produce → sell → save → load', () => {
    const s: GameState = newGame({}, 5_000_000);
    // hire a researcher and an engineer
    for (const dept of ['research', 'engineering'] as const) {
      const c = s.candidates.find((x) => x.department === dept) ?? s.candidates[0]!;
      expect(applyCommand(s, { type: 'hr.hire', candidateId: c.id }).ok).toBe(true);
    }
    // research something available
    const caps0 = capsOf(s, s.playerId);
    const available = TECHS.find((t) => researchBlock(t.id, new Set(s.researched), 2020, true) === null)!;
    expect(applyCommand(s, { type: 'research.start', techId: available.id }).ok).toBe(true);
    expect(techById(available.id)).toBeDefined();

    // design a CPU with the player's own capabilities
    const spec = designCpu(caps0, 'mainstream', 'premium', designContext(s, s.playerId))!;
    const created = applyCommand(s, { type: 'product.create', spec, name: 'Nova 500', series: 'Nova' });
    expect(created.ok).toBe(true);
    const id = (created as { id: string }).id;
    const product = () => s.products.find((p) => p.id === id)!;
    let guard = 0;
    while (product().status === 'development' && guard++ < 2000) advanceDay(s);
    expect(product().status).toBe('ready');

    expect(applyCommand(s, { type: 'product.order', productId: id, units: 5000 }).ok).toBe(true);
    advanceDays(s, 45);
    expect(product().inventory).toBeGreaterThan(0);
    expect(applyCommand(s, { type: 'product.price', productId: id, price: product().stats.unitCost * 2 }).ok).toBe(true);
    expect(applyCommand(s, { type: 'product.launch', productId: id }).ok).toBe(true);
    expect(applyCommand(s, { type: 'product.marketing', productId: id, perMonth: 50_000 }).ok).toBe(true);
    const cashBefore = player(s).cash;
    advanceDays(s, 60);
    expect(product().unitsSold).toBeGreaterThan(0);
    expect(product().revenue).toBeGreaterThan(0);
    expect(s.reports.some((r) => r.revenue > 0)).toBe(true);
    void cashBefore;

    const text = serialize(s);
    const loaded = deserialize(text);
    expect(serialize(loaded)).toBe(text);
    advanceDays(loaded, 30);
    advanceDays(s, 30);
    expect(serialize(loaded)).toBe(serialize(s));
  });

  it('rejects corrupt or future saves', () => {
    expect(() => deserialize('{"version": 999}')).toThrow();
    expect(() => deserialize('{"version": 1}')).toThrow();
  });
});
