import type { Experiment } from './questions';
import { view, type buildSet, type Frame } from './set';

export function pressView(aspect: number) {
  const height = Math.max(55, 89 / aspect);
  return { ...view(aspect), width: height * aspect, height, centreX: 14 + height * aspect * .069, centreY: 7.18 };
}

function rehearse(from: Frame, to: Frame, elapsed: number): Frame {
  const t = Math.min(1, Math.max(0, (elapsed - .37) / 1.09));
  const u = t * t * (3 - 2 * t);
  const mix = (a: number, b: number) => (1 - u) * a + u * b;
  const a = from.rig, b = to.rig;
  const rig = { lamp: mix(a.lamp, b.lamp), trolley: mix(a.trolley, b.trolley),
    screen: mix(a.screen, b.screen), turn: b.turn };
  const shutter = !!from.mask && t > .12 && t < .39;
  return { ...from, rig, mask: t < .24 ? from.mask : to.mask, power: shutter ? 0 : mix(from.power ?? 1, to.power ?? 1) };
}

export function demonstration(set: Awaited<ReturnType<typeof buildSet>>, questions: Experiment[]) {
  let q: Experiment, choice = -1, clock = 0, resolve: (() => void) | undefined;
  return {
    begin(id: string, last: number) {
      q = questions.find(q => q.id === id)!;
      choice = last;
      clock = 2;
      set.duck.clear();
    },
    play(i: number) {
      choice = i;
      clock = 0;
      return new Promise<void>(done => { resolve = done; });
    },
    observation() { return q.options[choice]?.observation; },
    update(dt: number, time: number) {
      clock += dt;
      const move = q.options[choice];
      set.update(dt, time, move ? rehearse(q.from, move.to, clock) : q.from);
      set.board.update(0, time, false, false);
      if (resolve && clock >= 1.91) { resolve(); resolve = undefined; }
    },
  };
}
