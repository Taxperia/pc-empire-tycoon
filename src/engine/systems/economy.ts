/**
 * World economy, advanced monthly: business cycle phases, inflation (price index), central
 * interest rate, hardware demand and material costs. In historical mode the big real-world
 * downturns are scheduled; otherwise phases follow a seeded Markov chain.
 */
import { clamp, lerp } from '../core/math';
import { chance, gauss, range } from '../core/rng';
import type { Economy, EconomyPhase, GameState } from '../core/types';
import { PRICE_INDEX_ANCHORS } from '../data/hardware';
import { HISTORICAL_SHOCKS } from '../data/world';
import { currentDate, pushNews } from './state';

export function priceIndexForYear(year: number): number {
  const a = PRICE_INDEX_ANCHORS;
  if (year <= (a[0] as [number, number])[0]) return (a[0] as [number, number])[1];
  for (let i = 1; i < a.length; i++) {
    const [y1, v1] = a[i] as [number, number];
    const [y0, v0] = a[i - 1] as [number, number];
    if (year <= y1) return lerp(v0, v1, (year - y0) / (y1 - y0));
  }
  return (a[a.length - 1] as [number, number])[1];
}

export function initialEconomy(startYear: number): Economy {
  return {
    priceIndex: priceIndexForYear(startYear),
    inflation: 0.025,
    interestRate: 0.04,
    growth: 0.03,
    phase: 'expansion',
    phaseMonths: 0,
    demand: 1,
    materialCost: 1,
  };
}

const PHASE_TARGET: Record<EconomyPhase, { growth: number; demand: number; inflation: number }> = {
  expansion: { growth: 0.035, demand: 1.06, inflation: 0.028 },
  slowdown: { growth: 0.012, demand: 0.97, inflation: 0.03 },
  recession: { growth: -0.02, demand: 0.82, inflation: 0.012 },
  recovery: { growth: 0.025, demand: 0.95, inflation: 0.02 },
};

function nextPhase(state: GameState, e: Economy): EconomyPhase | null {
  const r = state.rng;
  const m = e.phaseMonths;
  switch (e.phase) {
    case 'expansion':
      return m > 30 && chance(r, 0.04) ? 'slowdown' : null;
    case 'slowdown':
      return m > 6 ? (chance(r, 0.25) ? 'recession' : chance(r, 0.15) ? 'expansion' : null) : null;
    case 'recession':
      return m > 7 && chance(r, 0.2) ? 'recovery' : null;
    case 'recovery':
      return m > 6 && chance(r, 0.2) ? 'expansion' : null;
  }
}

export function monthlyEconomy(state: GameState): void {
  const e = state.economy;
  const { year, month } = currentDate(state);
  e.phaseMonths += 1;

  let forced: EconomyPhase | null = null;
  if (state.settings.history === 'historical') {
    for (const [y, m, len] of HISTORICAL_SHOCKS) {
      const offset = (year - y) * 12 + (month - m);
      if (offset === 0) forced = 'recession';
      if (offset === len) forced = 'recovery';
    }
  }
  const phase = forced ?? (state.settings.history === 'historical' && e.phase === 'expansion' ? null : nextPhase(state, e));
  if (phase && phase !== e.phase) {
    e.phase = phase;
    e.phaseMonths = 0;
    pushNews(state, {
      kind: 'economy',
      severity: phase === 'recession' ? 'bad' : phase === 'slowdown' ? 'warn' : 'good',
      key: `news.economy.${phase}`,
      params: {},
      player: false,
    });
  }

  const t = PHASE_TARGET[e.phase];
  e.growth = clamp(lerp(e.growth, t.growth, 0.3) + gauss(state.rng) * 0.002, -0.06, 0.08);
  e.inflation = clamp(lerp(e.inflation, t.inflation, 0.2) + gauss(state.rng) * 0.002, -0.01, 0.12);
  e.priceIndex *= 1 + e.inflation / 12;
  const targetRate = clamp(e.inflation + 0.015 + (e.phase === 'recession' ? -0.015 : 0), 0.0025, 0.15);
  e.interestRate = clamp(lerp(e.interestRate, targetRate, 0.15), 0.0025, 0.15);
  e.demand = clamp(lerp(e.demand, t.demand, 0.25) + gauss(state.rng) * 0.005, 0.6, 1.3);

  // Material cost: mean-reverting random walk with occasional supply shocks.
  e.materialCost = clamp(lerp(e.materialCost, 1, 0.08) + gauss(state.rng) * 0.01, 0.7, 1.8);
  if (chance(state.rng, 0.012)) {
    e.materialCost = clamp(e.materialCost * range(state.rng, 1.15, 1.35), 0.7, 1.8);
    pushNews(state, { kind: 'world', severity: 'warn', key: 'news.world.shortage', params: {}, player: false });
  }
}
