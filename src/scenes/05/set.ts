import type { Stage } from '../../kit/stage';
import type { Lesson } from './lessons';
import { group, hoop } from '../../kit/props/workshop';
import { point } from '../../kit/props/rig';
import { advance, clamp, duration, pulse, reach, span, travel, type Material } from '../../sim/ice';
import { release, utensil } from '../../kit/props/iceSpoon';
import { queen, duckling, pedestal, need } from '../../kit/props/iceFriends';
import { kitchen, stove } from '../../kit/props/iceKitchen';
import { rails, scaleAt } from '../../kit/props/iceRails';
import { layout, total } from './layout';
import type { soundEffects } from './sounds';

export type Focus = { x: number; y: number; z: number; radius: number; thaw: boolean };
export type Drag = { index: number; x: number; y: number; target: number; moved: boolean };
export type Point = { x: number; y: number };
interface Pose {
  phase: 'arrange' | 'burn' | 'reward' | 'photo';
  age: number;
  released: boolean;
  idlePulse?: number;
  marked?: number;
  active?: Drag;
  show?: Lesson;
  preview?: boolean;
}

export async function buildSet(stage: Stage, sounds: ReturnType<typeof soundEffects>) {
  const { set, get, clearShelf } = await kitchen(stage);
  const hob = stove(set, get);
  const boards = Array.from({ length: total }, (_, i) => {
    const board = layout(i);
    return { ...board, ...rails(set, get, board) };
  });

  function actor(_: unknown, index: number) {
    const root = group(set);
    const { deck, base } = pedestal(root, get);
    const ice = group(deck),
      frozen = group(deck);
    const duck = queen(ice, get),
      baby = duckling(
        frozen,
        get,
        boards.some((b) => b.gift === index)
      );
    const hot = need(root, get, true),
      cold = need(root, get, false);
    const focus: Focus = { x: 0, y: 0, z: 0, radius: 14, thaw: false };
    return { root, base, deck, hot, cold, ice, frozen, duck, baby, focus, shake: 0, sounded: false, melted: false };
  }
  const friends = Array.from({ length: Math.max(...boards.map((b) => b.actors.length)) }, actor);
  const cursor = hoop(set, 0xffe492, 0, 0, 0, 5.69, 0.31);
  cursor.rotation.x = -Math.PI / 2;
  const reserve = (['steel', 'wood'] as const).flatMap((m) => {
    const count = Math.max(...boards.map((b) => b.start.filter((v) => v === m).length));
    return Array.from({ length: count }, () => utensil(set, get, m));
  });
  type Piece = (typeof reserve)[number];

  const screen = (p: { x: number; y: number; z: number }) => stage.toClient(p.x, p.y, p.z);
  let board = boards[0],
    pieces: Piece[] = [],
    slots = board.slots;
  let embedded = false;
  let parked: number | null = null,
    refused = -1,
    wobble = 0;
  let level = 0,
    heat = pulse(board, board.start),
    stop = 0,
    guardAt = Infinity;
  const dial = () => screen(point(hob.knob));
  const seat = (i: number) => (parked === i ? board.pad : slots[i]);
  const position = (i: number) => screen(seat(i));
  const gap = () => (parked === null ? null : screen(slots[parked]));
  function pathPosition(index: number, fraction: number) {
    const link = board.links[index];
    const p = board.nodes[link.a],
      q = board.nodes[link.b];
    const z = p.z + (q.z - p.z) * fraction;
    return screen({ x: (p.x + (q.x - p.x) * fraction) * scaleAt(z), y: 6, z });
  }
  const pipePosition = (i: number) => screen(board.tubes[i].centre);
  const friendPosition = (i: number) => screen(friends[i].focus);
  const refuse = (i: number) => {
    refused = i;
    wobble = 0.4;
  };
  function pipeAt(x: number, y: number) {
    return board.tubes.findIndex(({ index }) => {
      const link = board.links[index];
      const [p, q] = [link.a, link.b].map((i) => {
        const n = board.nodes[i];
        return screen({ x: n.x * scaleAt(n.z), z: n.z, y: 4.35 });
      });
      const u = q.x - p.x,
        v = q.y - p.y;
      const f = clamp(((x - p.x) * u + (y - p.y) * v) / (u * u + v * v));
      return Math.hypot(x - p.x - f * u, y - p.y - f * v) < Math.max(21, innerHeight * 0.041);
    });
  }
  function park(index: number | null) {
    parked = index;
    board.spare.visible = parked !== null;
  }

  function connect() {
    const materials = pieces.map((p) => p.material);
    heat = pulse(board, materials);
    stop = duration(board, materials, heat);
    // The reaction begins at the hot end of the last wooden spoon.
    // Allow it to finish even if this was the last moving front.
    guardAt = Infinity;
    const queen = board.actors.find((friend) => !friend.thaw);
    if (queen)
      for (const { a, b, slot } of board.links) {
        if (materials[slot] !== 'wood' || (a !== queen.at && b !== queen.at)) continue;
        const d = heat.path[a === queen.at ? b : a];
        if (d <= reach) guardAt = Math.min(guardAt, (d * travel) / reach);
      }
    if (Number.isFinite(guardAt)) stop = Math.max(stop, guardAt + 2.46);
  }
  function load(n: number, materials: Material[], held: number | null = null) {
    board.root.visible = false;
    level = n;
    clearShelf(level >= 4);
    board = boards[n];
    board.root.visible = true;
    hob.housing.visible = true;
    slots = board.slots;
    park(held);
    refused = -1;
    wobble = 0;
    const hobs = board.stoves.map((i) => board.nodes[i]);
    hob.place(
      hobs[0].x - 10.35,
      hobs.map((p) => p.z)
    );
    for (const [i, f] of friends.entries()) {
      const part = board.actors[i];
      f.root.visible = !!part;
      if (!part) continue;
      const { x, z } = board.nodes[part.at];
      // Leave headroom above the crown during the jump. On the two
      // stepped boards the speech trails point right, away from the rails.
      const size = (board.actors.length === 1 ? 0.95 : board.actors.length === 3 ? 0.59 : 0.715) * scaleAt(z);
      const reverse = board.links.some((e) => e.a === part.at);
      const duckX = x * scaleAt(z) + (reverse ? -10.35 : 10.35) * size;
      f.ice.scale.x = f.frozen.scale.x = reverse ? -1 : 1;
      f.ice.rotation.set(0, 0, 0);
      f.frozen.rotation.set(0, 0, 0);
      f.shake = 0;
      f.sounded = false;
      f.melted = false;
      f.ice.visible = !part.thaw;
      f.frozen.visible = part.thaw;
      f.root.position.set(duckX, 0, z);
      f.base.scale.set(size, 1, size);
      f.deck.scale.setScalar(size);
      f.hot.badge.visible = part.thaw;
      f.cold.badge.visible = !part.thaw;
      const badge = part.thaw ? f.hot : f.cold;
      badge.place(size, board.actors.length === 3 && !reverse);
      Object.assign(f.focus, {
        thaw: part.thaw,
        x: duckX,
        y: 4.86 + (part.thaw ? 9.234 : 11.7) * size,
        z,
        radius: (part.thaw ? 16.21 : 17.751) * size,
      });
    }

    const available = reserve.slice();
    pieces = materials.map(
      (m) =>
        available.splice(
          available.findIndex((p) => p.material === m),
          1
        )[0]
    );
    for (const p of available) {
      p.body.visible = false;
      p.contact();
    }
    pieces.forEach((p, i) => {
      p.body.visible = true;
      p.body.position.copy(seat(i));
      p.body.scale.setScalar(seat(i).scale);
      p.body.rotation.set(0, 0, 0);
    });
    connect();
  }
  function exchange(i: number, j: number) {
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    connect();
  }

  function nearest(x: number, y: number, released: boolean) {
    let best = 1,
      index = -1;
    for (let i = 0; i < slots.length; i++) {
      const s = seat(i);
      if (board.gift !== undefined && !released && i === slots.length - 1) continue;
      const p = screen(s),
        half = screen({ ...s, x: s.x + (span * s.scale) / 2 }).x - p.x;
      const score = Math.max(Math.abs(x - p.x) / (1.04 * half), Math.abs(y - p.y) / Math.max(31, half * 0.69));
      if (score < best) {
        best = score;
        index = i;
      }
    }
    return index;
  }

  function atGap(x: number, y: number) {
    const p = gap();
    if (!p) return false;
    const width = stage.toClient(span / 2, 5, 0).x - stage.toClient(0, 5, 0).x;
    return Math.abs(x - p.x) < width && Math.abs(y - p.y) < Math.max(32, width * 0.7);
  }
  function friendAt(x: number, y: number) {
    return friends.findIndex((f) => {
      if (!f.root.visible) return false;
      const centre = screen(f.focus);
      const radius = screen({ ...f.focus, x: f.focus.x + f.focus.radius }).x - centre.x;
      return Math.abs(centre.x - x) < radius * 0.83 && Math.abs(centre.y - y) < radius;
    });
  }
  function greet(index: number) {
    friends[index].shake = 1.32;
    sounds.chime(338, 496, 414);
  }
  function burnerPosition(index: number) {
    const p = board.nodes[board.stoves[index]];
    return screen({ x: p.x - 10.35, z: p.z, y: 5.2 });
  }
  function burnerAt(x: number, y: number) {
    const top = burnerPosition(0),
      bottom = burnerPosition(board.stoves.length - 1);
    const r = stage.toClient(10.8, 5, 0).x - stage.toClient(0, 5, 0).x;
    return Math.abs(x - top.x) < r && y >= top.y - 0.69 * r && y <= bottom.y + 0.82 * r;
  }

  function dress(time: number, dt: number, pose: Pose) {
    const { phase, age: reward, released, show, active, idlePulse = 0, marked = -1 } = pose;
    const locked = (i: number) => board.gift !== undefined && !released && i === slots.length - 1;
    const demoBurn = !!show && (show.elapsed > 0 || show.pressed);
    const waiting = phase === 'arrange' && !demoBurn,
      firing = phase === 'burn' || demoBurn;
    const elapsed = show ? show.elapsed : phase === 'burn' ? Math.min(pose.age, stop) : waiting ? 0 : stop;
    advance(board, pieces, heat, elapsed);
    board.show(heat);
    const power = firing ? Math.min(1, elapsed / 0.088, clamp((travel - elapsed) / 0.26)) : 0;
    hob.knob.visible = waiting && !pose.preview;
    hob.turn(
      time,
      show && show.safe === 1 ? 0 : power,
      clamp(elapsed / 0.26),
      waiting,
      idlePulse,
      level >= 3 ? (waiting ? 1 : firing ? clamp(1 - elapsed / travel) : 0) : undefined
    );
    wobble = Math.max(0, wobble - dt);
    const shake = 0.26 * Math.sin(wobble * 55) * Math.min(1, wobble * 4);
    const a = active;
    const target = a?.moved ? a.target : marked;
    cursor.visible = target >= 0 && waiting;
    if (cursor.visible) {
      const p = target === parked && active && atGap(active.x, active.y) ? slots[target] : seat(target);
      cursor.position.set(p.x, p.y - 0.14, p.z);
      cursor.scale.x = 1.6 * p.scale;
    }
    const coldFriend =
      phase === 'photo'
        ? board.actors.findIndex(
            ({ thaw }, j) => thaw && !(released && board.gift === j) && !Number.isFinite(heat.hits[j])
          )
        : -1;
    embedded = false;
    for (const [i, { at, thaw }] of board.actors.entries()) {
      const f = friends[i],
        saved = released && board.gift === i;
      f.shake = Math.max(0, f.shake - dt);
      const tap = f.shake > 0 ? Math.abs(Math.sin((3 * Math.PI * f.shake) / 1.32)) * Math.min(1, f.shake * 1.55) : 0;
      const reaches = saved || Number.isFinite(heat.hits[i]);
      const exposed = saved ? 1 : Math.max(0, elapsed - heat.hits[i]);
      const change = clamp(exposed / 0.78);
      f.melted = change === 1;
      if (!saved && change > 0 && !f.sounded && firing && !show?.rewinding) {
        f.sounded = true;
        if (thaw) sounds.chime(405, 631, 811);
        else sounds.hiss();
      }
      // Lean only when the glow actually moves along the last link,
      // including the return path where it arrives from the right.
      let approach = 0;
      for (const [j, e] of board.links.entries()) {
        if (e.a !== at && e.b !== at) continue;
        if (e.slot >= 0 && pieces[e.slot].material === 'wood') continue;
        const item = e.slot < 0 ? heat.pipes[j] : pieces[e.slot];
        approach = Math.max(approach, (e.a === at ? item.b : item.a) / e.length);
      }
      if (thaw) {
        const settled = saved || (phase === 'photo' && reward > 1.5) || (phase === 'reward' && reward > 1.4);
        const holds = f.baby(time, change, clamp(approach * 1.6), tap, board.gift === i, settled);
        if (holds) embedded = true;
      } else {
        const guard = phase === 'burn' ? Math.max(0, elapsed - guardAt) : 0;
        const tip = clamp((approach - 0.41) / 0.59);
        const finished = phase === 'photo' || show?.safe === 1;
        // Her escape can be a relief during the burn. At the shutter
        // she checks on the duckling who is still in the ice.
        const lost = !reaches && coldFriend >= 0 ? friends[coldFriend].root.position : undefined;
        const pos = f.root.position;
        f.ice.rotation.y = lost ? Math.atan2(lost.x - pos.x, Math.abs(lost.z - pos.z) * 0.56 + 0.1) * 0.52 : 0;
        f.duck(
          time,
          reaches ? 1 : tip,
          change,
          finished && !reaches && !lost,
          tap,
          guard,
          lost ? (lost.z > pos.z ? 1 : -1) : 0
        );
        if (guard > 0 && !f.sounded) {
          f.sounded = true;
          sounds.chime(462, 372);
        }
        const melted = f.melted;
        f.focus.y = 4.86 + (melted ? 3.465 : 11.7) * f.deck.scale.x;
        f.focus.radius = (melted ? 11.31 : 17.751) * f.deck.scale.x;
      }
    }
    for (const [i, piece] of pieces.entries()) {
      const p = seat(i);
      piece.body.rotation.set(0, 0, i === refused ? shake : 0);
      piece.body.visible = !(locked(i) && embedded);
      if (locked(i)) {
        const friend = friends[board.gift!];
        const t = phase === 'reward' ? clamp((reward - 0.24) / 0.89) : 0;
        release(piece.body, friend.root, friend.deck.scale.x, p, t);
      } else if (show && i === show.from && show.drag > 0 && show.drag < 1) {
        const u = show.drag,
          to = slots[show.to];
        piece.body.position.set(
          p.x + (to.x - p.x) * u,
          p.y + (to.y - p.y) * u + 4 * Math.sin(Math.PI * u),
          p.z + (to.z - p.z) * u
        );
      } else if (a?.moved && a.index === i) {
        const contact = stage.tablePoint(a.x, a.y, 9.43);
        if (contact) piece.body.position.copy(contact);
      } else {
        const k = waiting ? 1 - Math.exp(-dt * 25) : 1;
        const lift = waiting ? 0.54 + idlePulse * 3.46 : 0;
        piece.body.position.x += (p.x - piece.body.position.x) * k;
        piece.body.position.y += (p.y + lift + (i === marked ? 1.32 : 0) - piece.body.position.y) * k;
        piece.body.position.z += (p.z - piece.body.position.z) * k;
        piece.body.scale.setScalar(p.scale * (1 + 0.081 * idlePulse));
      }
      const position = piece.body.position;
      const resting =
        piece.body.visible &&
        Math.abs(position.x - p.x) < 0.92 &&
        Math.abs(position.z - p.z) < 0.92 &&
        Math.abs(position.y - p.y) < 1.24 &&
        !(a?.moved && a.index === i);
      piece.contact(resting ? p : undefined);
      piece.colour(idlePulse > 0 && !locked(i) ? idlePulse : -1);
    }
  }
  // A separate shot after the last print. Keep the real cast on
  // their pedestals, with the Queen in the middle for her bow.
  function bow(time: number, age: number) {
    board.root.visible = false;
    hob.housing.visible = hob.knob.visible = cursor.visible = false;
    for (const p of pieces) {
      p.body.visible = false;
      p.contact();
    }
    badges(false);
    const nod = Math.sin(Math.PI * clamp((age - 0.22) / 1.46)) ** 2;
    const pop = clamp(age / 0.38);
    let side = -1;
    for (const [i, actor] of board.actors.entries()) {
      const f = friends[i];
      const x = actor.thaw ? side * 28 : 0;
      if (actor.thaw) side = 1;
      const size = actor.thaw ? 1.12 : 1.36;
      const hop = actor.thaw ? Math.max(0, Math.sin((age + (x > 0 ? 0.24 : 0)) * 6.2)) * Math.max(0, 1 - age / 3.4) : 0;
      f.root.position.set(x, -2 * (1 - pop), actor.thaw ? 6 : 13);
      f.base.scale.set(size, 1, size);
      f.deck.scale.setScalar(size);
      f.ice.scale.x = f.frozen.scale.x = 1;
      if (actor.thaw) {
        f.frozen.rotation.y = -x * 0.014;
        f.baby(time, 1, 0, hop, true, true);
      } else {
        f.ice.rotation.y = 0.11;
        f.duck(time, 0, 0, true, 0, 0, 0, nod);
      }
    }
  }
  function icon(i: number) {
    const f = friends[i];
    return (f.focus.thaw ? f.hot : f.cold).badge;
  }
  function badge(i: number) {
    const sign = icon(i),
      pos = point(sign),
      p = screen(pos);
    // Match the edge of the medallion and leave the trail transparent.
    const edge = stage.toClient(pos.x + 6.27 * sign.scale.x, pos.y, pos.z);
    return { ...p, diameter: 2 * (edge.x - p.x) };
  }
  function badges(on: boolean) {
    for (const [i] of board.actors.entries()) icon(i).visible = on;
  }
  return {
    set,
    get,
    bow,
    badges,
    hasBadge: (i: number) => icon(i).children.length > 0,
    load,
    exchange,
    position,
    greet,
    friendAt,
    melted: (i: number) => friends[i].melted,
    burnerAt,
    burnerPosition,
    dial,
    nearest,
    dress,
    badge,
    park,
    gap,
    atGap,
    pipeAt,
    pipePosition,
    friendPosition,
    pathPosition,
    refuse,
    get parked() {
      return parked;
    },
    get slots() {
      return slots;
    },
    get stop() {
      return stop;
    },
    get board() {
      return board;
    },
    get actors() {
      return friends.filter((f) => f.root.visible).map((f) => f.focus);
    },
    get prize() {
      if (board.gift === undefined) return null;
      const last = pieces.at(-1)!.body;
      return {
        embedded,
        visible: last.visible,
        landed: Math.hypot(last.position.x - slots.at(-1)!.x, last.position.z - slots.at(-1)!.z) < 0.01,
      };
    },
    get trayHeat() {
      return pieces.slice(-1 - Number(board.gift !== undefined)).map((p) => Math.max(...p.surface));
    },
    get hits() {
      return heat.hits.map((n) => Number.isFinite(n));
    },
  };
}
export type Set05 = Awaited<ReturnType<typeof buildSet>>;
