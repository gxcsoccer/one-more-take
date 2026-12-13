import { deliver, materials, type Arrow, type Leg, type Liner, type Material, type Pair, type Station } from '../../sim/ice';

export const id = 'ice';
export const waves = [
  { targets: [{}, {}] },
  { targets: [{}, {}, {}] },
  { targets: [{ blind: true }] },
];
export const [short, race, relay, swap, long, final] = [0, 1, 2, 3, 4, 5];
export const total = final + 1;
export type Outcome = ReturnType<typeof deliver>['result'] | 'order' | 'arrows' | '';
export { arrows, type Arrow } from '../../sim/ice';
export const cycle = 8;
export const driving = (done: number) => done === short || done === long;
export const linking = (done: number) => done === relay || done === swap;
export interface Take {
  done: number; roll: number; elapsed: number; result: Outcome;
  liners: Pair<Liner | null>; stops: Pair<boolean>;
  tips: Pair<Material | null>; arrows: Pair<Arrow | null>;
}

export function route(s: Take): Pair<Leg> {
  const stations: Pair<Station> = s.done === final && !(s.roll % 2) ? [38, 4] : [4, 38];
  const leg = (i: number): Leg => ({ station: stations[i], liner: s.liners[i] ?? s.liners[0] ?? 'steel', stop: s.stops[i] });
  return [leg(0), leg(1)];
}
export function course(s: Take) {
  const legs = route(s), brief = s.done === short;
  const approach = brief ? 0 : 5.8, pass = (leg: Leg) => leg.stop ? 4.9 : 2.9;
  const leave = brief ? 0 : approach + pass(legs[0]);
  const arrive = leave + 4.9, carpet = arrive + pass(legs[1]);
  const gate = carpet + (brief ? 2.92 : 3.68);
  return { approach, leave, arrive, carpet, gate };
}
export function openStation(s: Take) {
  if (s.result || !driving(s.done)) return -1;
  const { approach, leave, arrive } = course(s);
  if (s.elapsed < approach) return 0;
  return s.elapsed >= leave && s.elapsed < arrive ? 1 : -1;
}

/** Each station order occurs with all four desk arrangements. */
export function desks(roll: number): Pair<boolean> {
  const bits = [1, 0, 2, 3, 0, 1, 3, 2][roll];
  return [!!(bits & 1), !!(bits & 2)];
}
export function lineup(roll: number, attempt: number) {
  const offset = (roll + 2 * attempt) % materials.length;
  return [...materials.slice(offset), ...materials.slice(0, offset)];
}
export function ready(s: Take) {
  if (s.result) return false;
  if (s.done === final) return s.liners.every(Boolean) && s.stops[0] !== s.stops[1];
  if (s.done === race) return s.tips.every(Boolean) && s.tips[0] !== s.tips[1];
  if (linking(s.done)) return s.arrows.every(Boolean);
  return driving(s.done) && s.elapsed === course(s).arrive;
}
export function verdict(s: Take): Outcome {
  if (!ready({ ...s, result: '' })) return '';
  if (s.done === race) return s.tips[0] === 'steel' && s.tips[1] === 'air' ? 'right' : 'order';
  if (linking(s.done)) {
    const hot = s.done === relay ? 0 : 1;
    return s.arrows[hot] === 'down' && s.arrows[1 - hot] === 'up' ? 'right' : 'arrows';
  }
  return deliver(route(s), s.done === short).result;
}

/** Only locked legs are immutable. Until the clap the two desks are
 * independent and even a repeated material is a legal selection. */
export type Edit =
  | { type: 'plate'; material: Liner; index?: number }
  | { type: 'brake'; side?: number }
  | { type: 'arrow'; index: number; arrow: Arrow }
  | { type: 'runner'; material: Material }
  | { type: 'clear'; index: number };
export function change(s: Take, input: Edit) {
  if (s.result) return false;
  const active = openStation(s);
  if (input.type === 'plate') {
    const i = s.done === final ? input.index : active;
    if (i !== 0 && i !== 1) return false;
    s.liners[i] = input.material;
  } else if (input.type === 'brake') {
    if (s.done === final) {
      const left = input.side === undefined ? !s.stops[0] : input.side === 0;
      s.stops = [left, !left];
    } else if (s.done === long && active !== -1) s.stops[active] = !s.stops[active];
    else return false;
  } else if (input.type === 'arrow') {
    if (!linking(s.done) || (input.index !== 0 && input.index !== 1)) return false;
    s.arrows[input.index] = input.arrow;
  } else if (s.done === race) {
    const i = input.type === 'clear' ? input.index : s.tips.indexOf(input.material);
    if (i === 0 || i === 1) {
      s.tips[i] = null;
      if (!i) s.tips[1] = null;
    } else if (input.type === 'runner') {
      if (s.tips[1]) s.tips = [input.material, null];
      else s.tips[s.tips[0] ? 1 : 0] = input.material;
    }
  } else return false;
  return true;
}
