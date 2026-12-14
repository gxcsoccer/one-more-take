import * as T from 'three';
import { between, hook, point, type Stock } from '../../../kit/props/bathroom';
import { contactShadow } from '../../../kit/props/track';
import { box, brass, group, hoop, spool } from '../../../kit/props/workshop';
import { bathSet } from './bath';
import { floor, front, project } from './frame';
import { rival, type Frame, type Socket } from './model';
import { jet } from './rack';
import { tidalWave } from './tidal';

function stand(root: T.Group, landing: T.Object3D, site: Socket, x: number) {
  const origin = front({ x, y: 287 }, 19);
  const base = group(root, origin.x, 0, origin.z), deck = group(base, 0, origin.y);
  const spine = group(deck);
  contactShadow(base, 14, 11, 0);
  for (const sign of [-1, 1]) {
    spool(base, 0x0a5355, sign * 3.4, origin.y / 2, 0, .54, origin.y);
    spool(base, brass, sign * 3.4, .72, 0, 1.05, 1.44);
  }
  box(base, brass, 0, .75, 0, 9.91, 1.02, 5.74, .12);
  box(deck, 0x123940, 0, -1.39, 0, 10.56, 1.93, 6.23, .33);
  spool(spine, 0x116559, 0, -.36, 0, 4.29, .74);
  hoop(spine, brass, 0, 0, 0, 4.18, .21).rotation.x = Math.PI / 2;
  const nozzle = jet(root);
  const at = project(point(group(deck, 0, 4.57)));
  const foot = project(point(group(deck, 0, -1.08, 2.47)));
  function support(vessel?: T.Object3D) {
    spine.position.set(0, 0, 0);
    spine.rotation.set(0, 0, 0, 'YXZ');
    if (!vessel) return;
    spine.rotation.set(0, vessel.rotation.y, hook(vessel, 'Pivot').rotation.z, 'YXZ');
    spine.position.copy(between(deck, hook(vessel, 'Enamel')));
  }
  function flow(outlet: T.Object3D, cup: boolean, f: Frame) {
    const a = point(outlet), c = point(landing), b = a.clone().lerp(c, .63);
    b.y = a.y + 1.12;
    nozzle(a, b, c, f.front * .35 + f.reach * .65, f.tail * .35 + f.clear * .65, cup ? .23 : .42);
  }
  function clear() {
    support();
    nozzle(origin, origin, origin, 0, 0, 0);
  }
  return { site, pos: origin, at, foot, support, flow, clear };
}

export function twins(world: T.Group, stock: Stock, main: ReturnType<typeof bathSet>) {
  const root = group(world);
  const extra = bathSet(stock, root, true);
  const wave = tidalWave(root);
  const original = main.pool.root.position.clone();
  const big = floor(294, 411);
  big.x -= main.pool.root.parent!.position.x;
  extra.pool.root.position.copy(floor(807, 411));
  extra.pool.root.scale.setScalar(.717);
  const rests = [stand(root, main.pool.landing, 'left', 89), stand(root, extra.pool.landing, 'right', 599)];
  const slots = rests.map(({ site, at, foot }) => ({ site, at, foot }));
  function setup(on: boolean) {
    root.visible = on;
    main.pool.root.scale.setScalar(on ? .717 : 1);
    main.pool.root.position.copy(on ? big : original);
  }
  function draw(t: number, f?: Frame, ghost?: number) {
    rests.forEach(r => r.clear());
    const s = f?.half;
    const other: Frame | undefined = f && s && {
      ...f, mood: s.ready ? s.mood : '', reading: s.reading, water: s.water, far: s.far, reaction: s.reaction,
    };
    wave(f?.wave ?? 0);
    return extra.dress(t + 1.73, { parts: 8, celsius: rival.start }, ghost, other, 7);
  }
  return { setup, draw, slots, table: (site: Socket) => rests[site === 'left' ? 0 : 1] };
}
