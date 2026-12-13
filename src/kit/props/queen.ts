import * as THREE from 'three';
import { start, support, type Liner, type Load, type Station } from '../../sim/ice';
import { hook, mount, point } from './rig';
import { glass, tally, thermometer, type Stock } from './palace';
import { contactShadow } from './track';
import { glow, group, hoop, put } from './workshop';

export interface Passenger extends Load {
  contact: Station | null;
  distance: number; liner: Liner; stamp: number; lift: number; fallen: boolean;
  covered: boolean; hideReading: boolean;
}

export function royalCar(parent: THREE.Group, stock: Stock) {
  const car = group(parent);
  contactShadow(car, 45, 26, 0);
  const frame = mount(car, stock('carriage'), 'Travel');
  const wheels = ['LNear', 'RNear', 'LFar', 'RFar'].map(name => {
    const wheel = hook(frame, 'Wheel' + name), rest = wheel.quaternion.clone();
    return (dx: number) => {
      wheel.quaternion.copy(rest);
      wheel.rotateZ((name.endsWith('Near') ? -dx : dx) / 2.165);
    };
  });
  const seat = hook(frame, 'Liner', 0, 2.006);
  const steel = mount(seat, stock('liner-steel'), 'Sole'), wood = mount(seat, stock('liner-wood'), 'Sole');
  const shutter = hook(frame, 'Shutter');
  const tray = mount(hook(frame, 'Deck', 0, 8.037), stock('tray'), 'Deck');
  const read = thermometer(tray);
  const lid = mount(hook(tray, 'GlassSeat', 0, 3.67), stock('cloche'), 'Lid');
  const dome = hook(lid, 'Dome'), veil = mount(car, stock('veil'), 'Trolley');
  const stamp = mount(group(car, 7.321, 6.618, 8.857), stock('stamp'), 'Pin');
  const stand = hook(tray, 'Sculpture', -.31, 3.504), queen = mount(stand, stock('queen'), 'Soles', 1.108);
  queen.rotation.y = -.236;
  contactShadow(group(stand), 22, 12, .83);
  const pivot = hook(queen, 'CrownPivot', 2.6, 12.3), crown = put(pivot, stock('crown'), 0, 2.77, 0);
  crown.scale.setScalar(.946);
  const ice = hook(queen, 'FrontIce'), neck = hook(queen, 'Bow');
  const eyes = ['GazeNear', 'GazeFar'].map(name => hook(queen, name));
  const bill = hook(queen, 'Bill'), drop = hook(bill, 'Drop'), tip = drop.position.clone();
  const pools = put(car, stock('puddle'), -.31, 8.557, 0);
  pools.rotation.y = queen.rotation.y;
  pools.scale.copy(queen.scale);
  const toe = hook(pools, 'Toe'), heel = hook(pools, 'Heel'), runoff = hook(pools, 'Runoff');
  const chip = hook(pools, 'LastChip');
  const gag = group(car, .338, 8.571, 0);
  gag.rotation.y = -.152;
  const last = put(gag, bill.clone(), 2.081, .997, .327);
  hook(last, 'Drop').visible = false;
  last.rotation.set(0, -.296, .029);
  last.scale.setScalar(1.547);
  const hat = put(gag, crown.clone(), 0, 1.571, 0);
  hat.rotation.set(.042, .281, .137);
  hat.scale.setScalar(1.249);
  glass(lid, 8);
  for (const prop of [queen, pools, gag]) glass(prop, 3);

  const blue = glow(car, 0x7adbff, 0, 8.65, 8.2, 33);
  blue.scale.y = 6.6;
  const water = new THREE.MeshBasicMaterial({ color: 0x7ccfe1, transparent: true, depthWrite: false });
  const ripple = hoop(stand, water, 0, .14, 0, 1, .065);
  ripple.rotation.x = -Math.PI / 2;
  const falling = new THREE.Vector3();
  let previous: Liner = 'steel', snap = -1, cycle = .15;
  function pose(f: Passenger, time: number, dt: number) {
    blue.visible = !f.covered && f.tray < 16;
    blue.material.opacity = Math.min(.86, Math.max(0, (16 - f.tray) / 8));
    if (previous !== f.liner) { previous = f.liner; snap = time; }
    const active = f.liner === 'steel' ? steel : wood;
    active.position.z = f.contact || f.lift ? 0 : 7.5 * Math.max(0, 1 - (time - snap) / .23) ** 2;
    // Nothing under the velvet, even a shadow, can signal a change.
    shutter.visible = veil.visible = f.covered;
    dome.visible = !f.covered;
    lid.position.y = f.covered ? 0 : f.lift * 34;
    read(f.hideReading ? undefined : f.covered ? start.tray : f.tray);
    ripple.visible = false;
    for (const roll of wheels) roll(f.distance);
    steel.visible = !f.covered && f.liner === 'steel';
    wood.visible = !f.covered && f.liner === 'wood';
    stamp.visible = !f.covered && f.stamp >= 0;
    if (stamp.visible) tally(stamp, f.stamp);
    queen.visible = !f.covered && !f.fallen;
    chip.visible = gag.visible = !f.covered && f.fallen;
    pools.visible = !f.covered && f.melt > 0;
    if (f.covered) return;

    // The crown remembers all past melting. Cooling can slow the tilt but
    // never straighten it. Within the dome the queen can only bow.
    const tilt = Math.min(1, f.melt / support);
    ice.scale.y = 1 - .444 * tilt;
    neck.rotation.z = -.127 * tilt;
    pivot.rotation.z = -.031 - .281 * tilt;
    for (const eye of eyes) eye.position.y = .321 - .546 * tilt;
    const wet = Math.sqrt(tilt);
    for (const axis of ['x', 'z'] as const) {
      toe.scale[axis] = Math.min(1, .276 + wet);
      heel.scale[axis] = Math.max(.001, wet - .082);
      runoff.scale[axis] = Math.max(.001, wet);
    }
    const fast = f.contact === 38 && f.liner === 'steel';
    cycle = (cycle + dt * (fast ? 2.53 : Math.max(.32, (f.tray - 9) / 8))) % 1;
    const fall = Math.max(0, (cycle - .65) / .35);
    drop.visible = f.tray > 11 && f.melt > 0 && queen.visible;
    if (!drop.visible) return;
    // Gravity is vertical in tray space even when the duck bows.
    stand.worldToLocal(bill.localToWorld(falling.copy(tip)));
    ripple.position.set(falling.x, .16, falling.z);
    ripple.visible = cycle < .35;
    water.opacity = .84 * (1 - Math.min(1, cycle / .35));
    ripple.scale.setScalar(.24 + 3.2 * cycle);
    falling.y *= 1 - fall ** 2;
    drop.position.copy(bill.worldToLocal(stand.localToWorld(falling)));
    const size = (fast ? 1.33 : 1) * (.48 + Math.min(1, cycle / .48) * .95);
    drop.scale.setScalar(Math.min(size, (1 - fall) * 6.84));
  }
  function measure() {
    const block = steel.visible ? steel : wood.visible ? wood : null;
    return {
      plate: steel.visible ? 'steel' : wood.visible ? 'wood' : null,
      sole: block ? point(hook(block, 'Sole')).toArray() : null,
      covered: veil.visible && shutter.visible && !dome.visible,
      drip: queen.visible && drop.visible,
      tilt: queen.visible ? pivot.rotation.z : null, puddle: pools.visible ? runoff.scale.x : 0,
      crown: queen.visible, bill: gag.visible, stamped: stamp.visible,
    };
  }
  return { car, seat, pose, measure };
}
