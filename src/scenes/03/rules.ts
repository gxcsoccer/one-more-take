import { silhouette, type Profile } from '../../sim/projection';

export const id = 'wardrobe', total = 5, hold = .65;
export const waves = [
  { id: 'costume', targets: [{}, {}] },
  { id: 'reshoot', targets: [{}, {}] },
  { id: 'double', targets: [{ blind: true }] },
];
export const face = { x: 19.813462735, y: 14.65, z: 10.931 };
export const lamp = { x: -1.621163974, y: face.y, z: 20.549 };
export const length = Math.hypot(face.x - lamp.x, face.z - lamp.z);
export const yaw = Math.atan2(lamp.x - face.x, lamp.z - face.z), screenYaw = -.103;
export const incidence = screenYaw - yaw;
export const rail = 11.564, stock = .313, foot = .035;
export const clamps = {
  trolley: [rail - 5.382, rail + 5.382], lamp: [-3, 3], screen: [-2.5, 5.5],
} as const;

export type Actor = 'bear' | 'bull';
export type Part = keyof typeof clamps;
export type Rig = { lamp: number; trolley: number; screen: number; turn: number };
export type Fitting = { actor: Actor; move: Part; start: Rig; goal: number; tolerance: number };
export const fittings: Fitting[] = [
  { actor: 'bear', move: 'trolley', start: { lamp: 0, trolley: 13.54, screen: 0, turn: 0 }, goal: 8.176, tolerance: .7 },
  { actor: 'bull', move: 'trolley', start: { lamp: 0, trolley: 8.176, screen: 0, turn: 0 }, goal: 6.98, tolerance: .64 },
  { actor: 'bear', move: 'lamp', start: { lamp: 0, trolley: 8.46, screen: 0, turn: 0 }, goal: 2.1, tolerance: .403 },
  { actor: 'bull', move: 'screen', start: { lamp: 0, trolley: 7.52, screen: 0, turn: Math.PI }, goal: 3.9, tolerance: .534 },
];
export const locked: Rig = { lamp: 0, trolley: length * .325, screen: 0, turn: 0 };
export const straight = (fit: Fitting) => fit.actor === 'bull' ? Math.PI : 0;
export const initial = (index: number) => ({ ...(fittings[index]?.start ?? locked) });
export const slide = (fit: Fitting, rig: Rig, at: number) => {
  const [lo, hi] = clamps[fit.move];
  rig[fit.move] = Math.max(lo, Math.min(hi, at));
};
export const travel = (w: number, h: number) => Math.min(.37 * w, .57 * h);
export const rotate = (radians: number) => Math.atan2(Math.sin(radians), Math.cos(radians));

/** The bear receives the shadow just in front of the fabric. The bull's
 * horns land on the fabric above its head. Both marks are on the same ray. */
export function depth(actor: Actor, mask = false) {
  return actor === 'bull' ? 0 : foot + (mask ? .944 * .748 : 1.09 * .79) * stock;
}
// Use one ruler on the flat screen throughout. A muzzle stands proud of
// the fabric, so its apparent width in a camera crop is not that ruler.
export function path(rig: Rig) {
  return { toProp: rig.trolley - rig.lamp, toScreen: length + rig.screen - rig.trolley, incidence };
}
export const project = (shape: Profile, rig: Rig) => silhouette(shape, path(rig), rig.turn);

export function fitting(shape: Profile, index: number, rig: Rig, aligned: boolean) {
  const fit = fittings[index], turn = straight(fit);
  const goal = (delta: number) => project(shape, { ...fit.start, turn, [fit.move]: fit.goal + delta });
  const a = goal(-fit.tolerance).width, b = goal(fit.tolerance).width;
  const width = project(shape, rig).width;
  const reason = !aligned ? 'pose' : Math.abs(rotate(rig.turn - turn)) > .21 ? 'turn'
    : width < Math.min(a, b) ? 'small' : width > Math.max(a, b) ? 'large' : '';
  return { width, target: goal(0), reason, hit: !reason };
}

export const materials = ['clear', 'gauze', 'card'] as const;
export type Material = typeof materials[number];
export type Choice = Material | null;
export const transmission = { clear: 1, gauze: .5, card: 0 };
export function look(lightPass: number) { return lightPass === 1 ? 'bright' : lightPass === 0 ? 'hidden' : 'dim'; }
export type Look = ReturnType<typeof look>;
export const looks: Look[] = ['bright', 'dim', 'hidden'];
export function validOrder(order: Look[]) {
  return order.length === 3 && order.every(v => looks.includes(v)) && new Set(order).size > 1;
}
// Repeats are allowed on both the call sheet and the rack. A constant
// choice can never pass. Each request sequence has one exact triple.
export function order(last: Look[], random = Math.random) {
  const all = looks.flatMap(a => looks.flatMap(b => looks.map((c): Look[] => [a, b, c])));
  // A retake must include any effect missing from the previous roll.
  const next = all.filter(o => validOrder(o) && o.some((v, i) => v !== last[i]) &&
    (!last.length || looks.every(v => last.includes(v) || o.includes(v))));
  return next[Math.floor(random() * next.length)];
}
export function results(wanted: Look[], picks: Choice[]) {
  return wanted.map((goal, i) => {
    const prop = picks[i], pass = prop && transmission[prop];
    const actual = pass === null ? null : look(pass);
    return { prop, goal, pass, actual, correct: actual === goal } as const;
  });
}
