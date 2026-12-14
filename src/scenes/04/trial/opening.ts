import { moveCue } from '../../../kit/rehearsal';
import { board, place, take, tray, type Point } from './model';
import type { build } from './set';
import type { Show } from './hud';

type Draw = Awaited<ReturnType<typeof build>>['draw'];
const slide = (a: Point, b: Point, u: number) => ({
  x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - 36 * Math.sin(Math.PI * u),
});

// Separate actors and clock. No rehearsal sample can mark a real jug,
// win a stamp, set the previous reading or consume an attempt.
export function opening(draw: Draw) {
  const empty = board(1), loaded = structuredClone(empty);
  const cold = tray[1].filter(id => id !== empty.hot);
  const prop = cold[Math.floor(Math.random() * cold.length)];
  const layout = draw(empty, 0);
  const low = layout.grips.find(g => g.prop === prop)!.at;
  const probe = layout.grips.find(g => g.prop === 'probe')!.at;
  const high = layout.slots[0].at;
  place(loaded, prop, 'right');
  const film = take(loaded)!;
  return (now: number) => {
    const rewind = now > 7.17 && now < 8.58;
    const at = rewind ? 7.17 * (1 - moveCue(now, 7.17, 1.41)) : now;
    const b = at >= 2.37 && at < 8.58 ? loaded : empty;
    const take = at >= 3.08 && at < 8.58 ? film : undefined;
    const f = take?.frame((at - 3.08) / 3.48 * film.end);
    const o: Show = { demo: now, rewind, take, f, tries: 0, missed: false, paused: false,
      stamped: false, pulse: false };
    const grabbing = at >= .98 && at < 2.37;
    const rising = at >= 8.84;
    const hand = grabbing ? slide(low, high, moveCue(at, 1.13, 1.24))
      : at >= 2.54 && at < 3.34 ? slide(high, { x: 895, y: 708 }, moveCue(at, 2.54, .49))
      : at >= 8.58 ? slide(probe, { x: 91, y: 278 }, moveCue(at, 8.84, .74))
      : at > .72 && at < .98 ? low : undefined;
    const d = draw(b, at, f, hand && (grabbing || rising) ? { prop: grabbing ? prop : 'probe', at: hand } : undefined);
    return { b, d, hand: !rewind ? hand : undefined, o };
  };
}
