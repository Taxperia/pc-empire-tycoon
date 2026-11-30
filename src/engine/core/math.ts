export const clamp = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);

/** Replace NaN / Infinity with a fallback so one bad formula can never poison a save. */
export const finite = (v: number, fallback = 0): number => (Number.isFinite(v) ? v : fallback);

export const round = (v: number, digits = 0): number => {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
};

export const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function median(xs: readonly number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
}

/** Logistic curve, used for technology adoption over the years. */
export const logistic = (x: number, mid: number, slope: number): number => 1 / (1 + Math.exp(-(x - mid) / slope));
