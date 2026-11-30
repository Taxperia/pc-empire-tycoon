/** Player research: RP generation, parallel lab slots and completion. */
import type { GameState } from '../core/types';
import { techById } from '../data/technologies';
import { researchBlock, researchCost } from './capabilities';
import { office, researchPerDay } from './hr';
import { currentYear, player, pushNews } from './state';
import { spend } from './finance';

export const labSlots = (state: GameState): number => office(state).labs;

export function startResearch(state: GameState, techId: string): string | null {
  if (state.research.some((r) => r.techId === techId)) return 'error.alreadyResearching';
  const block = researchBlock(techId, new Set(state.researched), currentYear(state), state.settings.history === 'historical');
  if (block) return `error.research.${block}`;
  const cost = researchCost(techId, currentYear(state));
  const money = cost.money * state.economy.priceIndex;
  const sandbox = state.settings.mode === 'sandbox';
  if (!sandbox && player(state).cash < money) return 'error.noCash';
  if (!sandbox) spend(state, 'research', money);
  state.research.push({ techId, progress: 0, required: cost.rp });
  if (sandbox && state.settings.sandbox.instantResearch) completeResearch(state, techId);
  return null;
}

export function cancelResearch(state: GameState, techId: string): void {
  state.research = state.research.filter((r) => r.techId !== techId);
}

function completeResearch(state: GameState, techId: string): void {
  state.research = state.research.filter((r) => r.techId !== techId);
  if (!state.researched.includes(techId)) state.researched = [...state.researched, techId];
  const t = techById(techId);
  pushNews(state, { kind: 'research', severity: 'good', key: 'news.research.done', params: { tech: techId, nameKey: t?.name.key ?? '' }, player: true });
}

/** Daily: RP flows into the first `labSlots` projects in the queue, split evenly. */
export function dailyResearch(state: GameState): void {
  const active = state.research.slice(0, labSlots(state));
  const rp = researchPerDay(state);
  state.researchPoints += rp;
  if (active.length === 0) return;
  const share = rp / active.length;
  for (const r of active) {
    r.progress += share;
    if (r.progress >= r.required) completeResearch(state, r.techId);
  }
}
