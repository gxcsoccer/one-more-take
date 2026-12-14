import * as THREE from 'three';
import type { Stage } from '../../../kit/stage';
import { bathroom, between, hook, point, tint } from '../../../kit/props/bathroom';
import { thermometer } from '../../../kit/props/thermometer';
import { contactShadow } from '../../../kit/props/track';
import { jug } from '../../../kit/props/vessels';
import { brass, glow, group, spool } from '../../../kit/props/workshop';
import { bathSet } from './bath';
import { floor, front, project } from './frame';
import { tippingRack } from './rack';
import { sources } from './sources';
import { stoneDuck } from './stone';
import { bathWater, parts, seat, sites, smooth, tray, type Board, type Frame, type Item, type Jug,
  type Place, type Point, type Prop } from './model';

export interface Grip { prop: Prop; at: Point; top: Point; foot: Point; w: number; h: number }
export interface Target { site: Place; at: Point }
export interface Drag { prop: Prop; at: Point }
const paint = { plain: 0xfff0c6, red: 0xdc2220, gold: 0xffb62d, sea: 0x68bace, cup: 0xffe7b8, short: 0x83b6f4 };
const xs = { 1: [216, 415, 614], 2: [128, 337, 517], 3: [102, 284, 466, 636], 4: [], 5: [0, 715] };

export async function build(stage: Stage) {
  const stock = await bathroom(stage);
  const world = group(stage.scene), rig = group(world, 10, 0, 0);
  const { pool, dress } = bathSet(stock, rig);
  const duck = stoneDuck(world, pool.water);
  const rack = tippingRack(world, pool.landing);
  const heat = sources(stock, world);
  const probe = thermometer(stock, world);
  const home = floor(81, 624);
  probe.rack.position.copy(home);
  const gleam = [0, 1, 2].map(i => glow(probe.root, 0xffff9b, 0, 11.4 + 5 * i, 1.27, 7.7));

  const props = (Object.keys(paint) as Jug[]).map(id => {
    const cup = id === 'cup';
    const pot = jug(stock, world, pool.landing, cup ? 'cup' : 'pitcher');
    const enamel = tint(pot.root, 'juglac', paint[id]);
    enamel.map = null;
    enamel.roughness = .29;
    enamel.metalness = .08;
    hook(pot.root, 'SixMeasures').visible = false;
    const pin = hook(pot.root, 'Pivot');
    const scale = Math.cbrt(parts(id) / (cup ? 1 : 6));
    pot.root.scale.setScalar(scale);
    const coaster = group(world);
    contactShadow(coaster, 16, 13, 0);
    spool(coaster, brass, 0, .33, 0, cup ? 4.12 : 5.94, .63);
    spool(coaster, 0x154d51, 0, .74, 0, cup ? 3.98 : 5.79, .4);
    const upright = group(coaster, 0, .96);
    return { id, cup, pot, pin, coaster, scale, upright };
  });

  const locate = (obj: THREE.Object3D) => project(point(obj));
  // The displaced pot arcs back to the vacated stand, making the swap visible.
  const leaving = new Map<Jug, THREE.Vector3>();
  let movedAt = 0;
  function slide(t: number) {
    movedAt = t;
    for (const { id, pot } of props) if (pot.root.visible) leaving.set(id, pot.root.position.clone());
  }
  function draw(b: Board, t: number, f?: Frame, drag?: Drag, ghost?: number, pulse = 0) {
    const n = b.level, kitchen = n === 4;
    const bath = dress(t, bathWater(b), ghost, f, n);
    const slots = rack.reset(n, t, f);
    const places = heat.places.filter(p => sites(n).includes(p.site));
    const spots = places.map(({ site, at }) => ({ site, at }));
    heat.root.visible = n >= 4;
    if (heat.root.visible) heat.show(b, f, t);
    const grips: Grip[] = [];
    let empty: Point | undefined;
    const glide = smooth((t - movedAt) / .39);
    if (f || glide >= 1 || t < movedAt) leaving.clear();
    const homes: Partial<Record<Item, Point>> = {};
    for (const { id, pot, cup, pin, coaster, scale, upright } of props) {
      const i = b.order.indexOf(id);
      coaster.visible = !kitchen && i !== -1;
      pot.root.visible = i !== -1;
      if (i === -1) continue;
      if (!kitchen) {
        coaster.position.copy(floor(xs[n][i], 606));
        homes[id] = locate(upright);
      }
      const slot = seat(b, id);
      const table = slot && rack.table(slot);
      const spot = kitchen ? heat.places.find(p => p.site === b.at[id]) : undefined;
      const base = point(upright);
      const moving = drag?.prop === id;
      if (moving) {
        base.copy(front(drag.at, 61));
        base.y -= (cup ? 3.2 : 6.95) * scale;
      } else if (table) {
        if (spot) {
          const lift = f?.lift ?? 0;
          base.copy(spot.position).lerp(table.pos, lift);
          base.y += 4.31 * Math.sin(lift * Math.PI);
        } else base.copy(table.pos);
      }
      const was = leaving.get(id);
      if (moving) leaving.delete(id);
      else if (was && was.distanceToSquared(base) > .01) {
        base.lerp(was, 1 - glide);
        base.y += 4.06 * Math.sin(Math.PI * glide);
      }
      const roll = !!table && f && f.lift === 1 ? f : undefined;
      const tilt = roll?.progress ?? 0;
      base.y += tilt * (cup ? 3.15 : 1.41);
      pot.park(base);
      pot.pose(t, null, cup ? 1 : 6);
      pot.root.rotation.y = -.62 * tilt;
      pin.rotation.z = (cup ? -1.69 : -1.33) * tilt;
      pot.lid.visible = tilt > .001;
      pot.surface.visible = b.first?.item !== id && tilt < .025 && !(roll && roll.tail > 0);
      if (roll && table) {
        table.support(pot.root);
        table.flow(pot.out, cup, roll);
      }
      const top = locate(pot.surface), foot = locate(pot.root);
      const at = { x: foot.x, y: (foot.y + top.y) / 2 };
      if (b.first?.item === id) empty = foot;
      else grips.push({ prop: id, at, top, foot, w: cup ? 95 : id === 'short' ? 133 : 172, h: Math.max(86, foot.y - top.y + 34) });
    }
    duck.root.visible = n === 5;
    if (duck.root.visible) {
      const origin = places.find(p => p.site === b.at.stone)?.position;
      grips.push(duck.draw(t, origin, drag?.prop === 'stone' ? drag.at : undefined, f));
      homes.stone = duck.home;
    }

    // Number keys follow the initial left-to-right tray, even after
    // the prop itself has moved to the far end of the rack.
    grips.sort((a, b) => tray[n].indexOf(a.prop as Item) - tray[n].indexOf(b.prop as Item));
    const reading = !f && n === 1 && b.probe && drag?.prop !== b.probe.item;
    const holding = drag?.prop === 'probe';
    const high = reading && b.probe && !!seat(b, b.probe.item) && !holding;
    const glint = !reading && !holding ? pulse : 0;
    if (high) probe.root.scale.setScalar(.72);
    else probe.root.scale.set(1 + .27 * glint, 1 + .065 * glint, 1);
    probe.root.rotation.z = high ? .84 : 0;
    for (const g of gleam) { g.visible = glint > 0; g.material.opacity = .38 * glint; }
    let tip: THREE.Vector3 | null = null;
    if (holding) {
      tip = front(drag.at, 63);
      tip.y -= 14.2;
    } else if (reading && b.probe) {
      const pot = props.find(p => p.id === b.probe!.item)!.pot;
      tip = between(world, pot.surface);
      tip.y -= high ? 3.71 : 4.41;
    }
    probe.show(tip, b.column, false, n === 1 && !tip);
    if (n === 1) {
      const at = locate(probe.grip), foot = locate(probe.root);
      grips.push({ prop: 'probe', at, top: { x: at.x, y: at.y - 96 }, foot, w: 79, h: 219 });
    }
    return { grips, slots, spots, homes, bath, empty };
  }
  return { draw, slide, clear: () => leaving.clear() };
}
export type Drawn = ReturnType<Awaited<ReturnType<typeof build>>['draw']>;
