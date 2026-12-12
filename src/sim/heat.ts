/** One portion is one cup of water. Equal masses, same specific heat,
 * no heat lost to air or to the container. Only instruments round. */
export interface Water { parts: number; celsius: number }
export const bath = (celsius: number): Water => ({ parts: 12, celsius });
export const degrees = (w: Water) => Math.round(w.celsius);
export function mix(w: Water, supply: number, amount: number): Water {
  const parts = w.parts + amount;
  return { parts, celsius: (w.celsius * w.parts + supply * amount) / parts };
}

export function heatFlow(w: Water, supply: number, amount: number) {
  return !amount || w.celsius === supply ? 'none' : supply > w.celsius ? 'in' : 'out';
}

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const settle = 2.4;
/** The thermometer has a finite response time. Reading it too soon
 * records the temperature of the probe, not yet that of the supply. */
export function sensor(from: number, to: number, t: number) {
  const u = clamp01(t / settle);
  return from + (to - from) * (1 - (1 - u) ** 2);
}

export const pulse = .38, interval = .49;
export interface Delivery { supply: number; starts: number[] }
/** starts are seconds on the scene clock when each metered dose begins
 * entering the bath. Gaps between clicks are part of the sensor data. */
export function dispense(p: Delivery, at: number) {
  return p.starts.reduce((v, start) => v + clamp01((at - start) / pulse), 0);
}
export function watch(w: Water, p: Delivery, at = Infinity) {
  return mix(w, p.supply, dispense(p, at));
}
export function trace(w: Water, p: Delivery) {
  const points = [0, ...p.starts.flatMap(t => [t, t + pulse / 2, t + pulse])];
  return points.map(t => [Number(t.toFixed(3)), Number(watch(w, p, t).celsius.toFixed(2))] as const);
}
