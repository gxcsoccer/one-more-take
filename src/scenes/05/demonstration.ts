import { photograph } from '../../kit/album';
import { grate } from '../../kit/props/grate';
import { relayTrays, runner } from '../../kit/props/iceBench';
import { thermometer, type Stock } from '../../kit/props/palace';
import { royalCar } from '../../kit/props/queen';
import { hook, mount, tint } from '../../kit/props/rig';
import { box, brass, group, put } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { couple, melted, start, visit } from '../../sim/ice';
import { screen } from './bench';
import { word } from './hud';
import type { Experiment } from './questions';
import { view } from './set';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const pressView = (aspect: number) => {
  const { width, height, pos } = view(aspect);
  return { pos, width, height, centreX: width * .223 - 14.97, centreY: 3.81 };
};

/** Test the exact answer on the same models and heat equations as the ride.
 * Keep the child's arrows or changed conditions in view through the verdict. */
export function demonstration(stage: Stage, stock: Stock, bank: Experiment[]) {
  const set = group(stage.scene, -14, 0, 0);
  const pair = group(set), bench = group(set, 0, 0, 12.35), train = group(set, 0, 0, 13.76);
  pair.scale.setScalar(.61);
  const trays = relayTrays(pair, stock, false);
  const left = runner(bench, stock, 'wood'), timber = runner(bench, stock, 'wood'), iron = runner(bench, stock, 'steel');
  left.root.position.set(-7.91, 6.41, 0);
  box(bench, 0x972b1a, 0, 2.94, 0, 31.74, 5.88, 15.36, .39);
  box(bench, brass, 0, 6, 0, 32.26, .82, 15.51, .22);
  box(bench, brass, 0, .42, 0, 32.26, .84, 15.51, .24);
  const car = royalCar(train, stock);
  train.scale.setScalar(.798);
  const rail = stock('rail');
  rail.scale.x = .69;
  train.add(rail);
  const sign = put(train, stock('station'), 17.23, 0, 0);
  const pad = mount(train, stock('platform'), 'Street');
  const read = thermometer(sign, 'StationReadout');
  hook(sign, 'Tally').visible = hook(pad, 'PadDew').visible = false;
  const paint = tint(sign, 'StationPaint', 0), metal = tint(sign, 'TubeMetal', 0), bars = tint(pad, 'TubeMetal', 0);
  const heat = grate(train);
  const centre = { trays: group(pair, 0, 11, 20), compare: group(bench, 0, 8.8), ride: group(train, .21, 15) };
  let q: Experiment, choice = -1, clock = 0, resolve: (() => void) | undefined;
  function update(dt: number, time: number) {
    const chosen = q.options[choice]?.trial;
    const trial = chosen ?? q.options[0].trial;
    const pass = trial.kind === 'ride' && !trial.leg.stop;
    clock = clamp(clock + dt / (pass ? 1.72 : 3.24));
    const u = chosen ? clock : 0;
    pair.visible = trial.kind === 'trays';
    bench.visible = trial.kind === 'compare';
    train.visible = trial.kind === 'ride';
    if (trial.kind === 'trays') {
      trays.pose(couple(trial.hotLeft, clamp((u - .16) / .84)), chosen ? trial.arrows : [null, null], clamp(u / .16));
    } else if (trial.kind === 'compare') {
      const metal = !!chosen && trial.metal;
      const second = metal ? iron : timber;
      iron.root.visible = metal;
      timber.root.visible = !!chosen && !metal;
      const delay = trial.delay ? .49 : 0;
      second.root.position.set(7.91, 6.41 + 6.65 * clamp((delay - u) / .12), 0);
      second.label.sign.position.y = -2.84 - (second.root.position.y - 6.41);
      const mass = chosen && trial.small ? .34 : 1;
      left.melt(melted('wood', u * 4.5), time);
      second.melt(melted(metal ? 'steel' : 'wood', Math.max(0, u - delay) * 4.5, 38, mass), time, mass);
      left.label.write(word('material.wood'));
      second.label.write(word(metal ? 'material.steel' : 'material.wood'));
    } else {
      const { leg } = trial;
      const cold = leg.station === 4;
      const travel = pass ? u * 2 - 1 : -(Math.max(0, 1 - u / .29) ** 2);
      const dx = -6.91 + (chosen ? travel * 3.15 : 0);
      car.car.position.x = dx;
      pad.position.x = dx - 16.656 * travel;
      sign.visible = pad.visible = !!chosen;
      read(leg.station);
      hook(sign, 'Dew').visible = cold;
      paint.color.setHex(cold ? 0x116297 : 0xbd1516);
      bars.color.setHex(cold ? 0xe2f4ff : 0xff8945);
      metal.color.copy(bars.color);
      heat(chosen ? leg.station : null, leg.liner, dx, pad.position.x, time);
      car.pose({ ...visit(start, leg, u), liner: chosen ? leg.liner : 'steel', contact: chosen ? leg.station : null,
        distance: 16.656 * travel, stamp: -1, lift: 0, fallen: false, covered: false, hideReading: false }, time, dt);
    }
    if (clock === 1 && resolve) { const done = resolve; resolve = undefined; done(); }
  }
  return {
    begin(id: string, last: number) {
      q = bank.find(item => item.id === id)!;
      set.visible = true;
      choice = last;
      clock = 1;
      stage.reframe(pressView);
      update(0, 0);
    },
    hide() { set.visible = false; resolve = undefined; },
    play(index: number) {
      choice = index;
      clock = 0;
      return new Promise<void>(done => { resolve = done; });
    },
    photo() {
      const { kind } = q.options[choice].trial;
      return stage.nextFrame(canvas => {
        const focus = screen(stage, centre[kind]);
        return photograph(canvas, focus.x / innerWidth, focus.y / innerHeight,
          kind === 'trays' ? .582 : kind === 'compare' ? .462 : .624);
      });
    },
    observation() { return q.options[choice]?.observation; },
    get result() { return { choice, trial: q.options[choice]?.trial, clock }; },
    update,
  };
}
