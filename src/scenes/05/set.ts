import type { Stage } from '../../kit/stage';
import { ease } from '../../kit/stage';
import { Clapper } from '../../kit/props/clapper';
import { hook, mount, tint } from '../../kit/props/rig';
import { palace, tally, thermometer, type Stock } from '../../kit/props/palace';
import { royalCar, type Passenger } from '../../kit/props/queen';
import { contactShadow } from '../../kit/props/track';
import { grate } from '../../kit/props/grate';
import { group, put } from '../../kit/props/workshop';
import type { Liner, Pair, Station } from '../../sim/ice';
import type { Save } from './progress';
import { bench, screen } from './bench';
import { race, ready } from './rules';

export const view = (aspect: number) => ({
  pos: { x: 5, y: 80, z: 218 }, centreY: 8.11,
  width: Math.max(83.2, 62.4 * aspect), height: Math.max(62.4, 83.2 / aspect),
});

const origin = -.119879, gap = 26.16;
const xOf = (i: number) => origin + (i ? gap : -gap);
function station(parent: ReturnType<typeof group>, stock: Stock, index: number) {
  const bank = group(parent, xOf(index), 0, 14.326);
  const shell = stock('station');
  bank.add(shell);
  const pad = mount(hook(shell, 'Siding'), stock('platform'), 'Street');
  const read = thermometer(shell, 'StationReadout');
  const paint = tint(shell, 'StationPaint', 0), metal = tint(shell, 'TubeMetal', 0);
  const dew = hook(shell, 'Dew'), wet = hook(pad, 'PadDew');
  tally(shell, index);
  contactShadow(bank, 30, 17, -14);
  return (temperature: Station, hidden: boolean, carpet: boolean, drift: number) => {
    bank.visible = !carpet;
    if (carpet) return;
    read(temperature);
    const cold = temperature === 4;
    paint.color.setHex(hidden ? 0x0e6559 : cold ? 0x116297 : 0xbd1516);
    metal.color.setHex(hidden ? 0xffb359 : cold ? 0xe2f4ff : 0xff8945);
    pad.position.x = drift;
    dew.visible = cold && !hidden;
    wet.visible = dew.visible && Math.abs(xOf(index) + drift) > 24;
  };
}

function panel(stage: Stage, parent: ReturnType<typeof group>, stock: Stock, index?: number) {
  const single = index === undefined;
  const desk = put(parent, stock('console'), single ? -2.536922 : index ? 13.180068 : -11.385572, 0, single ? 39.621 : 39.12);
  hook(desk, 'Tally').visible = !single;
  if (!single) {
    desk.scale.x = 17.122 / 24.77;
    hook(desk, 'Rake').scale.y = .872;
    tally(desk, index);
  }
  contactShadow(desk, 42, 13, 0);
  const samples = ['L', 'R'].map(side => {
    const slot = hook(desk, 'Slot' + side, side === 'L' ? -5.786 : 5.786, 3.09, 1.061);
    const block = group(slot);
    const check = hook(desk, 'Selected' + side);
    const steel = stock('liner-steel'), wood = stock('liner-wood');
    block.add(steel, wood);
    block.rotation.x = Math.PI / 2;
    block.scale.set(10.756 / 12.772, 1.822 / 3.159, 5.18 / 12.3);
    const centre = group(block, 0, 3.159);
    return (material: Liner, chosen: boolean, cue: boolean, dt: number) => {
      steel.visible = material === 'steel';
      wood.visible = !steel.visible;
      check.visible = !single && chosen;
      block.position.z = ease(block.position.z, chosen ? .117 : cue ? 1.548 : .383, dt, 15);
      return { ...screen(stage, centre), material, index };
    };
  });
  return (visible: boolean, selected: Liner | null, swap: boolean, cue: boolean, dt: number) => {
    desk.visible = visible;
    return visible ? samples.map((sample, i) => {
      const mat = Boolean(i) !== swap ? 'wood' : 'steel';
      return sample(mat, mat === selected, cue && mat === 'wood', dt);
    }) : [];
  };
}

function crossing(aspect: number) {
  return { pos: { x: 1, y: 90, z: 189 }, centreY: 8.11,
    width: Math.max(72, 54 * aspect), height: Math.max(54, 72 / aspect) };
}

function close(aspect: number) {
  return { pos: { x: 47, y: 43, z: 174 }, centreX: -4.4, centreY: 7.83,
    width: Math.max(43, 32.25 * aspect), height: Math.max(32.25, 43 / aspect) };
}

export interface Frame extends Passenger {
  brake: boolean; replay?: boolean;
  plan?: { liners: Pair<Liner | null>; reverse: Pair<boolean>; ready: boolean };
  stations: Pair<Station>; carpet: boolean; cue: boolean; lever: number;
  lamps: number; carX: number;
}

export async function buildSet(stage: Stage, action: () => string) {
  const board = new Clapper(stage, { x: -25.1, z: 40.403, turn: .178, rest: .487, ready: .54 }, action);
  const [{ stock, carpet }] = await Promise.all([palace(stage), board.dress()]);
  board.paint('');
  let current = view;
  const train = group(stage.scene);
  const table = bench(stage, stock);
  const track = group(train, 0, 0, 14.326);
  const rails = [-1, 0, 1].map(i => put(track, stock('rail'), i * 115, 0, 0));
  const banks = [station(train, stock, 0), station(train, stock, 1)];
  const signal = mount(group(train, 26.261, 30.061, 14), stock('signal'), 'Centre');
  const lights = [1, 2, 3].map(n => hook(signal, 'Lamp' + n));
  const rider = royalCar(track, stock);
  const heat = grate(track);
  const solo = panel(stage, train, stock), pair = [panel(stage, train, stock, 0), panel(stage, train, stock, 1)];
  const brake = put(train, stock('brake'), 15.578864, 0, 38.39);
  contactShadow(brake, 13, 10, 0);
  const handle = hook(brake, 'Lever'), ball = hook(brake, 'StopBall');
  let labelled = false;
  const grips = { bench: table.grips, board: board.grip, samples: [] as ReturnType<typeof solo>, lever: screen(stage, ball), seat: screen(stage, rider.seat) };

  function slate(dt: number, t: number, show: boolean, upright: boolean, enabled: boolean) {
    if (labelled !== upright) {
      labelled = upright;
      board.paint(labelled ? action() : '');
    }
    board.update(dt, t, show, enabled);
    grips.board = board.lay(upright ? .176 : Math.PI / 2);
  }
  function rehearse(s: Save, t: number, age: number, dt: number) {
    train.visible = carpet.visible = false;
    table.root.visible = true;
    if (current !== view) { stage.reframe(view); current = view; }
    table.dress(s, t, age);
    board.place(-25.1, 47.3);
    slate(dt, t, s.done === race, true, ready(s));
    grips.samples = [];
  }
  function dress(f: Frame, t: number, dt: number) {
    train.visible = true;
    table.root.visible = false;
    const insert = !!f.contact && !f.covered;
    const lens = f.fallen && !f.covered ? close : insert ? crossing : view;
    if (current !== lens) { stage.reframe(lens); current = lens; }
    const drift = f.carX - f.distance;
    const scroll = drift - 115 * Math.round(drift / 115);
    rails.forEach((rail, i) => { rail.position.x = (i - 1) * 115 + scroll; });
    const active = f.stations[0] === f.contact ? 0 : 1;
    banks.forEach((bank, i) => bank(f.stations[i], f.covered, f.carpet || (insert && active !== i), drift));
    heat(insert ? f.contact : null, f.liner, f.carX + origin, xOf(active) + drift, t);
    carpet.visible = f.carpet;
    track.position.y = f.carpet ? .048 : 0;
    signal.visible = !f.carpet && !insert;
    lights.forEach((o, i) => { o.visible = !f.covered && i < f.lamps; });
    rider.car.position.x = origin + f.carX;
    rider.pose(f, t, dt);
    grips.seat = screen(stage, rider.seat);
    const { plan } = f;
    const hands = !f.carpet && !insert && !f.replay;
    grips.samples = solo(hands && !plan, f.liner, false, f.cue, dt);
    pair.forEach((pad, i) => grips.samples.push(...pad(!!plan && hands, plan?.liners[i] ?? null,
      !!plan?.reverse[i], false, dt)));
    brake.visible = hands && f.brake;
    brake.position.set(plan ? .929 : 15.579, 0, plan ? 40.5 : 38.39);
    handle.rotation.z = ease(handle.rotation.z, f.lever * .333, dt, 17);
    grips.lever = screen(stage, ball);
    board.place(-25.1, 40.403);
    slate(dt, t, brake.visible, !!plan, !!plan?.ready);
  }
  function measure() {
    if (!train.visible) return null;
    return { ...rider.measure(), x: rider.car.position.x, lever: brake.visible ? handle.rotation.z : null,
      lamps: signal.visible ? lights.filter(lamp => lamp.visible).length : 0 };
  }
  function clear() {
    train.visible = table.root.visible = carpet.visible = false;
    board.update(0, 0, false, false);
    current = view;
  }
  return { stock, dress, rehearse, board, grips, clear, measure, label() { board.paint(labelled ? action() : ''); } };
}
