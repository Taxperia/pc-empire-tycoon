/**
 * Deterministic, serializable PRNG (mulberry32). The state lives inside the game state so a
 * save/load round trip reproduces the exact same future, and the same seed builds the same world.
 */
export interface RngState {
  s: number;
}

export function createRng(seed: number): RngState {
  return { s: seed >>> 0 || 0x9e3779b9 };
}

export function next(r: RngState): number {
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function range(r: RngState, min: number, max: number): number {
  return min + (max - min) * next(r);
}

export function int(r: RngState, min: number, maxInclusive: number): number {
  return Math.floor(range(r, min, maxInclusive + 1));
}

export function pick<T>(r: RngState, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick from empty list');
  return items[Math.floor(next(r) * items.length)] as T;
}

export function chance(r: RngState, p: number): boolean {
  return next(r) < p;
}

/** Approximately normal(0,1) via sum of uniforms; cheap and bounded. */
export function gauss(r: RngState): number {
  return next(r) + next(r) + next(r) + next(r) - 2;
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
