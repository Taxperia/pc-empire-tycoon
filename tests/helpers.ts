import { createGame, randomFounder, type GameState, type NewGameOptions } from '../src/engine';

export function newGame(overrides: Partial<NewGameOptions['settings']> = {}, capital = 1_000_000): GameState {
  return createGame({
    company: { name: 'Test Co', shortName: 'TST', slogan: '', color: '#4F8CFF', country: 'TR', city: 'İstanbul', specialization: 'cpu', startingCapital: capital },
    founder: randomFounder(7),
    settings: { mode: 'career', history: 'historical', difficulty: 'normal', economicRealism: 'standard', competitorCount: 10, seed: 1234, startYear: 2020, ...overrides },
  });
}
