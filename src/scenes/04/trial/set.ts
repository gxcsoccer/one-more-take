import * as THREE from 'three';
import type { Stage } from '../../../kit/stage';
import { bathroom, between, hook, point, tint } from '../../../kit/props/bathroom';
import { thermometer } from '../../../kit/props/thermometer';
import { contactShadow } from '../../../kit/props/track';
import { jug } from '../../../kit/props/vessels';
import { brass, box, glow, group, hoop, spool } from '../../../kit/props/workshop';
import { bathSet } from './bath';
import { floor, front, project } from './frame';
import { sources } from './sources';
import { parts, start, tray, type Board, type Frame, type Item, type Place, type Point, type Prop } from './model';

export interface Grip { prop: Prop; at: Point; top: Point; foot: Point; w: number; h: number }
export interface Target { site: Place; at: Point }
export interface Drag { prop: Prop; at: Point }

const deck = new THREE.Vector3(-17.37, 15.36, 21.132);
function cradle(stock: Awaited<ReturnType<typeof bathroom>>, rig: THREE.Group) {
  const pedestal = stock('stand');
  rig.add(pedestal);
  pedestal.position.set(deck.x, 0, deck.z);
  for (const name of ['FarFork', 'NearFork', 'CaseHandle']) hook(pedestal, name).visible = false;
  if (!pedestal.children.length) box(pedestal, 0x225355, 0, 6.5, 0, 13.5, 13, 13.25, .42);
  contactShadow(pedestal, 22, 17, 0);
  const base = group(pedestal, 0, 13.1);
  spool(base, brass, 0, .58, 0, 4.8, 1.15);
  const tray = group(base, 0, 1.76);
  spool(tray, 0x154b54, 0, 0, 0, 6.21, .92);
  hoop(tray, brass, 0, .44, 0, 5.55, .23).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const pivot = group(base, 0, 2.51, side * 5.86);
    box(pivot, brass, 0, -.82, 0, 2.44, 4.35, .81, .36);
    spool(pivot, 0x633716, 0, .42, side * .53, .94, .64).rotation.x = Math.PI / 2;
    spool(pivot, brass, 0, .42, side * .89, .56, .17).rotation.x = Math.PI / 2;
  }
  const light = glow(tray, 0x65ffe3, 0, 1.6, 0, 19.7);
  light.scale.y = 6.7;
  // The cup has to travel farther than the long-spouted jug. Keep
  // the deck against the base of the enamel through the entire arc.
  const piston = group(base, 0, .52);
  spool(piston, brass, 0, .5, 0, 1.07, 1);
  spool(piston, 0x184c4b, 0, .22, 0, 1.27, .44);
  const pin = group(tray, 0, -.51);
  const vertical = new THREE.Vector3(0, 1, 0);
  function support(pot?: THREE.Object3D) {
    tray.position.set(0, 1.76, 0);
    tray.rotation.z = 0;
    if (pot) {
      tray.rotation.z = hook(pot, 'Pivot').rotation.z;
      tray.position.copy(between(base, hook(pot, 'Enamel')));
      tray.translateY(-.5);
    }
    const ray = between(base, pin).sub(piston.position);
    piston.scale.y = ray.length();
    piston.quaternion.setFromUnitVectors(vertical, ray.normalize());
  }
  return { light, support };
}

export async function build(stage: Stage) {
  const [stock, cube] = await Promise.all([bathroom(stage), stage.art.model('heat-ice-block').catch(() => null)]);
  const world = group(stage.scene), rig = group(world);
  const { pool, dress } = bathSet(stock, rig, cube);
  const holder = cradle(stock, rig);
  const heat = sources(stock, world);
  const probe = thermometer(stock, world);
  const home = floor(81, 624);
  probe.rack.position.copy(home);
  const props = {
    plain: jug(stock, rig, pool.landing, 'pitcher'),
    red: jug(stock, rig, pool.landing, 'pitcher'),
    cup: jug(stock, rig, pool.landing, 'cup'),
  };
  const items = Object.keys(props) as Item[];
  for (const prop of items) {
    const body = props[prop].root;
    const paint = tint(body, 'juglac', prop === 'red' ? 0xdc2220 : 0xfff0c6);
    paint.map = null;
    paint.roughness = .29;
    paint.metalness = .08;
    hook(body, 'SixMeasures').visible = false;
  }
  const board = group(world);
  const parks = [242, 444].map(x => {
    const coaster = group(board);
    coaster.position.copy(floor(x, 608));
    contactShadow(coaster, 17, 14, 0);
    spool(coaster, brass, 0, .33, 0, 6.73, .63);
    spool(coaster, 0x154d51, 0, .74, 0, 6.58, .4);
    return point(group(coaster, 0, .96));
  });
  const bench = stock('trunk');
  world.add(bench);
  bench.position.copy(floor(213, 457));
  bench.scale.set(.77, 1.97, .76);
  contactShadow(bench, 28, 17, 0);
  const coldSeat = point(group(bench, 0, 4.32));
  const deckPosition = group(rig, deck.x, deck.y, deck.z);
  const stageGrip = group(deckPosition, 0, 6.6);

  const locate = (obj: THREE.Object3D) => project(point(obj));
  function draw(b: Board, t: number, f?: Frame, drag?: Drag) {
    const station = b.level === 2;
    rig.position.set(station ? 5.27 : 10, 0, station ? -3.1 : 0);
    rig.scale.setScalar(station ? .819 : 1);
    const bath = dress(t, start[b.level], f);
    const targets: Target[] = station ? heat.places.map(({ site, at }) => ({ site, at })) : [{ site: 'cradle', at: locate(stageGrip) }];
    board.visible = !station;
    bench.visible = station;
    heat.root.visible = station;
    if (station) heat.show(b.picked?.site, f, t);
    const loaded = b.picked && (!station || (f?.lift ?? 0) >= 1);
    holder.light.material.opacity = (station || loaded ? 0 : .39 + .2 * Math.sin(t * 4));
    holder.support();
    const grips: Grip[] = [];
    const homes: Partial<Record<Item, Point>> = {};
    for (const item of items) {
      const pot = props[item], i = tray[b.level].indexOf(item);
      const present = i >= 0, picked = b.picked?.item === item;
      const moving = drag?.prop === item, cup = item === 'cup';
      const roll = picked && f && f.lift === 1 ? f : undefined;
      pot.root.visible = present;
      if (!present) {
        pot.park(deck);
        pot.pose(t, null, 0);
        continue;
      }
      const rest = station ? coldSeat : parks[i];
      const dest = point(deckPosition);
      homes[item] = project(rest);
      const base = rest.clone();
      if (moving) {
        base.copy(front(drag.at, 61));
        base.y -= (cup ? 3.3 : 6.6) * rig.scale.x;
      } else if (picked) {
        const spot = heat.places.find(p => p.site === b.picked?.site);
        if (spot) {
          const lift = f?.lift ?? 0;
          base.copy(spot.position).lerp(dest, lift);
          base.y += 7.11 * Math.sin(lift * Math.PI);
        } else if (b.probe?.item !== item) base.copy(dest);
      }
      pot.park(rig.worldToLocal(base));
      pot.pose(t, null, roll && roll.tail === 1 ? 0 : parts(item), roll);
      if (roll) holder.support(pot.root);
      const top = locate(pot.surface), foot = locate(pot.root);
      const at = { x: foot.x, y: (foot.y + top.y) / 2 };
      grips.push({ prop: item, at, top, foot, w: cup ? 149 : station ? 160 : 202, h: cup ? 108 : station ? 165 : 206 });
    }

    const dipping = !f && !station && b.probe && !drag;
    const holding = drag?.prop === 'probe';
    let tip: THREE.Vector3 | null = null;
    if (holding) {
      tip = front(drag.at, 63);
      tip.y -= 14.2;
    } else if (dipping && b.probe) {
      const pot = props[b.probe.item];
      tip = between(world, pot.surface);
      tip.y -= 4.41;
    }
    probe.show(tip, b.column, false, !station && !tip);
    if (!station) {
      const at = locate(probe.grip), foot = locate(probe.root);
      grips.push({ prop: 'probe', at, top: { x: at.x, y: at.y - 96 }, foot, w: 79, h: 219 });
    }
    return { grips, targets, homes, bath, rack: project(home), stand: locate(stageGrip), deck: locate(deckPosition) };
  }
  return { draw };
}
export type Drawn = ReturnType<Awaited<ReturnType<typeof build>>['draw']>;
