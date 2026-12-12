import { photograph } from '../../kit/album';
import type { Stage } from '../../kit/stage';
import { perform } from '../../sim/action';
import { clamp, ready, smooth, type Part } from '../../sim/stunt';
import type { Experiment } from './questions';
import { view, type buildSet } from './set';

export const pressView = (aspect: number) => {
  const height = Math.max(72.64, 96.8 / aspect), width = height * aspect;
  return { ...view(aspect), width, height, centreX: .197 * width - 11.78, centreY: 1.527 };
};

/** Reset to a quiet double for every answer. Only the selected prop
 * runs, with its mechanical linkage. Freeze at a legible moment. */
export function demonstration(stage: Stage, set: Awaited<ReturnType<typeof buildSet>>, bank: Experiment[]) {
  const stop: Record<Part, number> = { air: .557, pump: .678, food: .658, reel: .71, frame: .828 };
  let q: Experiment, choice = -1, clock = 0, resolve: (() => void) | undefined;
  function update(dt: number, time: number) {
    clock = clamp(clock + dt / 2.48);
    const part = q.options[choice]?.part, action = part ? clock * stop[part] : 0;
    const effort = part === 'reel' ? smooth((clock - .173) / .674) : 0;
    const p = ready(effort);
    const stance = part ? perform(p, part, action, time) : p;
    set.dress({ clock: 0, speed: 0, effort, stance, action, show: part, solo: part,
      fault: null, cover: 0, report: true, mark: part, carry: q.id.endsWith('nutrients') ? 'food' : 'air', tendon: part === 'reel' ? effort : undefined }, time, dt);
    if (clock === 1 && resolve) { const done = resolve; resolve = undefined; done(); }
  }
  return {
    begin(id: string, last: number) {
      q = bank.find(item => item.id === id)!;
      choice = last;
      clock = 1;
      update(0, 0);
      stage.reframe(pressView);
    },
    hide() { resolve = undefined; },
    play(index: number) {
      choice = index;
      clock = 0;
      return new Promise<void>(done => { resolve = done; });
    },
    photo() {
      const part = q.options[choice].part;
      // Follow the evidence into each print. The top row needs the
      // exchange or the delivery. The lower row needs the shoe as well.
      return stage.nextFrame(canvas => {
        const p = set.grips.units[part], x = p.x / innerWidth, y = p.y / innerHeight;
        const unit = innerHeight / innerWidth;
        switch (part) {
          case 'air': return photograph(canvas, x + .077 * unit, y - .023, .241);
          case 'food': return photograph(canvas, x + .022 * unit, y - .038, .226);
          case 'pump': return photograph(canvas, x + .068 * unit, y + .054, .283);
          case 'reel': return photograph(canvas, x - .077 * unit, y + .082, .384);
          case 'frame': return photograph(canvas, x + .068 * unit, y, .623);
        }
      });
    },
    observation() { return q.options[choice]?.observation; },
    get result() { return { choice, part: q.options[choice]?.part, clock }; },
    update,
  };
}
