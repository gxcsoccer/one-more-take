import { visibleByLight, tray } from '../../kit/blackout';
import { distance, inBeam, intercept, type Point } from '../../sim/beam';

export const id = 'blackout';
export const waves = [
  { id: 'hunt', targets: [{ blind: false }, { blind: false }] },
  { id: 'borrow', targets: [{ blind: false }, { blind: false }] },
  { id: 'blackout', targets: [{ blind: true }] },
];
export const total = 5;
export const plane = 21, hold = .72, seconds = 18, wakeTime = .95;
export const bounds = { left: -20, right: 29, bottom: 1, top: 26 };
export const origin = { x: -21, y: 10, z: 35 };
export const face = { x: -15.4, y: 20.7, z: 17 };
export const catEyes = { x: 10, y: 15.5, z: 10 };
export const mirror = { x: 4, y: 17, z: plane };
// Lamp-facing surfaces, including the 0.52 cm partition in blackout-stage.glb.
export const alcove = { x: 17.45, height: 26.74, near: 0, far: 13.1 };
export const flag = { x: 13.655, height: 9.3, near: 13.25, far: 36 };
export const exit = { x: 28.4, y: 3.5, z: 4.8 };
export const focus = (index: number) => index === 2 ? exit.z : plane;
export const corner = { x: 23, y: 4.2, z: plane };
export const start = { x: -2.8, y: 9.4 };
export const frameRadius = 3.8;

export type Rig = { aim: Point; on: boolean; turned: boolean };
export function hidingPlace(index: number, time: number) {
  switch (index) {
    case 0: return { x: 1.2, y: 11.6, z: plane };
    case 1: return { x: -4.8 + 5.4 * Math.sin(time * .72), y: 21.5, z: plane };
    case 2: return exit;
    case 3: return corner;
    default: return { x: 0, y: 6, z: plane };
  }
}

export function read(index: number, time: number, rig: Rig, exitOn = true) {
  const duck = hidingPlace(index, time), point = { ...rig.aim, z: focus(index) };
  const angle = Math.atan2(5, Math.hypot(point.x - origin.x, point.y - origin.y, plane - origin.z));
  const fallsOn = (target: typeof duck) => rig.on && inBeam(origin, point, target, angle);
  const framed = (target: typeof duck) => fallsOn(target) && distance(point, target) <= frameRadius;
  const obstacle = index === 2 ? alcove : index === 3 ? flag : undefined;
  const stop = obstacle && rig.on ? intercept(origin, point, obstacle) : undefined;
  const bounce = index === 3 && !stop && framed(mirror);
  const clean = index < 2 ? framed(duck) : index === 3 && bounce && rig.turned;
  return {
    duck, angle, clean, bounce, blocked: !!stop, end: stop ?? point,
    byExit: index === 2 && visibleByLight(false, exitOn),
    catLit: fallsOn(catEyes) || (bounce && !rig.turned),
    disturbing: fallsOn(face),
  };
}

const props = {
  jar: true, exit: true, bulb: true, candle: true,
  ball: false, moon: false, duck: false, star: false, mirror: false,
};
export type Prop = keyof typeof props;
export const pool = Object.keys(props) as Prop[];
export const emits = (key: Prop) => props[key];
export const draw = (last: Prop[], random = Math.random) => tray(pool, emits, 5, last, random);
export type Pick = boolean | null;
export const result = (lineup: Prop[], picks: Pick[]) => lineup.map((item, i) => ({
  item, choice: picks[i], lit: visibleByLight(emits(item), true, true),
})).map(r => ({ ...r, correct: r.choice === r.lit }));

/** Four props from the last tray and one which the child saw on the first.
 * Every cue on this assisted take has a real observation to refer back to. */
export function recap(first: Prop[], second: Prop[], random = Math.random) {
  const seen = [...second, first.find(k => !second.includes(k))!];
  return tray(seen, emits, 5, second, random);
}
