import { clamp } from './optics';

export type Range = [number, number];
// Every calibrated control has the same useful travel. A 400 unit rail
// leaves at least 24 CSS pixels for the match on a 320 px phone.
export const travel = 400,
  halfBand = 0.1;

function interpolate(x: number, from: number[], to: number[]) {
  const v = clamp(x, from[0], from[from.length - 1]);
  let i = 1;
  while (from[i] < v) i++;
  return to[i - 1] + (to[i] - to[i - 1]) * ((v - from[i - 1]) / (from[i] - from[i - 1]));
}

// The handle follows the finger directly. Like the fine control on a
// lens, the middle part of the travel changes the setting more slowly.
// All four joins are continuous and every position is reversible.
export function rail([lo, hi]: Range, target: number, tolerance: number) {
  const center = clamp((target - lo) / (hi - lo), 0.25, 0.75);
  const fractions = [0, center - halfBand, center, center + halfBand, 1];
  const values = [lo, target - tolerance, target, target + tolerance, hi];
  return {
    position: (k: number) => interpolate(k, values, fractions),
    setting: (t: number) => interpolate(t, fractions, values),
  };
}

// The projected size depends on screen distance divided by card distance.
// Equal steps on these two rails multiply the distances by the same factor.
export function distanceRail([lo, hi]: Range) {
  const span = Math.log(hi / lo);
  return {
    position: (k: number) => Math.log(k / lo) / span,
    setting: (t: number) => lo * Math.exp(clamp(t) * span),
  };
}
