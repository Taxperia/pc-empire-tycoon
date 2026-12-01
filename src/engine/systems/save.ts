/**
 * Save serialisation with versioned migrations. Each migration upgrades a raw object from
 * version N to N+1; loading runs them in order so old saves keep working.
 */
import { finite } from '../core/math';
import type { GameState } from '../core/types';
import { TECHS } from '../data/technologies';
import { COMPETITORS } from '../data/world';
import { createCompetitor } from './competitors';
import { initialOperations } from './operations';
import { initialCapital } from './capital';
import { initialDeals } from './deals';
import { SAVE_VERSION } from './simulation';

/** Technologies added with the phase-3 part categories (save version 2). */
const PHASE3_TECHS = new Set([
  'ram-modules', 'ram-xmp', 'storage-hdd', 'hdd-10k', 'nand-tlc', 'nand-qlc', 'pcie-1', 'pcie-2', 'pcie-3', 'pcie-4', 'pcie-5', 'pcie-6',
  'board-design', 'board-oc', 'board-wifi', 'board-m2', 'lan-10g', 'lan-2.5g', 'psu-design', 'psu-sfx', 'psu-modular', 'psu-titanium',
  'case-design', 'case-glass', 'case-mesh', 'rgb', 'cooler-design', 'cool-dual',
]);

/** Technologies added with laptops and servers (save version 3). */
const PHASE4_TECHS = new Set([
  'laptop-design', 'laptop-dgpu', 'laptop-thin', 'usbc-pd', 'laptop-mux', 'server-design', 'server-smp', 'server-quad', 'server-rack', 'server-blade',
  'server-hotswap', 'server-redundant', 'server-bmc', 'nic-10g', 'nic-25g', 'nic-100g', 'server-gpu', 'server-ai',
]);

/** Technologies added with company operations (save version 5). */
const PHASE6_TECHS = new Set(['own-factory', 'industrial-robots', 'flexible-manufacturing', 'smart-factory', 'statistical-qc', 'six-sigma', 'semiconductor-fab']);

type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** migrations[n] upgrades version n to n+1. */
const MIGRATIONS: Record<number, Migration> = {
  // 0 -> 1: pre-release saves had no market accumulator.
  0: (raw) => ({ ...raw, market: { units: {}, current: {}, totalUnits: {}, ...(raw.market as object) }, version: 1 }),
  // 1 -> 2: PC part categories. Older companies get the new public technologies and the part specialists join the world.
  1: (raw) => {
    const s = raw as unknown as GameState;
    const year = s.settings.startYear + Math.floor(s.day / 360);
    const known = new Set(s.researched);
    for (const t of TECHS) if (PHASE3_TECHS.has(t.id) && t.year < year) known.add(t.id);
    const companies = [...s.companies];
    for (const def of COMPETITORS) {
      if (def.parts && def.foundedYear <= year && !companies.some((c) => c.id === def.id)) companies.push(createCompetitor(def, year, s.economy.priceIndex));
    }
    return { ...raw, researched: [...known], companies, version: 2 };
  },
  // 2 -> 3: laptops and servers. Public technologies of past years are known; system makers gain their new product lines.
  2: (raw) => {
    const s = raw as unknown as GameState;
    const year = s.settings.startYear + Math.floor(s.day / 360);
    const known = new Set(s.researched);
    for (const t of TECHS) if (PHASE4_TECHS.has(t.id) && t.year < year) known.add(t.id);
    const companies = s.companies.map((c) => {
      const def = COMPETITORS.find((d) => d.id === c.id);
      if (!c.ai || !def) return c;
      return { ...c, ai: { ...c.ai, focus: [...new Set([...c.ai.focus, ...def.focus])] } };
    });
    return { ...raw, researched: [...known], companies, version: 3 };
  },
  // 3 -> 4: peripherals. Past peripheral technologies are known, the peripheral specialists join the world.
  3: (raw) => {
    const s = raw as unknown as GameState;
    const year = s.settings.startYear + Math.floor(s.day / 360);
    const known = new Set(s.researched);
    for (const t of TECHS) if (t.category === 'peripherals' && t.year < year) known.add(t.id);
    const companies = s.companies.map((c) => {
      const def = COMPETITORS.find((d) => d.id === c.id);
      if (!c.ai || !def) return c;
      return { ...c, ai: { ...c.ai, focus: [...new Set([...c.ai.focus, ...def.focus])] } };
    });
    for (const def of COMPETITORS) {
      if (def.parts && def.foundedYear <= year && !companies.some((c) => c.id === def.id)) companies.push(createCompetitor(def, year, s.economy.priceIndex));
    }
    return { ...raw, researched: [...known], companies, version: 4 };
  },
  // 4 -> 5: company operations. Empty operations state, new ledger lines, past operations technologies are known.
  4: (raw) => {
    const s = raw as unknown as GameState;
    const year = s.settings.startYear + Math.floor(s.day / 360);
    const known = new Set(s.researched);
    for (const t of TECHS) if (PHASE6_TECHS.has(t.id) && t.year < year) known.add(t.id);
    const fill = (l: Record<string, number>) => ({ manufacturing: 0, warranty: 0, logistics: 0, depreciation: 0, ...l });
    return {
      ...raw,
      researched: [...known],
      operations: (raw.operations as object | undefined) ?? initialOperations(),
      ledger: fill(s.ledger as unknown as Record<string, number>),
      reports: s.reports.map((r) => ({ ...r, ledger: fill(r.ledger as unknown as Record<string, number>) })),
      version: 5,
    };
  },
  // 5 -> 6: capital markets and deals. Empty market state (stocks are created at the next month close), new income line.
  5: (raw) => {
    const s = raw as unknown as GameState;
    const fill = (l: Record<string, number>) => ({ investment: 0, ...l });
    return {
      ...raw,
      capital: (raw.capital as object | undefined) ?? initialCapital(),
      deals: (raw.deals as object | undefined) ?? initialDeals(),
      ledger: fill(s.ledger as unknown as Record<string, number>),
      reports: s.reports.map((r) => ({ ...r, ledger: fill(r.ledger as unknown as Record<string, number>) })),
      version: 6,
    };
  },
};

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(text: string): GameState {
  let raw = JSON.parse(text) as Record<string, unknown>;
  if (typeof raw !== 'object' || raw === null) throw new Error('Corrupt save');
  let v = typeof raw.version === 'number' ? raw.version : 0;
  if (v > SAVE_VERSION) throw new Error(`Save is from a newer game version (${v})`);
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) throw new Error(`No migration from save version ${v}`);
    raw = m(raw);
    v += 1;
  }
  const state = raw as unknown as GameState;
  validateState(state);
  return state;
}

/** Structural sanity checks: never load something that would crash or produce NaN money. */
export function validateState(s: GameState): void {
  const required = ['settings', 'companies', 'products', 'employees', 'economy', 'ledger', 'reports', 'researched', 'rng'] as const;
  for (const k of required) if (!(k in s)) throw new Error(`Save is missing "${k}"`);
  if (!s.companies.some((c) => c.id === s.playerId)) throw new Error('Save has no player company');
  for (const c of s.companies) c.cash = finite(c.cash);
  for (const p of s.products) {
    p.inventory = Math.max(0, Math.floor(finite(p.inventory)));
    p.price = Math.max(0, finite(p.price));
  }
  s.operations ??= initialOperations();
  s.capital ??= initialCapital();
  s.deals ??= initialDeals();
  for (const st of Object.values(s.capital.stocks)) {
    st.price = Math.max(0, finite(st.price));
    st.fair = Math.max(0, finite(st.fair));
    st.shares = Math.max(1, finite(st.shares, 1));
  }
  for (const h of Object.values(s.capital.holdings)) {
    h.shares = Math.max(0, Math.floor(finite(h.shares)));
    h.cost = finite(h.cost);
  }
  for (const f of s.operations.factories) {
    f.invested = Math.max(0, finite(f.invested));
    f.bookValue = Math.max(0, finite(f.bookValue));
    f.condition = Math.max(0, Math.min(100, finite(f.condition, 100)));
  }
}
