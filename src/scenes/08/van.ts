import * as T from 'three';
import { box, brass, group, oval } from '../../kit/props/workshop';
import { windUpDuck } from '../../kit/props/duck';
import { limit, empty } from '../../sim/van/packing';
import { meshes } from '../../kit/assets';
import type { Loading } from './load';
import { balance, plate, rainCard } from './signs';
import { instruments } from './instruments';
import { ground, lettering, part, pos, v, world, type Hang } from './props';

export const scale = 0.906;
export const origin = v(-0.396883, 0.381, 13.211);
export const pack = v(9.81, 0.02, 44.93),
  cup = v(27.9, 0.012, 47.39),
  foot = v(-17.08, 5.62, 44.5);

export function van(root: T.Object3D, hang: Hang, c: Loading) {
  const redTruck = c.wave > 1,
    suffix = redTruck ? '2' : '1',
    volumes = c.tanks;
  const dock = group(root);
  dock.position.copy(origin);
  dock.scale.setScalar(scale);
  const truck = group(dock);
  const body = hang(truck, 'lorry', 'Road');
  const cab = hang(truck, 'cab', 'Mount', pos(body, 'Cab'));
  const wheels: T.Group[] = [];
  for (const end of ['Front', 'Rear']) {
    const near = pos(body, end + 'Near'),
      far = pos(body, end + 'Far');
    wheels.push(hang(truck, 'tyre', 'Axle', near));
    const back = hang(truck, 'rear-tyre', 'Axle', far);
    back.rotation.y = Math.PI;
    wheels.push(back);
    hang(truck, 'arch', 'Hub', pos(body, end + 'Arch'));
    for (const axle of [near, far]) ground(truck, axle.x, axle.z, 11, 5.7);
  }
  const seat = truck.worldToLocal(world(cab, 'Seat'));
  const duck = windUpDuck(),
    driver = duck.body;
  truck.add(driver);
  driver.position.copy(seat);
  driver.rotation.y = -0.44;
  driver.scale.setScalar(0.772);
  const hat = hang(driver, 'cap', 'Head', v(2.813, 15.391, 0));
  hat.rotation.z = 0.082;
  part(hat, 'Rain').visible = false;
  hang(driver, 'scarf', 'Neck', v(2.15, 8.59, 0));

  const clock = hang(dock, 'clock', 'Dial', v(21.41, 32.588, -8.427));
  clock.scale.setScalar(0.76);
  const sign = hang(dock, 'limit', 'Sign', v(38.63, 21.678, -15.724));
  lettering(sign, 'Limit', limit + ' g');
  ground(dock, 38.63, -15.724, 9, 7);
  const pan = hang(dock, 'scale', 'Deck', v(-1.421, 0, 0.041));
  const weigh = lettering(pan, 'Reading', empty + ' g', '#ffefc7');
  ground(dock, -1, 0, 78, 33);

  const slot = hang(truck, 'locker', 'Centre', pos(body, 'Boot' + suffix));
  if (redTruck) slot.rotation.z = Math.PI;
  for (const id of ['DivideL' + suffix, 'DivideR' + suffix]) hang(truck, 'divider', 'Foot', pos(body, id));
  function tank(tall: boolean) {
    const home = pos(body, (tall ? 'Tall' : 'Low') + suffix);
    const volume = volumes[tall ? 0 : 1];
    const tank = hang(
      truck,
      tall ? (volume.capacity > 200 ? 'high-large' : 'high-small') : volume.capacity > 200 ? 'low-large' : 'low-small',
      'Desk',
      home
    );
    if (volume.capacity === 260 || volume.capacity === 240) {
      tank.scale.z = volume.capacity / 300;
      for (let n = 50; n <= 300; n += 50) {
        const line = part(tank, 'Line' + n);
        line.position.y *= 300 / volume.capacity;
        line.visible = n <= volume.capacity;
      }
    }
    const rails = hang(truck, 'runner', 'Desk', home);
    const span = Math.abs(pos(tank, 'Right').x - pos(tank, 'Left').x);
    const depth = Math.abs(pos(tank, 'Near').z - pos(tank, 'Far').z);
    rails.scale.x = span;
    lettering(tank, 'Capacity', volumes[tall ? 0 : 1].capacity + ' mL');
    const fill = hang(tank, 'fill', 'Base', pos(tank, 'Base'));
    fill.visible = false;
    return { tank, fill, rails, home, span, depth };
  }
  const tanks = [tank(true), tank(false)];
  const lids = c.planning
    ? tanks.map((vessel, i) => {
        const rim = pos(vessel.tank, 'Full');
        const lid = group(vessel.tank, rim.x, rim.y + 0.51, rim.z);
        const { span, depth } = vessel;
        box(lid, brass, 0, 0, 0, span + 1.21, 0.89, depth + 1.08, 0.31);
        box(lid, 0x156862, 0, 0.58, 0, span + 0.81, 0.58, depth + 0.66, 0.23);
        oval(lid, 0xad2821, 0, 1.23, 0, 1.86, 0.91, 1.25);
        const name = plate(lid, v(0, 0.56, depth / 2 + 0.6), 5.74, 2.12, '#11524f', '#fff4d1');
        return { lid, name, rest: lid.position.y, vessel: volumes[i] };
      })
    : [];
  const shelf = hang(truck, 'press', 'ShelfPin', pos(body, 'Air' + suffix));
  const tray = hang(truck, 'slide', 'Foot', truck.worldToLocal(world(shelf, 'Tray')));
  const gauge = hang(tray, 'gauge', 'Zero', pos(tray, 'Gauge'));
  // Mount the measuring stick on the outer rail clear of the funnel.
  gauge.position.x = 9.12;
  part(gauge, 'Small').visible = false;
  const pointerCard = part(gauge, 'Full');
  if (!redTruck) pointerCard.position.x = 3.75;
  const volumeLabel = lettering(gauge, 'Upper', '400 mL');
  gauge.visible = false;
  const door = hang(truck, 'shutter', 'Rail', pos(body, 'Gate'));
  if (redTruck) {
    const paint = meshes(wheels[0])
      .map((m) => m.material as T.Material)
      .find((m) => m.name === 'flame08')!;
    for (const mesh of meshes(truck)) if ((mesh.material as T.Material).name === 'body08') mesh.material = paint;
  }
  const draw = part(door, 'Pull'),
    top = draw.position.y;
  const slats = Array.from({ length: 24 }, (_, i) => {
    const slat = part(door, 'Blade' + (i + 1));
    return { slat, y: slat.position.y };
  });
  function lower(f: number) {
    draw.position.y = top - 18.067 * f;
    kit.pull.position.y = pos(door, 'Grab').y;
    slats.forEach(({ slat, y }, i) => {
      const h = T.MathUtils.clamp(2 + 22 * f - i, 0, 1);
      slat.visible = h > 0;
      slat.scale.y = h;
      slat.position.y = y + ((1 - h) * 18.067) / 44;
    });
  }

  const red = hang(root, 'red-boot', 'HeelPin', foot),
    copper = hang(root, 'copper-boot', 'HeelPin');
  red.rotation.z = -Math.PI / 2;
  copper.visible = false;
  const bag = hang(root, 'air-bag', 'Free', pack);
  const jug = hang(root, 'jug', 'Stand', cup);
  shelf.visible = tray.visible = !c.planning;
  const balancePan = balance(root);
  const kit = instruments(pan, sign, tray, bag, door, cab);
  lower(0);
  const water = hang(jug, 'water', 'Floor', pos(jug, 'Bottom'));
  const labels = [150, 200, 250, 300].map((n) => {
    const label = hang(jug, 'slip', 'Pin', pos(jug, 'Read' + n));
    lettering(label, 'Print', n + ' mL');
    label.visible = false;
    return label;
  });
  const spills = hang(root, 'splash', 'Ground');
  spills.visible = false;
  const jet = hang(root, 'jet', 'Start');
  jet.visible = false;
  const shadows = [red, copper, bag, jug].map((o, i) =>
    ground(root, o.position.x, o.position.z, i === 2 ? 18 : i === 3 ? 10 : 16, 9)
  );
  return {
    dock,
    kit,
    lids,
    balancePan,
    receipt: c.lesson ? rainCard(root) : undefined,
    volumeLabel,
    pointerCard,
    truck,
    cab,
    clock,
    sign,
    pan,
    weigh,
    slot,
    wheels,
    tanks,
    shelf,
    tray,
    gauge,
    door,
    lower,
    driver,
    key: duck.key,
    hat,
    seat,
    red,
    copper,
    bag,
    jug,
    water,
    labels,
    spills,
    jet,
    shadows,
  };
}
export type Lorry = ReturnType<typeof van>;
