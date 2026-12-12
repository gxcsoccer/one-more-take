import { between, hook, point, type Stock } from '../../kit/props/bathroom';
import { recorder } from '../../kit/props/recorder';
import { stations, thermometer } from '../../kit/props/thermometer';
import { cast, tub } from '../../kit/props/tub';
import { jug } from '../../kit/props/vessels';
import { box, brass, group } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { bath, clamp01, degrees, dispense, sensor, watch } from '../../sim/heat';
import { series, type Experiment } from './questions';
import { capacity, cool, final, finish, hot, lift, movement, pull, sources, type Take } from './rules';
import { view, type buildSet } from './set';

export const pressView = (aspect: number) => {
  const height = Math.max(61, 100 / aspect);
  return { ...view(aspect), width: height * aspect, height, centreY: 1.8 };
};

function pair(stage: Stage, stock: Stock, index: number) {
  const root = group(stage.scene), water = bath(35);
  const pool = tub(stock, root), actors = cast(stock, pool.water);
  const trunk = stock('trunk');
  root.add(trunk);
  trunk.position.set(-18.74342, 0, 23.15);
  if (!trunk.children.length) box(trunk, 0x135456, 0, 2.16, 0, 24, 4.32, 14.14, .4);
  const jugs = { cup: jug(stock, root, pool.landing, 'cup'), pitcher: jug(stock, root, pool.landing, 'pitcher') };
  jugs.cup.park(between(root, hook(trunk, 'CupSeat', -7.144, 4.32, 3.017)));
  jugs.pitcher.park(between(root, hook(trunk, 'PitcherSeat', 4.374, 4.32, -1.376)));
  const setup: Take = { done: final, rehearsal: 2, attempt: 0, station: -1, pours: [] };
  const trials = { cup: lift(setup, 'cup'), pitcher: lift(setup, 'pitcher') };
  pull(trials.cup, 1);
  pull(trials.pitcher, 6);
  pool.hub.scale.setScalar(1.29);
  const result = { temperature: 35, hat: false, count: 0, spout: false };
  return {
    root, result,
    run(big: boolean, choice: number, clock: number, time: number) {
      const kind = big ? 'pitcher' : 'cup', trial = trials[kind];
      jugs.cup.root.visible = !big;
      jugs.pitcher.root.visible = big;
      trial.age = Math.max(0, clock - .58);
      const flow = watch(water, trial.pour, trial.age), motion = movement(trial);
      const hat = choice === index || choice === 2 || choice === 3;
      pool.fill(flow.parts);
      pool.dial(flow.celsius, choice === 3 ? 35 : null, choice === 3 ? 35 : null);
      actors.act(time, '', 0, 0, false, false, hat);
      if (hat) actors.cap.position.y += 16 * (1 - clamp01(clock / .49));
      jugs[kind].pose(time, hot, capacity[kind] - dispense(trial.pour, trial.age), motion);
      Object.assign(result, { temperature: degrees(flow), hat, count: flow.parts - 12, spout: motion.front > motion.tail });
    },
    duration: finish(trials.pitcher) + .96,
  };
}

export function demonstration(stage: Stage, set: Awaited<ReturnType<typeof buildSet>>, questions: Experiment[]) {
  const { stock } = set, pairings = [pair(stage, stock, 0), pair(stage, stock, 1)];
  const bench = group(stage.scene), sourcesRig = stations(stock, bench), meter = thermometer(stock, bench);
  const chart = recorder(stock, bench);
  const leg = box(bench, brass, 7, 8, 0, .89, 16, 1.34, .25);
  const foot = box(bench, 0x134948, 7, .53, 0, 12, 1.06, 6.3, .28);
  chart.root.position.set(7, 16.9, 1.3);
  chart.root.rotation.x = -.23;
  chart.root.scale.setScalar(3.22);
  const pad = sourcesRig.pans[1];
  let q: Experiment, index = -1, clock = 0, resolve: (() => void) | undefined;
  let reading = 0;
  function layout() {
    const { width, pos } = pressView(stage.camera.aspect);
    const scale = Math.min(.435, width * .00428);
    pairings.forEach(({ root }, i) => {
      root.scale.setScalar(scale);
      const x = width * (-.346 + .267 * i);
      root.position.set(x + (pos.x - x) * 18 / pos.z + 1.62 * scale, 0, 18 - 22 * scale);
    });
    const x = -.206 * width;
    bench.position.set(x + (pos.x - x) * 20 / pos.z, 0, 20);
  }
  function hide() {
    bench.visible = false;
    pairings.forEach(p => { p.root.visible = false; });
  }
  function update(dt: number, time: number) {
    clock += dt;
    layout();
    const trial = q.trial, choice = q.options[index]?.value ?? -1;
    const elapsed = index < 0 ? 0 : clock;
    bench.visible = trial.type !== 'amount';
    for (const [i, p] of pairings.entries()) {
      p.root.visible = trial.type === 'amount';
      if (p.root.visible && trial.type === 'amount') p.run(trial.jug === i, choice, elapsed, time);
    }
    if (trial.type !== 'amount') {
      const record = trial.type === 'reading', pan = choice === 3 || choice < 0 ? 1 : choice;
      chart.root.visible = foot.visible = leg.visible = record;
      sourcesRig.root.scale.setScalar(record ? 1.33 : 1.06);
      sourcesRig.root.position.set(record ? -14.86 : 0, 0, 0);
      sourcesRig.pans.forEach(({ base, label }, i) => {
        base.visible = !record || i === 1;
        label(record ? i === 1 && choice >= 0 ? choice : null : index < 0 ? null : cool);
      });
      if (record) {
        sourcesRig.heat(-1, time);
        const ticks = series(trial.initial, trial.water);
        chart.paint(ticks, choice, Math.min(4, elapsed));
        reading = sensor(trial.initial, trial.water, elapsed);
        meter.show(between(bench, pad.dip), reading);
      } else {
        const hotPan = sources.indexOf(trial.active);
        sourcesRig.heat(hotPan, time);
        const picked = sourcesRig.pans[pan];
        reading = sensor(cool, hotPan === pan ? hot : cool, elapsed - .35);
        const pos = between(bench, picked.dip);
        pos.y += 7 * (1 - clamp01(elapsed / .35));
        if (choice === 3) {
          // Test the thermometer itself by moving it between two unheated pans.
          const move = clamp01((elapsed - 1.48) / 1.21);
          const other = sourcesRig.pans[hotPan === 0 ? 2 : 0];
          pos.lerp(between(bench, other.dip), move);
          pos.y += 9 * Math.sin(Math.PI * move);
        }
        meter.show(index < 0 ? null : pos, reading);
        if (index >= 0) picked.label(reading);
        if (elapsed > (choice === 3 ? 3.79 : 2.75)) sourcesRig.pans[hotPan].label(hot);
      }
    }
    const duration = trial.type === 'amount' ? pairings[0].duration : trial.type === 'reading' ? 4.42 : choice === 3 ? 4.36 : 3.22;
    if (resolve && clock >= duration) { resolve(); resolve = undefined; }
  }
  return {
    hide, update,
    begin(id: string, lastChoice: number) {
      set.world.visible = false;
      set.board.update(0, 0, false, false);
      q = questions.find(item => item.id === id)!;
      index = lastChoice;
      clock = 10;
    },
    play(i: number) {
      index = i;
      clock = 0;
      return new Promise<void>(done => { resolve = done; });
    },
    observation() { return q.options[index]?.observation; },
    get result() {
      return { choice: index, pair: pairings.map(p => p.result), reading, probe: point(meter.root), clock };
    },
  };
}
