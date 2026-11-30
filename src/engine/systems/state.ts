/** Small shared helpers over GameState (ids, lookups, capability caching, dates). */
import type { Company, GameState, NewsItem, Product } from '../core/types';
import { toDate, yearFrac } from '../core/time';
import { capabilitiesOf, techsUpToYear, type Capabilities } from './capabilities';

export function newId(state: GameState, prefix: string): string {
  state.nextId += 1;
  return `${prefix}${state.nextId.toString(36)}`;
}

export const player = (state: GameState): Company => {
  const c = state.companies.find((x) => x.id === state.playerId);
  if (!c) throw new Error('player company missing');
  return c;
};

export const companyById = (state: GameState, id: string): Company | undefined => state.companies.find((c) => c.id === id);
export const productById = (state: GameState, id: string): Product | undefined => state.products.find((p) => p.id === id);

export const currentYear = (state: GameState): number => Math.floor(yearFrac(state.settings.startYear, state.day));
export const currentDate = (state: GameState) => toDate(state.settings.startYear, state.day);

const playerCapsCache = new WeakMap<readonly string[], Capabilities>();
const aiCapsCache = new Map<number, Capabilities>();

/** Capabilities are memoised: the player's by researched-array identity, AI's by tech year. */
export function capsOf(state: GameState, companyId: string): Capabilities {
  if (companyId === state.playerId) {
    let c = playerCapsCache.get(state.researched);
    if (!c) {
      c = capabilitiesOf(state.researched);
      playerCapsCache.set(state.researched, c);
    }
    return c;
  }
  const company = companyById(state, companyId);
  const techYear = currentYear(state) - (company?.ai?.techLag ?? 1);
  let c = aiCapsCache.get(techYear);
  if (!c) {
    c = capabilitiesOf(techsUpToYear(techYear));
    aiCapsCache.set(techYear, c);
  }
  return c;
}

export function pushNews(state: GameState, item: Omit<NewsItem, 'id' | 'day'>): void {
  state.news.unshift({ ...item, id: newId(state, 'n'), day: state.day });
  if (state.news.length > 300) state.news.length = 300;
}

export function activeProducts(state: GameState): Product[] {
  return state.products.filter((p) => p.status === 'onSale');
}
