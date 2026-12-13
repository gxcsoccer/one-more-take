export const pictures = ['air', 'pump', 'shoe', 'food', 'frame', 'reel'] as const;
export type Picture = typeof pictures[number];
export const parts = ['frame', 'air', 'food', 'pump', 'reel'] as const;
export type Part = typeof parts[number];

/** Lengths and positions in set centimetres. The two segments are rigid.
 * Bend the knee towards +X and the elbow the other way. */
export type V = [number, number, number];
export const clamp = (t: number) => Math.max(0, Math.min(1, t));
export function smooth(t: number) { const u = clamp(t); return u * u * (3 - 2 * u); }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function bend([x, y, z]: V, a: number, b: number, side: number): V {
  const d = Math.max(.00001, Math.hypot(x, y, z));
  const along = Math.min(a, Math.max(-a, (a * a - b * b + d * d) / (2 * d)));
  const h = side * Math.sqrt(Math.max(0, a * a - along * along));
  const k = Math.hypot(x, y);
  return [x * along / d - (k ? y / k : -1) * h, y * along / d + (k ? x / k : 0) * h, z * along / d];
}

export const origin = -8.850975, lane = 24, ground = 2.512, heel = 3.558;
export const padX = 26.537252, pieX = 12.573303, boxHeight = 7.69;
export const flight = 1.16, windup = .72;
export const progress = (t: number) => clamp((t - windup) / flight);
export function landing(t: number) {
  const hit = Math.max(0, t - windup - flight);
  return { compression: 1 - .39 * smooth(hit / .21) + .34 * smooth((hit - .21) / .41),
    bow: smooth((hit - .58) / .66) };
}
export interface Pose {
  centre: V; turn: V; feet: [V, V]; angles: [number, number]; hands: [V, V];
  nod: number; droop: number;
}
/** A parabolic flight to the pad. The landing point moves with the
 * cushion only after both shoes touch. Wrists are local to the chest. */
export function jump(t: number, pad: number): Pose {
  const u = progress(t), arc = Math.sin(Math.PI * u), { bow } = landing(t);
  const x = lerp(origin, padX, u), y = lerp(ground, pad, u) + 52.856 * u * (1 - u);
  const stretch = Math.sin(Math.PI * clamp(t / windup));
  return {
    centre: [x - 4.33 * bow, y + lerp(18.428, 19.049, u) - 1.76 * stretch - 3.68 * bow, lane],
    turn: [.049 + .26 * bow, .067 - .32 * bow, lerp(-.117, .036, u) + .06 * stretch + .584 * bow],
    feet: [[x + lerp(-12.332, -3.758, u) + 2.411 * arc, y + heel + 3.362 * arc, lane + lerp(.523, 2.424, u)],
      [x + lerp(11.021, 1.525, u), y + heel + 5.732 * (1 - u), lane + lerp(-1.292, -2.394, u)]],
    angles: [-.337 * arc, .304 * (1 - u)],
    hands: [[-18.639 + 6 * u - 6.16 * bow, -2.829 + 8.11 * arc + 13 * u - 8.68 * bow, 1.044],
      [17.121 - 3 * u - 10.42 * bow, 6.794 + 3.65 * u - 9 * bow, 1.033 + 6.91 * bow]],
    nod: .32 * bow - .2 * arc, droop: 0,
  };
}
export function ready(lift = 0): Pose {
  return { centre: [origin, 20.94 + .71 * lift, lane], turn: [.049, .067, -.032],
    feet: [[origin - 7.745, ground + heel, lane + 1.703], [origin + 4.246, ground + heel + lift * 4.18, lane - 1.587]],
    angles: [0, .25 * lift], hands: [[-11.556, -5.544, 1.825], [16.062, 2.458, 2.149]], nod: .13, droop: 0 };
}

export function sit(t: number): Pose {
  const p = jump(0, 0), settle = smooth(t / .66), bounce = Math.sin(Math.PI * clamp((t - .66) / .27));
  p.centre[1] -= 7.59 * settle - .69 * bounce;
  p.turn[2] += .153 * settle;
  p.nod = .29 * settle - .27 * bounce;
  p.droop = settle;
  p.feet[0][0] += 1.26 * settle;
  p.feet[0][2] += 1.73 * settle;
  p.feet[1][0] -= 6.78 * settle;
  p.feet[1][1] -= 5.732 * settle;
  p.angles[1] *= 1 - settle;
  return p;
}
