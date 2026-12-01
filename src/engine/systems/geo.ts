/**
 * World view (phase 7, spec §62): country-level figures for the world map. Demand is simulated
 * per customer segment for the whole world; here each company's monthly units are spread over
 * countries by market size (population, income, appetite for technology) and presence (strong
 * at home, stronger in the home region), which gives per-country sales and market shares. Cost
 * layers (tax, labour, logistics) come from the same data the factories and contract
 * manufacturer use.
 */
import { sum } from '../core/math';
import type { GameState } from '../core/types';
import { CONTRACT_COUNTRY, SHIPPING } from '../data/operations';
import { COUNTRIES, countryById, type CountryDef } from '../data/world';
import { player } from './state';

export type MapLayer = 'share' | 'sales' | 'economy' | 'demand' | 'tax' | 'production' | 'labor' | 'rivals' | 'logistics';
export const MAP_LAYERS: readonly MapLayer[] = ['share', 'sales', 'economy', 'demand', 'tax', 'production', 'labor', 'rivals', 'logistics'];

/** Relative size of a country's hardware market. */
export const marketWeight = (c: CountryDef): number => c.population ** 0.7 * c.income ** 1.3 * c.tech;

/** How strongly a company headquartered in `home` sells in `country`. */
export function presence(home: string, country: string): number {
  if (home === country) return 3;
  return countryById(home).region === countryById(country).region ? 1.6 : 1;
}

/** Great-circle distance in km. */
export function distanceKm(a: CountryDef, b: CountryDef): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface CountryView {
  id: string;
  /** Units sold there last month (all companies) and by the player. */
  units: number;
  playerUnits: number;
  share: number;
  /** Company with the most units there. */
  leaderId: string | null;
  /** Rivals headquartered there. */
  rivalHqs: number;
  /** Market weight normalised to the biggest country (0..1). */
  demand: number;
  /** Income × growth index (1 = world average). */
  economy: number;
  growth: number;
  tax: number;
  labor: number;
  /** Factory cost index: labour plus tax. */
  production: number;
  /** Shipping cost index from the player's production sites. */
  logistics: number;
}

/** Where the player's goods come from: own factories, or the contract manufacturer. */
export function productionHubs(state: GameState): string[] {
  const own = (state.operations?.factories ?? []).filter((f) => f.type !== 'fab').map((f) => f.country);
  return own.length ? [...new Set(own)] : [CONTRACT_COUNTRY];
}

export function worldView(state: GameState): CountryView[] {
  const weights = new Map(COUNTRIES.map((c) => [c.id, marketWeight(c)]));
  const maxW = Math.max(...weights.values());
  const units = new Map<string, number>();
  const byCompany = new Map<string, Map<string, number>>();
  for (const comp of state.companies) {
    const total = sum(Object.values(state.market.units[comp.id] ?? {}).map((x) => x ?? 0));
    if (total <= 0) continue;
    const w = COUNTRIES.map((c) => (weights.get(c.id) ?? 0) * presence(comp.country, c.id));
    const ws = sum(w);
    const m = new Map<string, number>();
    COUNTRIES.forEach((c, i) => {
      const u = (total * (w[i] ?? 0)) / ws;
      m.set(c.id, u);
      units.set(c.id, (units.get(c.id) ?? 0) + u);
    });
    byCompany.set(comp.id, m);
  }
  const hubs = productionHubs(state).map(countryById);
  const g = state.economy.growth;
  return COUNTRIES.map((c) => {
    const total = units.get(c.id) ?? 0;
    const mine = byCompany.get(state.playerId)?.get(c.id) ?? 0;
    let leaderId: string | null = null;
    let lead = 0;
    for (const [id, m] of byCompany) {
      const u = m.get(c.id) ?? 0;
      if (u > lead) {
        lead = u;
        leaderId = id;
      }
    }
    const nearest = Math.min(...hubs.map((h) => distanceKm(h, c)));
    const mode = nearest < 1500 ? 'road' : nearest < 6000 ? 'rail' : 'sea';
    return {
      id: c.id,
      units: total,
      playerUnits: mine,
      share: total > 0 ? mine / total : 0,
      leaderId,
      rivalHqs: state.companies.filter((x) => !x.isPlayer && !x.bankrupt && x.country === c.id).length,
      demand: (weights.get(c.id) ?? 0) / maxW,
      economy: c.income * (1 + (g + c.growth) * 5),
      growth: g + c.growth,
      tax: c.tax,
      labor: c.labor,
      production: c.labor * (1 + c.tax),
      logistics: SHIPPING[mode].perKg * state.operations.freight * (1 + nearest / 10000),
    };
  });
}

/** Player's own sites on the map: headquarters and factories. */
export function playerSites(state: GameState): Array<{ kind: 'hq' | 'factory' | 'fab'; country: string; label: string }> {
  const p = player(state);
  const sites: Array<{ kind: 'hq' | 'factory' | 'fab'; country: string; label: string }> = [{ kind: 'hq', country: p.country, label: p.city }];
  for (const f of state.operations?.factories ?? []) sites.push({ kind: f.type === 'fab' ? 'fab' : 'factory', country: f.country, label: f.city });
  return sites;
}
