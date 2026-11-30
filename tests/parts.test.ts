import { describe, expect, it } from 'vitest';
import {
  LAPTOP_FIELDS, SERVER_FIELDS, defaultLaptopSpec, defaultServerSpec,
  advanceDays, applyCommand, componentRef, designContext, player,
  capabilitiesOf, capsOf, computePart, deserialize, designPart, PART_CATEGORIES, PART_FIELDS, serialize, techsUpToYear, validatePart,
  validatePc, type ComponentRef, type GameState, type PcSpec,
} from '../src/engine';
import { BENCHMARKS, COMPETITORS, SEGMENTS } from '../src/engine/data/world';
import { TECHS } from '../src/engine/data/technologies';
import { tr } from '../src/renderer/i18n/tr';
import { en } from '../src/renderer/i18n/en';
import { newGame } from './helpers';

const allFinite = (o: unknown): boolean => {
  if (typeof o === 'number') return Number.isFinite(o);
  if (Array.isArray(o)) return o.every(allFinite);
  if (o && typeof o === 'object') return Object.values(o).every(allFinite);
  return true;
};

describe('part designer', () => {
  for (const year of [1985, 1995, 2005, 2015, 2025]) {
    it(`designs valid parts in ${year}`, () => {
      const caps = capabilitiesOf(techsUpToYear(year));
      const ctx = { year, priceIndex: 1, materialCost: 1, costMult: 1, powerMult: 1, quality: 60 };
      for (const cat of PART_CATEGORIES) {
        if (!caps.categories.has(cat)) continue;
        for (const tier of ['budget', 'mainstream', 'enthusiast', 'pro'] as const) {
          const spec = designPart(cat, caps, tier, ctx)!;
          expect(spec, `${cat} ${tier}`).toBeTruthy();
          const errors = validatePart(spec, caps, year).filter((i) => i.level === 'error');
          expect(errors, `${cat} ${tier} ${year}`).toEqual([]);
          const { stats } = computePart(spec, ctx);
          expect(allFinite(stats), `${cat} ${tier}`).toBe(true);
          expect(stats.unitCost).toBeGreaterThan(0);
        }
      }
    });
  }

  it('rejects options that are not researched', () => {
    const caps = capabilitiesOf(techsUpToYear(2000));
    const ctx = { year: 2000, priceIndex: 1, materialCost: 1, costMult: 1, powerMult: 1, quality: 60 };
    const psu = designPart('psu', caps, 'mainstream', ctx)!;
    const keys = validatePart({ ...psu, tier: 'titanium' } as typeof psu, caps, 2000).map((i) => i.key);
    expect(keys).toContain('issue.lockedOption');
  });
});

describe('PC with fitted parts', () => {
  it('flags board/CPU memory and case/board size conflicts', () => {
    const s = newGame();
    const caps = capsOf(s, s.playerId);
    const cpu = s.products.find((p) => p.category === 'cpu' && p.status === 'onSale')!;
    const ref = (category: string, attrs: ComponentRef['attrs']): ComponentRef => ({
      productId: `x-${category}`, companyId: 'x', name: category, unitCost: 50, powerW: 0, bench: {}, attrs,
    });
    const spec: PcSpec = {
      kind: 'desktop', formFactor: 'mini',
      cpu: { productId: cpu.id, companyId: cpu.companyId, name: cpu.name, unitCost: 100, memType: 'DDR4', igpu: true, powerW: 65, bench: cpu.stats.bench },
      gpu: null, ramGB: 16, ramType: 'DDR4', storageType: 'ssd', storageGB: 1000, psuW: 650, psuTier: 'gold', cooler: 'tower', os: true,
      parts: {
        motherboard: ref('motherboard', { memType: 'DDR5', formFactor: 'atx', vrmW: 200, memSlots: 4, m2Slots: 2 }),
        case: ref('case', { size: 'mini', cooling: 300, radiatorMm: 0 }),
      },
    };
    const keys = validatePc(spec, caps, 2020).map((i) => i.key);
    expect(keys).toContain('issue.pcBoardMem');
    expect(keys).toContain('issue.pcBoardFit');
  });
});

describe('OEM supply', () => {
  it('rival systems fit real parts and pay the maker of each component', () => {
    const s = newGame({ startYear: 2010 });
    const rivalPcs = s.products.filter((p) => p.category === 'desktop' && p.status === 'onSale');
    expect(rivalPcs.some((p) => Object.keys((p.spec as PcSpec).parts ?? {}).length > 0)).toBe(true);

    const spec = designPart('ram', capsOf(s, s.playerId), 'mainstream', designContext(s, s.playerId))!;
    const id = (applyCommand(s, { type: 'product.create', spec, name: 'Kit', series: '' }) as { id: string }).id;
    const ram = s.products.find((p) => p.id === id)!;
    Object.assign(ram, { status: 'onSale', launchedDay: s.day, inventory: 1_000_000, avgUnitCost: ram.stats.unitCost, price: ram.stats.unitCost * 1.4 });
    const pc = rivalPcs[0]!;
    (pc.spec as PcSpec).parts = { ...(pc.spec as PcSpec).parts, ram: componentRef(ram, false, 2010) };
    const cash = player(s).cash;
    advanceDays(s, 20);
    expect(ram.oemUnitsSold ?? 0).toBeGreaterThan(0);
    expect(ram.inventory).toBeLessThan(1_000_000);
    expect(ram.oemRevenue! / ram.oemUnitsSold!).toBeGreaterThanOrEqual(ram.stats.unitCost);
    expect(player(s).cash).toBeGreaterThan(cash - 1_000_000);
  });
});

describe('save migration', () => {
  it('upgrades version 1 saves with part technologies and specialists', () => {
    const s = newGame();
    const raw = JSON.parse(serialize(s)) as GameState & { version: number };
    const specialists = new Set(COMPETITORS.filter((c) => c.parts).map((c) => c.id));
    raw.version = 1;
    raw.researched = raw.researched.filter((t) => t !== 'psu-design' && t !== 'board-design');
    raw.companies = raw.companies.filter((c) => !specialists.has(c.id));
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.version).toBe(3);
    expect(loaded.researched).toContain('psu-design');
    expect(loaded.companies.some((c) => specialists.has(c.id))).toBe(true);
  });
});

describe('part translations', () => {
  it('every part field and option has a label in both languages', () => {
    const caps = capabilitiesOf(techsUpToYear(2030));
    for (const dict of [tr, en]) {
      const missing: string[] = [];
      for (const cat of PART_CATEGORIES) {
        if (!dict[`cat.${cat}`]) missing.push(`cat.${cat}`);
        const spec = designPart(cat, caps, 'mainstream', { year: 2030, priceIndex: 1, materialCost: 1, costMult: 1, powerMult: 1, quality: 60 })!;
        for (const f of PART_FIELDS[cat]) {
          if (!dict[`part.${cat}.${f.key}`]) missing.push(`part.${cat}.${f.key}`);
          if (f.format !== 'key') continue;
          for (const o of f.options(spec, 2030)) if (!dict[`opt.${f.key}.${String(o.value)}`]) missing.push(`opt.${f.key}.${String(o.value)}`);
        }
      }
      expect(missing).toEqual([]);
    }
  });

  it('every laptop and server field and option has a label in both languages', () => {
    const caps = capabilitiesOf(techsUpToYear(2030));
    for (const dict of [tr, en]) {
      const missing: string[] = [];
      for (const [kind, fields] of [['laptop', LAPTOP_FIELDS], ['server', SERVER_FIELDS]] as const) {
        const spec = (kind === 'laptop' ? defaultLaptopSpec(caps) : defaultServerSpec(caps)) as never;
        for (const f of fields as readonly { key: string; format: string; options: (s: never, y: number) => Array<{ value: unknown }> }[]) {
          if (!dict[`sys.${kind}.${f.key}`]) missing.push(`sys.${kind}.${f.key}`);
          if (f.format !== 'key') continue;
          for (const o of f.options(spec, 2030)) if (!dict[`opt.${f.key}.${String(o.value)}`]) missing.push(`opt.${f.key}.${String(o.value)}`);
        }
      }
      expect(missing).toEqual([]);
    }
  });

  it('every technology, benchmark and segment has a label in both languages', () => {
    for (const dict of [tr, en]) {
      const missing = [
        ...TECHS.map((t) => t.name.key),
        ...BENCHMARKS.map((b) => `bench.${b.id}`),
        ...SEGMENTS.map((s) => `seg.${s.id}`),
      ].filter((k) => !dict[k]);
      expect(missing).toEqual([]);
    }
  });
});
