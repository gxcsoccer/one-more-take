import { scale } from './van';
import type { Stage } from '../../kit/stage';
import { project } from '../../kit/props/tabletop';
import { guidance } from '../../kit/guidance';
import type { Point } from '../../sim/van/geometry';
import type { manifest } from './manifest';
import { bays, isBay, isTicket } from './tickets';
import { v, world } from './props';
import { type Lorry } from './van';
import { dist, smooth, type Loading, type Role } from './load';
import { chalk } from './chalk';

export const rowValues = [150, 200, 250, 300];
// All contact points come from the live, animated fittings. In particular
// the bag, press and shutter can be caught again while springing back.
export function contacts(stage: Stage, l: Lorry, slate: Point, slips?: ReturnType<typeof manifest>) {
  const pin = (p: ReturnType<typeof v>) => stage.toClient(p.x, p.y, p.z);
  const middle = (i: number) => pin(world(l.tanks[i].tank, 'Base').lerp(world(l.tanks[i].tank, 'Full'), 0.5));
  const stop = world(l.slot, 'Stop'),
    slot = pin(stop);
  const heel = world(l.red);
  return {
    turn: pin(heel.add(v(-6.36, 6.36))),
    slotUnit: { x: pin(stop.clone().add(v(scale, 0))).x - slot.x, y: slot.y - pin(stop.clone().add(v(0, scale))).y },
    wind: slips ? pin(world(slips.wind)) : slate,
    rain: slips ? pin(world(slips.rain)) : slate,
    heel: slips ? pin(world(slips.heel)) : slate,
    copperBoot: slips ? pin(world(slips.copperBoot)) : slate,
    notes: slips ? pin(world(slips.notes)) : slate,
    signs: slips?.signs.map((tile) => pin(world(tile))) ?? [],
    cab: pin(world(l.kit.handle)),
    dial: pin(world(l.kit.dial.frame)),
    pivot: pin(world(l.kit.dial.pivot)),
    tip: pin(world(l.kit.dial.tip)),
    limitMark: pin(world(l.kit.dial.limitMark)),
    latch: pin(world(l.kit.latch)),
    pan: project(stage, l.balancePan.target),
    red: project(stage, l.red),
    copper: project(stage, l.copper),
    bag: pin(world(l.bag).add(v(0, Math.max(1.2, (4.8 * l.kit.wheel.position.y) / 7.6)))),
    valve: pin(world(l.kit.wheel)),
    brim: l.receipt ? pin(world(l.receipt.brim)) : undefined,
    jug: pin(world(l.jug).add(v(0, 7.65))),
    handle: pin(world(l.jug, 'Grip')),
    tare: pin(world(l.pan, 'Tare')),
    grams: pin(world(l.pan, 'Reading')),
    door: pin(world(l.kit.pull).add(v(0, 0.6, 0))),
    slot,
    press: pin(world(l.tray, 'Press')),
    shelf: pin(world(l.shelf, 'Tray').add(v(0, 2.85))),
    tall: middle(0),
    low: middle(1),
    duck: pin(world(l.driver).add(v(0, 6.7))),
    clock: pin(world(l.clock)),
    sign: pin(world(l.sign)),
    inlets: l.tanks.map((b) => pin(world(b.tank, 'Inlet'))),
    read: rowValues.map((n) => pin(world(l.jug, 'Read' + n))),
    lines: rowValues.map((n) => pin(world(l.jug, 'Mark' + n))),
    slate,
  };
}
export type Marks = ReturnType<typeof contacts>;
export const carried = (c: Loading) => {
  const g = c.grip!;
  return { x: g.from.x + g.at.x - g.start.x, y: g.from.y + g.at.y - g.start.y };
};
export function hands(stage: Stage, l: Lorry, c: Loading, get: () => Marks, paused: () => boolean, next: () => void) {
  const layer = document.createElement('div');
  document.getElementById('hud')!.appendChild(layer);
  layer.className = 'van-lesson';
  const guide = guidance(layer, () => false);
  const cue = chalk(layer, c, guide);
  const abort = new AbortController(),
    options = { signal: abort.signal };
  guide.say('');
  const board = stage.renderer.domElement;
  const fingers = new Set<number>();
  let owner: number | undefined;
  let forward = false;
  // A missed tap or a cancelled pointer must not postpone the next
  // demonstration. Compare only what the player can actually change.
  const action = () =>
    JSON.stringify([
      c.boot,
      c.turns,
      c.onPan,
      c.glass,
      c.level,
      c.reading,
      c.read,
      c.air,
      c.wind.volume,
      c.locked,
      c.shut,
      c.zero,
      c.grams,
      c.moving,
      c.booking.slips,
      c.booking.picked,
      c.booking.notes,
    ]);
  let before = '';
  const height = () => Math.min(board.clientHeight, board.clientWidth * 0.75);
  const unit = () => height() / 62.4;
  const test =
    (at: Point) =>
    (p: Point, dx: number, dy = dx, min = 22) =>
      Math.abs(at.x - p.x) <= Math.max(min, dx * unit()) && Math.abs(at.y - p.y) <= Math.max(min, dy * unit());
  function bayAt(at: Point): Role | undefined {
    const a = get(),
      near = test(at);
    if (c.planning) {
      const i = a.signs.findIndex((p) => near(p, 2.4));
      if (i >= 0) return bays[i];
    }
    if (near(a.inlets[0], 3.55, 2.35)) return 'tall';
    if (near(a.inlets[1], 3.74, 1.72)) return 'low';
    if (near(a.slot, 8.12, 9.15)) return 'slot';
    if (!c.planning && near(a.shelf, 8, 4.37)) return 'shelf';
    if (near(a.low, 8.44, 5.65)) return 'low';
    if (near(a.tall, 4.94, 8.64)) return 'tall';
    if (near(a.duck, 8, 8.15)) return 'duck';
  }
  function pick(at: Point): Role {
    const a = get(),
      near = test(at);
    if (c.reading) return 'mark';
    if (c.booking.notes) return 'notes';
    if (
      (!c.lesson || c.ready || c.canAdvance) &&
      near(a.slate, c.ready || c.canAdvance ? 5.59 : 4.42, c.ready || c.canAdvance ? 5.97 : 3.02)
    )
      return 'slate';
    if (c.planning) {
      if (near(a.notes, 5.1, 3.9)) return 'notes';
      const card = c.booking.order
        .filter((key) => near(a[key], 5.82, 7.85, 32))
        .sort((k, j) => dist(at, a[k]) - dist(at, a[j]))[0];
      if (card) return card;
      return bayAt(at) ?? 'table';
    }
    if (near(a.tare, 2.76, 3.38, 32)) return 'tare';
    if (c.lesson) {
      const goal = c.lesson.role;
      if (
        goal === 'turn' &&
        (near(a.turn, 3.05, 3.05, 29) ||
          (at.x <= a.red.x &&
            Math.abs(a.red.y - at.y) < 0.82 * dist(a.red, a.turn) &&
            Math.abs(dist(a.red, at) - dist(a.red, a.turn)) < 2.25 * unit()))
      )
        return 'turn';
      if ((goal === 'turn' || goal === 'red') && near(a.red, 7.91, 7.91, 35)) return 'red';
      if (goal === 'jug' && (near(a.jug, 5.41, 10.3) || near(a.handle, 3.2, 6.21))) return 'jug';
      if (goal === 'bag' && (near(a.bag, 8.34, 7.3) || near(a.valve, 2.6))) return 'bag';
      if (goal === 'press') {
        // The bar rises as the tray comes forward. Keep the lower edge
        // of its previous position tappable while the runners move.
        const rising = c.time - c.trayAt < 0.5 && at.y > a.press.y;
        if (near(a.press, 9.5, rising ? 5 : 3.32, 32) || near(a.bag, 8, 5.83) || near(a.latch, 3.66)) return 'press';
      }
      return 'table';
    }
    if (c.onPan && near(a[c.onPan], 6.81, 7.1)) return c.onPan;
    if (near(a.pan, 5.21, 3.26)) return 'pan';
    if (near(a.cab, 3.93, 2.05)) return 'cab';
    if (near(a.clock, 4.17)) return 'clock';
    if (near(a.sign, 5.15)) return 'sign';
    if (
      near(a.door, 6.03, 1.93, 23) &&
      !(c.air === 'out' && near(a.press, 8, 1.38) && Math.abs(a.press.y - at.y) < Math.abs(a.door.y - at.y))
    )
      return 'door';
    if (c.shut && isBay(bayAt(at))) return 'door';
    if (l.jug.visible && (near(a.jug, 4.39, 9.23) || near(a.handle, 2.66, 5.75))) return 'jug';
    if (near(a.grams, 7.21, 2.74) || near(a.dial, 4.33, 2.91)) return 'grams';
    if (c.air === 'table' && near(a.valve, 1.94, 1.85, 32)) return 'valve';
    if (c.air === 'table' && near(a.bag, 7.25, 6.41)) return 'bag';
    if (
      c.air !== 'table' &&
      !c.shut &&
      (near(a.press, 8.85, 2.2) || near(a.latch, 2.26, 2.26, 32) || near(a.bag, 7.6, 4.12) || near(a.shelf, 7.66, 3.58))
    ) {
      if (c.air === 'out' && c.locked && near(a.latch, 1.73, 1.73, 32) && dist(a.press, at) > dist(a.latch, at))
        return 'valve';
      return 'press';
    }
    for (const item of ['red', 'copper'] as const) if (l[item].visible && near(a[item], 6.85, 7.24)) return item;
    return bayAt(at) ?? 'table';
  }
  const at = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });
  function down(e: PointerEvent) {
    if (paused() || e.button !== 0) return;
    e.preventDefault();
    board.setPointerCapture(e.pointerId);
    fingers.add(e.pointerId);
    if (fingers.size > 1 || owner !== undefined) return;
    const p = at(e),
      a = get(),
      role = pick(p);
    if (c.canAdvance && role === 'slate') {
      owner = e.pointerId;
      forward = true;
      return;
    }
    const centre = role === 'table' || role === 'mark' ? p : a[role];
    let value: number | 'outside' | undefined;
    if (role === 'mark') {
      const row = a.read.map((q, i) => ({ i, d: Math.abs(q.y - p.y) })).sort((u, v) => u.d - v.d)[0];
      const onGlass = Math.abs(a.jug.x - p.x) < height() * 0.26 && p.y > height() * 0.15;
      const onLabel = c.level === 1 && Math.abs(a.read[row.i].x - p.x) < height() * 0.25 && row.d < height() * 0.095;
      if (!onGlass && !onLabel) value = 'outside';
      else if (
        row.d < Math.abs(a.read[0].y - a.read[1].y) * 0.7 &&
        Math.abs(p.x - a.lines[row.i].x) < Math.abs(a.read[row.i].x - a.lines[row.i].x) * 2.05
      )
        value = rowValues[row.i];
    }
    before = action();
    c.down(role, p, centre, value);
    if (c.grip) owner = e.pointerId;
    guide.clear();
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== owner || !c.grip) return;
    const p = at(e);
    c.move(p, height());
    const g = c.grip;
    const end = carried(c);
    const target = bayAt(p),
      centre = bayAt(end);
    const a = get();
    if (isTicket(g.role)) g.hover = isBay(target) ? target : isBay(centre) ? centre : undefined;
    else if (g.role === 'press' && !c.lesson && p.y >= a.grams.y - 2.25 * unit()) g.hover = 'table';
    else if (g.role === 'red' || g.role === 'copper') {
      if (!c.lesson && (test(p)(a.pan, 6.39, 5.42) || test(p)(a.grams, 7, 3))) g.hover = 'pan';
      else if (target === 'slot' || centre === 'slot') g.hover = 'slot';
      else if (p.y > get().grams.y - 2 * unit() && p.x < get().bag.x) g.hover = 'table';
    } else if (g.role === 'jug') {
      const onVan = (b?: Role) => isBay(b) || b === 'duck';
      g.hover =
        test(p)(a.grams, 8, 3.1) || test(p)(a.dial, 4, 3.2)
          ? 'grams'
          : onVan(target)
            ? target
            : onVan(centre)
              ? centre
              : p.y > a.grams.y
                ? 'table'
                : undefined;
    } else if (g.role === 'bag') {
      g.hover = c.lesson && (target === 'shelf' || centre === 'shelf') ? 'shelf' : (target ?? centre);
    }
  }
  function end(e: PointerEvent) {
    if (!fingers.delete(e.pointerId)) return;
    if (owner === e.pointerId) {
      const cancel = e.type !== 'pointerup';
      if (forward) {
        forward = false;
        owner = undefined;
        if (!cancel && !fingers.size && pick(at(e)) === 'slate') {
          // Chrome can re-hit-test a touch click after pointerup replaces
          // the canvas with a reporter's choices. Consume only that click.
          // A new press or a keyboard activation works immediately.
          if (c.planning) {
            const pending = new AbortController();
            const once = { capture: true, once: true, signal: pending.signal };
            window.addEventListener('pointerdown', () => pending.abort(), once);
            window.addEventListener(
              'click',
              (event) => {
                pending.abort();
                if (event.detail && Math.hypot(event.clientX - e.clientX, event.clientY - e.clientY) < 4) {
                  event.preventDefault();
                  event.stopImmediatePropagation();
                }
              },
              once
            );
          }
          next();
        }
        return;
      }
      // Recheck the exact release coordinates against the rendered
      // mouths, even when the final event repeats the last move.
      if (!cancel && c.grip && (c.held === 'jug' || dist(c.grip.at, at(e)) > 0.25)) move(e);
      c.up(cancel);
      if (!cancel && action() !== before) c.guide?.progress();
      owner = undefined;
    }
  }
  function reset() {
    c.up(true);
    owner = undefined;
    forward = false;
    fingers.clear();
    guide.clear();
    cue.clear(true);
  }
  board.addEventListener('pointerdown', down, options);
  board.addEventListener('pointermove', move, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    board.addEventListener(type, end, options);
  board.addEventListener('contextmenu', (e) => e.preventDefault(), options);
  window.addEventListener('blur', reset, options);
  window.addEventListener('resize', reset, options);
  document.addEventListener('visibilitychange', reset, options);

  function hints() {
    guide.clear();
    const a = get(),
      u = unit();
    layer.classList.toggle('van-pour', c.lesson?.role === 'jug' && c.read !== undefined);
    layer.classList.toggle('van-press', c.lesson?.role === 'press');
    cue.clear(paused());
    if (paused()) return;
    cue.paint(a, u, !!c.grip);
    if (c.lesson && c.held === 'jug') {
      const bay = c.grip?.hover;
      if (bay === 'tall' || bay === 'low') guide.mark(a.inlets[bay === 'tall' ? 0 : 1], 'spoon');
    }
    if (c.lesson || c.refusing) return;
    if (c.moving) {
      const failed = c.run?.fault;
      const bay = failed && c.booking.slips[failed];
      if (bay && c.run?.holding && !c.shooting && c.gate < 0.25) {
        guide.mark(bay === 'slot' ? a.slot : a.inlets[bay === 'tall' ? 0 : 1], 'friend');
      }
      return;
    }
    const idle = c.idle;
    if (c.planning && !fingers.size) {
      const { fault, notes, picked, ready, order, slips } = c.booking;
      if (notes) return;
      if (fault && !picked) guide.mark(a[fault], 'friend');
      else if (picked || (!ready && idle % 12 >= 3.65 && idle % 12 <= 7.23)) {
        a.signs.forEach((pin, i) => guide.mark(pin, 'pipe', i));
      } else if (ready && idle > 1.2) guide.point(a.slate);
      else if (!ready && idle % 12 > 7.46) {
        const card = order.find((key) => !slips[key]);
        if (card) guide.point(a[card]);
      }
      return;
    }
    const hover = c.grip?.hover;
    if (fingers.size) {
      if (hover && hover !== 'table' && hover !== 'mark' && !c.grip?.pinched) {
        const pin = hover === 'low' ? a.inlets[1] : hover === 'tall' ? a.inlets[0] : a[hover];
        guide.mark(pin, 'spoon');
      }
      return;
    }
    if (c.eye > 0) {
      if (c.reading && idle >= 1.6) {
        const phase = (idle - 1.6) % 6;
        if (phase < 3.8) {
          const line = a.lines[rowValues.indexOf(250)];
          const from = { x: line.x - u * 5, y: line.y };
          const to = c.level < 1 ? { x: from.x, y: from.y + 16 * u } : line;
          guide.point(from, to, smooth((phase - 0.6) / 2.46), Math.min(1, Math.sin((phase / 3.8) * Math.PI) * 5));
        }
      }
      return;
    }
    if (c.boot && !c.seated && !c.shut && idle < 5.5) {
      const toe = a[c.boot];
      if (idle < 1.65) guide.mark(toe, 'friend');
      else guide.point({ x: toe.x, y: toe.y - u * (1 + Math.cos((idle - 1.65) * 4.4)) }, toe, 0);
      return;
    }
    const reject = c.feedback;
    if (reject && c.clock - reject.at < 3.4) {
      const q = reject.part;
      if (q !== 'table' && q !== 'mark') {
        const p = q === 'low' ? a.inlets[1] : q === 'tall' ? a.inlets[0] : a[q];
        guide.mark(p, q === 'press' || q === 'door' || q === 'tare' ? 'pipe' : 'friend');
      }
      return;
    }
    if (c.inviteTare) {
      const tap = c.tareHint;
      if (tap) {
        const above = { x: a.tare.x + u * 2.3, y: a.tare.y - u * 4.1 };
        guide.point(a.tare, above, 1 - tap.down, tap.opacity);
      }
      return;
    }
    const waiting = idle - (c.zero ? 6.4 : 2);
    if (waiting < 0 || waiting % 7 > 3.95) return;
    const goal = c.goal as Exclude<Role, 'table' | 'mark'>,
      here = a[goal];
    const there = { ...here };
    if (goal === 'door') there.y += u * (c.shut ? -12 : 13);
    if (goal === 'press' && !c.locked) there.y += u * 5.2;
    if (goal === 'red' && c.boot !== 'red') Object.assign(there, a.slot);
    if (goal === 'bag' && !c.breeze && !c.flat) Object.assign(there, a.shelf);
    if (goal === 'jug' && c.read !== undefined && !c.pouring && c.readAt > c.wrongAt)
      Object.assign(there, a.inlets[c.tanks[0].capacity >= 250 ? 0 : 1]);
    const phase = (waiting % 7) / 3.95;
    guide.point(here, there, smooth((phase - 0.24) / 0.61), Math.min(1, Math.sin(phase * Math.PI) * 2));
  }
  return {
    hints,
    reset,
    dispose() {
      reset();
      abort.abort();
      layer.remove();
    },
    get count() {
      return c.lesson && !c.grip && !forward ? 0 : fingers.size;
    },
  };
}
