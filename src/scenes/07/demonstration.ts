import { photograph } from '../../kit/album';
import type { Stage } from '../../kit/stage';
import { deliver } from '../../sim/mail';
import type { bench } from './bench';
import { change, still } from './direction';
import type { Experiment } from './questions';
import { pulse } from './rules';
import { view, type buildSet } from './set';

/** Reuse the working press, balance and cylinder. An answer selects what
 * to perform. Finish the demonstration before the reporter reacts. */
export function demonstration(stage: Stage, set: Awaited<ReturnType<typeof buildSet>>,
  lab: ReturnType<typeof bench>, bank: Experiment[]) {
  let q: Experiment, choice = -1, t = 0, resolve: (() => void) | undefined;
  let observation: object = {};
  function frame(aspect: number) {
    const height = Math.max(80, 106 / aspect);
    return { pos: { x: 2, y: 10, z: 99.5 }, width: aspect * height, height,
      centreY: height * .183, centreX: aspect * height * .222 - (q.round === 'gap' ? 3.7 : 1) };
  }
  function update(dt: number) {
    const plan = (q.options[choice] ?? q.options[0]).trial;
    const length = plan.kind === 'gap' ? 2.57 : 3.96;
    t = Math.min(length, t + dt);
    const age = choice === -1 ? 0 : t;
    if (plan.kind === 'gap') {
      const trip = deliver({ k: plan.k, puffs: 1, ml: 0 }, plan.keys, 0);
      const f = still(trip.readings[0]);
      if (choice !== -1) plan.keys.forEach((key, i) => {
        const when = age - .25 - i * pulse;
        if (when >= 0) change(f, trip.readings[i], trip.readings[i + 1], key, when);
      });
      const at = set.rig.pose(f.k, 0, 0, 0, f.release);
      set.rig.duck.pose(at.wi, at.compression, 0, 0, f.wind);
      set.rig.letter.print(age >= 1.94 ? at.print : '', false);
      set.power.set(f.puffs);
      set.keys.set(f);
      observation = { gap: at.gap, corner: at.dry, print: at.print, ml: f.ml };
    } else if (plan.kind === 'mass') {
      observation = lab.show(true, age, 0, 0, plan.test);
    } else {
      observation = lab.show(false, age, choice < 0 ? 0 : plan.ml, plan.prior);
    }
    stage.reframe(frame);
    if (resolve && t === length) { const end = resolve; resolve = undefined; end(); }
  }
  return {
    begin(id: string, last: number) {
      q = bank.find(question => question.id === id)!;
      choice = last;
      t = 4;
      set.clear();
      lab.hide();
      if (q.round === 'gap') {
        set.room.visible = true;
        set.room.scale.setScalar(.73);
        set.rig.show(false, 0, true);
      }
      update(0);
    },
    hide() {
      set.room.scale.setScalar(1);
      lab.hide();
      stage.reframe(view);
      resolve = undefined;
    },
    play(i: number) {
      choice = i;
      t = 0;
      return new Promise<void>(done => { resolve = done; });
    },
    photo() {
      const [x, y, z, h] = q.round === 'gap' ? [3, 18.7, 0, .43]
        : q.round === 'mass' ? [-6, 18.1, 0, .48] : [0, 6.2, 0, .46];
      return stage.nextFrame(canvas => {
        const p = stage.toClient(x, y, z);
        return photograph(canvas, p.x / innerWidth, p.y / innerHeight, h);
      });
    },
    observation() { return q.options[choice]?.observation; },
    get result() { return { choice, trial: q.options[choice]?.trial, ...observation }; },
    update,
  };
}
