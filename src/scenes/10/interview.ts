import { photograph } from '../../kit/album';
import { reporters } from '../../kit/props/reporters';
import type { Stage } from '../../kit/stage';
import { dt } from '../../sim/body';
import type { Play } from './meal';
import { loupe } from './loupe';
import { bit, bite, remnant } from './food';
import { joint, type Load, v } from './props';
import { bank, choices } from './questions';
import { Trial } from './trial';

export function interviewSet(stage: Stage, load: Load, sound: Play) {
  const reporter = reporters(stage, 19.7, 7);
  const insert = loupe(stage, load, v(-16.5, 0, 21.8), 1.27);
  // The question opens on the material from the last take. Identifying
  // the organ is up to the child. Selecting one swaps in its working set.
  const samples = bank.map(() => joint(insert.source, v(0, 0, 2.15)));
  const lump = bite(samples[0], load);
  lump.draw(4, 4, 0);
  lump.base.scale.setScalar(3.4);
  const gold = [
    [-3.5, 0.6],
    [0.3, 2.6],
    [3.57, 0.21],
    [-0.48, -2.18],
  ].map(([x, y], i) => {
    const dot = bit(samples[1], load, 'grain');
    dot.position.set(x, y, 0.38);
    dot.scale.setScalar(1.53 + 0.13 * (i % 2));
    return dot;
  });
  const wet = remnant(samples[2], load);
  wet.draw(0, 0);
  wet.food.scale.setScalar(2.43);
  let n = 0,
    carry = 0;
  let trial: Trial | undefined;
  let resolve: (() => void) | undefined;
  function settle() {
    const done = resolve;
    resolve = undefined;
    done?.();
  }
  function choose(index: number, listen: boolean) {
    settle();
    carry = 0;
    const t = new Trial(choices[n][index], listen ? sound : undefined);
    samples.forEach((p) => {
      p.visible = false;
    });
    trial = t;
    t.start();
    return t;
  }
  return {
    reporter,
    begin(id: string, lastChoice: number) {
      settle();
      n = bank.findIndex((q) => q.id === id);
      trial = undefined;
      insert.base.visible = insert.shade.visible = true;
      insert.blank();
      samples.forEach((p, i) => {
        p.visible = n === i;
      });
      if (lastChoice >= 0) {
        const t = choose(lastChoice, false);
        // Restore the pose of the previous choice without a second grade.
        for (let i = 0; i < 6 / dt && !t.finished; i++) t.step();
        insert.draw(t.film);
      }
    },
    play(index: number) {
      choose(index, true);
      sound('swish');
      return new Promise<void>((done) => {
        resolve = done;
      });
    },
    step(at: number, delta: number) {
      reporter.update(at);
      if (!trial) {
        samples[n].rotation.z = 0.097 * Math.sin(at * 1.43);
        gold.forEach((g, i) => {
          g.rotation.y = at * 0.93 + i;
        });
        return;
      }
      carry += delta;
      while (carry >= dt) {
        trial.step();
        carry -= dt;
      }
      insert.draw(trial.film);
      if (trial.finished) settle();
    },
    hide() {
      settle();
      trial = undefined;
      reporter.hide();
      insert.base.visible = insert.shade.visible = false;
    },
    get sample() {
      if (!trial) return;
      const m = trial.film.food;
      return {
        part: trial.part,
        age: trial.age,
        down: m.down,
        chews: m.eaten,
        mixed: m.stomach.progress,
        gold: m.small?.count,
        blue: m.large?.count,
        finished: trial.finished,
      };
    },
    photo() {
      return stage.nextFrame((canvas) => {
        const p = insert.pixel();
        const r = insert.pixel(10.97).x - p.x;
        return photograph(canvas, p.x / innerWidth, p.y / innerHeight, (2 * r) / innerHeight);
      });
    },
  };
}
