/** An open-bottom bell on a vertical guide. Lengths in cm, mass in g.
 * Independent calibrations at the working depth, not a conversion between
 * a mass of air and a volume of water at arbitrary pressure. */
export type Lane = -1 | 0 | 1;
export type Key = 'in' | 'out';
export interface Air { k: number; puffs: number; ml: number }
export const step = 1.24, area = 403.2, outside = 775.865266;
export const lip = 6.778, roof = 27.953, size = .837, float = 4.63;
export const grams = (puffs: number) => (3124 + puffs * 6) / 10;
export const mark = (k: number) => 7.1 + step * k;
export const clip = (lane: Lane) => 24.86 + step * lane;
export const rack = 26.938;

export function water(k: number, rise = 0) {
  // Before the lip touches the surface the water is level. As the trapped
  // pocket goes under, the water displaced inside rises on the other side.
  const inner = mark(k), outer = 34.121 - (inner - mark(0)) * area / outside;
  const level = (inner * area + outer * outside) / (area + outside);
  const high = level - lip;
  const wi = inner + (level - inner) * Math.min(1, rise / high);
  return { wi, wo: outer - (wi - inner) * area / outside, high };
}

export function press(wi: number, lane: Lane, lift = 0) {
  const free = wi + (20.165 - float) * size;
  const base = Math.max(clip(lane) + lift, free - 1.45);
  const compression = Math.max(0, free - base);
  const gap = Math.max(0, base - free), dry = base - 12.172 - wi;
  const print = dry <= 0 ? 'wet' : gap > 0 ? 'blank' : 'right';
  return { base, compression, gap, dry, print } as const;
}

/** Apply each attempted puff once. A missed boat is still a miss even if
 * the stamp happens to line up when the can refuses the last request. */
export function deliver(from: Air, keys: readonly Key[], lane: Lane) {
  let { k, puffs, ml } = from;
  let flat = false;
  const readings = [from];
  for (const key of keys) {
    if (key === 'in') {
      if (!puffs) flat = true;
      else if (k > 0) { puffs--; k--; }
    } else if (k < 6) { k++; ml += 500; }
    readings.push({ k, puffs, ml });
  }
  const stamp = press(mark(k), lane);
  return { lane, keys, readings, end: readings.at(-1)!, stamp, result: flat ? 'flat' as const : stamp.print };
}
export type Delivery = ReturnType<typeof deliver>;
