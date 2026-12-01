/**
 * The simulation loop. `advanceDay` is the only way time moves; it runs daily systems every day
 * and monthly systems on month boundaries, so results do not depend on the chosen game speed.
 */
import { createRng, hashSeed, int, pick, range } from '../core/rng';
import { closeOperationsMonth, dailyFactories, initialOperations, monthlyAfterSales, openOperationsMonth } from './operations';
import { isMonthStart } from '../core/time';
import { closeCapitalMonth, dailyCapital, ensureStock, initialCapital, playerCapitalMonth } from './capital';
import { dailyDeals, initialDeals, monthlyDeals } from './deals';
import type { Company, Founder, GameSettings, GameState, Specialization } from '../core/types';
import { TECHS } from '../data/technologies';
import { COMPETITORS, DIFFICULTY, SPECIALIZATION_BONUS, countryById } from '../data/world';
import { techsUpToYear } from './capabilities';
import { createCompetitor, monthlyCompetitors, seedCompetitorProducts } from './competitors';
import { initialEconomy, monthlyEconomy } from './economy';
import { closeMonth, emptyLedger, spend } from './finance';
import { generateCandidates, marketingPower, monthlyPayroll, office, updateMorale } from './hr';
import { dailyDevelopment, dailyProduction } from './lifecycle';
import { closeMarketMonth, dailySales, monthlyBrand } from './market';
import { dailyResearch } from './research';
import { player } from './state';

export const SAVE_VERSION = 6;

export interface NewGameOptions {
  company: {
    name: string;
    shortName: string;
    slogan: string;
    color: string;
    country: string;
    city: string;
    specialization: Specialization;
    startingCapital: number; // year-2000 USD
  };
  founder: Founder;
  settings: Omit<GameSettings, 'sandbox'> & { sandbox?: GameSettings['sandbox'] };
}

export function createGame(opts: NewGameOptions): GameState {
  const settings: GameSettings = {
    ...opts.settings,
    sandbox: opts.settings.sandbox ?? { instantResearch: false, noBankruptcy: false },
  };
  const economy = initialEconomy(settings.startYear);
  const diff = DIFFICULTY[settings.difficulty];
  const spec = SPECIALIZATION_BONUS[opts.company.specialization];
  const cash = opts.company.startingCapital * economy.priceIndex * diff.startCash * spec.cashMult;
  const playerCo: Company = {
    id: 'player',
    name: opts.company.name.trim().slice(0, 48) || 'New Company',
    shortName: opts.company.shortName.trim().slice(0, 6).toUpperCase() || 'NEW',
    slogan: opts.company.slogan.slice(0, 80),
    color: /^#[0-9a-fA-F]{6}$/.test(opts.company.color) ? opts.company.color : '#4F8CFF',
    country: countryById(opts.company.country).id,
    city: opts.company.city.slice(0, 48),
    foundedYear: settings.startYear,
    isPlayer: true,
    specialization: opts.company.specialization,
    cash,
    reputation: 30,
    awareness: 0.03 + opts.founder.skills.charisma * 0.004,
    fans: 0,
    bankrupt: false,
    negativeCashMonths: 0,
  };

  // Public knowledge: everything at least a year old. Specialists also know their field's current tech.
  const known = new Set(techsUpToYear(settings.startYear - 1));
  if (spec.techCategory) {
    for (const t of TECHS) if (t.category === spec.techCategory && t.year <= settings.startYear) known.add(t.id);
  }
  if (settings.mode === 'sandbox') for (const t of TECHS) if (t.year <= settings.startYear) known.add(t.id);

  const state: GameState = {
    version: SAVE_VERSION,
    settings,
    day: 0,
    rng: createRng(settings.seed || hashSeed(playerCo.name)),
    nextId: 0,
    playerId: playerCo.id,
    founder: structuredClone(opts.founder),
    companies: [playerCo],
    products: [],
    employees: [],
    candidates: [],
    officeLevel: 0,
    researched: [...known],
    research: [],
    researchPoints: 0,
    economy,
    ledger: emptyLedger(),
    reports: [],
    loans: [],
    taxLossCarry: 0,
    news: [],
    market: { units: {}, current: {}, totalUnits: {} },
    gameOver: null,
    stats: { totalRevenue: 0, peakValue: 0 },
    operations: initialOperations(),
    capital: initialCapital(),
    deals: initialDeals(),
  };

  // Rivals: existing companies, biggest first, up to the requested count.
  const existing = COMPETITORS.filter((d) => d.foundedYear <= settings.startYear).sort((a, b) => b.size - a.size);
  const core = existing.filter((d) => !d.parts).slice(0, Math.max(0, settings.competitorCount));
  // Part specialists are small and always present so every part market has incumbents.
  for (const def of [...core, ...existing.filter((d) => d.parts)]) {
    state.companies.push(createCompetitor(def, settings.startYear, economy.priceIndex));
  }
  seedCompetitorProducts(state);
  for (const c of state.companies) if (!c.isPlayer) ensureStock(state, c);
  state.candidates = generateCandidates(state, 6);
  return state;
}

function monthly(state: GameState): void {
  // Month-end bookkeeping for the month that just finished.
  const marketing = new Map<string, number>();
  for (const p of state.products) {
    if (p.status !== 'onSale') continue;
    marketing.set(p.companyId, (marketing.get(p.companyId) ?? 0) + p.marketingPerMonth);
  }
  monthlyBrand(state, marketing, marketingPower(state));
  monthlyCompetitors(state);
  monthlyAfterSales(state);
  closeOperationsMonth(state);
  closeCapitalMonth(state);
  closeMarketMonth(state);
  closeMonth(state);
  playerCapitalMonth(state);

  // New month: recurring costs are paid up-front.
  spend(state, 'salaries', monthlyPayroll(state));
  spend(state, 'rent', office(state).rent * state.economy.priceIndex);
  spend(state, 'marketing', marketing.get(state.playerId) ?? 0);
  openOperationsMonth(state);
  monthlyDeals(state);
  monthlyEconomy(state);
  updateMorale(state);
  state.candidates = [...state.candidates.filter((c) => c.expiresDay > state.day), ...generateCandidates(state, 4)].slice(-12);
  quitCheck(state);
}

/** Very unhappy employees may resign. */
function quitCheck(state: GameState): void {
  const leaving = state.employees.filter((e) => e.morale < 25 && range(state.rng, 0, 1) < 0.25);
  if (!leaving.length) return;
  state.employees = state.employees.filter((e) => !leaving.includes(e));
}

export function advanceDay(state: GameState): void {
  if (state.gameOver) return;
  state.day += 1;
  if (isMonthStart(state.day)) monthly(state);
  dailyResearch(state);
  dailyDevelopment(state);
  dailyProduction(state);
  dailyFactories(state);
  dailyDeals(state);
  dailySales(state);
  dailyCapital(state);
}

export function advanceDays(state: GameState, days: number): void {
  for (let i = 0; i < days && !state.gameOver; i++) advanceDay(state);
}

/** Random default founder for quick starts and tests. */
export function randomFounder(seed: number): Founder {
  const r = createRng(seed);
  const s = () => int(r, 3, 8);
  return {
    firstName: pick(r, ['Deniz', 'Ada', 'Kerem', 'Lena', 'Yuki']),
    lastName: pick(r, ['Kaya', 'Weber', 'Tanaka', 'Novak']),
    age: int(r, 24, 45),
    education: 'master',
    riskTaking: s(),
    skills: { engineering: s(), programming: s(), design: s(), finance: s(), marketing: s(), leadership: s(), charisma: s() },
  };
}
