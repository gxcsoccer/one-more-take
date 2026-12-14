import { mark, pocket, type Drag } from './layout';
import { fit, setup, smooth, take, windowed, type Point } from './model';

// A solid, bolted plinth is only on the rehearsal stage. The duck calls
// all three checks, including the consequence of missing the water.
export const curtainUp = 11.27;
export function opening() {
  const empty = setup(1),
    rigged = setup(1);
  empty.tray = ['bolt'];
  rigged.tray = ['bolt'];
  fit(rigged, 'bolt', 'foot');
  const demo = take(rigged)!;
  const start = pocket(empty, 0),
    dst = mark.foot;
  return (age: number) => {
    const to = smooth(age, 0.66, 2.07) - smooth(age, 10.38, 11.19);
    const moving = to > 0 && to < 1,
      hit = age >= 2.92 && age < 10.4;
    const at = { x: start.x * (1 - to) + dst.x * to, y: start.y * (1 - to) + dst.y * to - 65 * Math.sin(to * Math.PI) };
    const drag: Drag | undefined = moving ? { prop: 'bolt', at } : undefined;
    let hand: Point | undefined;
    if (age >= 0.39 && age < 2.13) hand = at;
    if (age >= 2.31 && age < 3.03) hand = { x: 893, y: 716 };
    const seconds =
      age < 5.13
        ? demo.waterAt * smooth(age, 2.89, 5.13)
        : age < 7.86
          ? demo.waterAt + (demo.reactAt - demo.waterAt) * smooth(age, 5.13, 7.86)
          : demo.reactAt + (demo.end - demo.reactAt) * smooth(age, 7.86, 9.34);
    const frame = hit ? demo.frame(seconds * (1 - smooth(age, 9.86, 10.38))) : undefined;
    return {
      board: to === 1 ? rigged : empty,
      drag,
      hand,
      frame,
      hide: windowed(age, 0, 2.96, 0.54),
      step: !hit || age >= 9.86 ? -1 : age < 5.13 ? 0 : age < 7.86 ? 1 : 2,
    };
  };
}
