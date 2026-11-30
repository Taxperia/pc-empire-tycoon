import { describe, expect, it } from 'vitest';
import {
  BENCHMARKS, COMPETITORS, PERIPHERAL_CATEGORIES, PERIPHERAL_FIELDS, advanceDays, capabilitiesOf, computePeripheral, defaultPeripheralSpec, deserialize,
  designPeripheral, normalizePeripheral, peripheralFields, serialize, techsUpToYear, validatePeripheral,
  type DesignContext, type GameState, type MonitorSpec, type MouseSpec, type KeyboardSpec,
} from '../src/engine';
import { en } from '../src/renderer/i18n/en';
import { tr } from '../src/renderer/i18n/tr';
import { newGame } from './helpers';

const ctx = (year: number): DesignContext => ({ year, priceIndex: 1, materialCost: 1, costMult: 1, powerMult: 1, quality: 60 });
const allFinite = (o: unknown): boolean => {
  if (typeof o === 'number') return Number.isFinite(o);
  if (Array.isArray(o)) return o.every(allFinite);
  if (o && typeof o === 'object') return Object.values(o).every(allFinite);
  return true;
};

describe('peripheral designers', () => {
  for (const year of [1985, 1995, 2005, 2015, 2025]) {
    it(`designs valid peripherals for every tier in ${year}`, () => {
      const caps = capabilitiesOf(techsUpToYear(year));
      for (const cat of PERIPHERAL_CATEGORIES) {
        for (const tier of ['budget', 'mainstream', 'enthusiast', 'pro'] as const) {
          const spec = designPeripheral(cat, caps, tier, ctx(year));
          if (!caps.categories.has(cat)) {
            expect(spec).toBeNull();
            continue;
          }
          expect(spec, `${cat} ${tier} ${year}`).toBeTruthy();
          expect(validatePeripheral(spec!, caps, year).filter((i) => i.level === 'error'), `${cat} ${tier} ${year}`).toEqual([]);
          const r = computePeripheral(spec!, ctx(year));
          expect(allFinite(r.stats), `${cat} finite`).toBe(true);
          expect(r.stats.unitCost).toBeGreaterThan(0);
          const benches = BENCHMARKS.filter((b) => b.category === cat).map((b) => b.id);
          for (const b of benches) expect(r.stats.bench[b], `${cat} ${b}`).toBeGreaterThan(0);
        }
      }
    });
  }

  it('higher tiers cost more and perform better', () => {
    const caps = capabilitiesOf(techsUpToYear(2022));
    for (const cat of PERIPHERAL_CATEGORIES) {
      const lo = computePeripheral(designPeripheral(cat, caps, 'budget', ctx(2022))!, ctx(2022)).stats;
      const hi = computePeripheral(designPeripheral(cat, caps, 'enthusiast', ctx(2022))!, ctx(2022)).stats;
      const sum = (b: Record<string, number>) => Object.values(b).reduce((a, x) => a + x, 0);
      expect(hi.unitCost, cat).toBeGreaterThan(lo.unitCost);
      expect(sum(hi.bench as Record<string, number>), cat).toBeGreaterThan(sum(lo.bench as Record<string, number>));
    }
  });

  it('normalising snaps locked options back to what the era allows', () => {
    const caps = capabilitiesOf(techsUpToYear(1990));
    const m = normalizePeripheral({ ...(defaultPeripheralSpec('monitor') as MonitorSpec), panel: 'oled', resolution: 'uhd', refreshHz: 240 }, caps, 1990) as MonitorSpec;
    expect(m.panel).toBe('crt');
    expect(m.resolution).not.toBe('uhd');
    expect(m.refreshHz).toBeLessThanOrEqual(75);
  });
});

describe('peripheral trade-offs', () => {
  const caps = capabilitiesOf(techsUpToYear(2024));
  it('a lighter mouse aims better', () => {
    const base = designPeripheral('mouse', caps, 'mainstream', ctx(2024)) as MouseSpec;
    const heavy = computePeripheral({ ...base, weightG: 120 }, ctx(2024)).stats.bench.mouseAim as number;
    const light = computePeripheral({ ...base, weightG: 60 }, ctx(2024)).stats.bench.mouseAim as number;
    expect(light).toBeGreaterThan(heavy);
  });

  it('OLED looks better and costs more than IPS', () => {
    const base = designPeripheral('monitor', caps, 'enthusiast', ctx(2024)) as MonitorSpec;
    const ips = computePeripheral({ ...base, panel: 'ips' }, ctx(2024)).stats;
    const oled = computePeripheral({ ...base, panel: 'oled' }, ctx(2024)).stats;
    expect(oled.bench.monImage as number).toBeGreaterThan(ips.bench.monImage as number);
    expect(oled.unitCost).toBeGreaterThan(ips.unitCost);
    expect(validatePeripheral({ ...base, panel: 'oled' }, caps, 2024).some((i) => i.key === 'issue.oledBurnIn')).toBe(true);
  });

  it('magnetic switches are faster than membrane', () => {
    const base = designPeripheral('keyboard', caps, 'enthusiast', ctx(2024)) as KeyboardSpec;
    const mem = computePeripheral({ ...base, switchType: 'membrane', rapidTrigger: false }, ctx(2024)).stats.bench.kbSpeed as number;
    const hall = computePeripheral({ ...base, switchType: 'hall', rapidTrigger: true }, ctx(2024)).stats.bench.kbSpeed as number;
    expect(hall).toBeGreaterThan(mem);
  });

  it('a CRT cannot be curved or HDR', () => {
    const c90 = capabilitiesOf(techsUpToYear(2024));
    const crt: MonitorSpec = { ...(defaultPeripheralSpec('monitor') as MonitorSpec), curved: true };
    expect(validatePeripheral(crt, c90, 2005).some((i) => i.key === 'issue.crtFeatures')).toBe(true);
  });
});

describe('peripheral market', () => {
  it('peripheral specialists release products and stay solvent', { timeout: 60_000 }, () => {
    const s: GameState = newGame({ startYear: 2010 });
    advanceDays(s, 360 * 3);
    const ids = COMPETITORS.filter((c) => c.focus.some((f) => (PERIPHERAL_CATEGORIES as readonly string[]).includes(f))).map((c) => c.id);
    for (const id of ids) {
      const c = s.companies.find((x) => x.id === id);
      if (!c) continue;
      expect(c.bankrupt, id).toBe(false);
    }
    for (const cat of PERIPHERAL_CATEGORIES) {
      const sold = s.products.filter((p) => p.category === cat && p.unitsSold > 0);
      expect(sold.length, cat).toBeGreaterThan(0);
    }
  });

  it('upgrades version 3 saves with peripheral technologies and specialists', () => {
    const s = newGame({ startYear: 2010 });
    const raw = JSON.parse(serialize(s)) as GameState & { version: number };
    raw.version = 3;
    raw.researched = raw.researched.filter((t) => t !== 'monitor-design' && t !== 'lcd-panel');
    raw.companies = raw.companies.filter((c) => c.id !== 'vireo' && c.id !== 'kinetiq');
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.version).toBe(4);
    expect(loaded.researched).toContain('monitor-design');
    expect(loaded.researched).toContain('lcd-panel');
    expect(loaded.companies.some((c) => c.id === 'vireo')).toBe(true);
    expect(loaded.companies.some((c) => c.id === 'kinetiq')).toBe(true);
  });
});

describe('peripheral translations', () => {
  it('every peripheral field and option has a label in both languages', () => {
    for (const dict of [tr, en] as Array<Record<string, string>>) {
      const missing = new Set<string>();
      for (const cat of PERIPHERAL_CATEGORIES) {
        for (const k of [`cat.${cat}`, `cat.${cat}.desc`, `per.${cat}.help`]) if (!dict[k]) missing.add(k);
        const spec = defaultPeripheralSpec(cat);
        for (const f of peripheralFields(cat)) {
          if (!dict[`per.${cat}.${f.key}`]) missing.add(`per.${cat}.${f.key}`);
          if (f.format !== 'key') continue;
          for (const year of [1980, 1995, 2005, 2015, 2030]) {
            for (const o of f.options(spec, year)) if (!dict[`opt.${f.key}.${String(o.value)}`]) missing.add(`opt.${f.key}.${String(o.value)}`);
          }
        }
      }
      expect([...missing]).toEqual([]);
    }
    expect(Object.keys(PERIPHERAL_FIELDS).sort()).toEqual([...PERIPHERAL_CATEGORIES].sort());
  });
});
