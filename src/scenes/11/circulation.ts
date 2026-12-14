import type * as T from 'three';
import { armPin, clamp, dist, ends, heart, mix, p, pipes, type Board, type Point, type Tube } from './model';
import type { Flow, Limb } from './performance';
import type { Muscle } from './limbs';
import { ball, brass, disc, group, hose, lamp, navy, panel, path, place, type Route } from './toys';

const lungWall = p(229, 272);
const arrow = lamp(0xffe5c9), border = lamp(0xfff3db), cherry = lamp(0xc80934), centre = lamp(0xff7566);

export function along(line: Route, fraction: number) {
  const point = line.getPointAt(clamp(fraction));
  return p(point.x, -point.y);
}

/** Pass through a fixed tendon before following the moving muscle.
 * In particular, a cell cannot cut across the space between two hooks. */
export function via(a: Point, joint: Point, b: Point, fraction: number) {
  const first = dist(a, joint), last = dist(joint, b);
  const d = clamp(fraction) * (first + last);
  if (d < first) return mix(a, joint, d / first);
  return last ? mix(joint, b, (d - first) / last) : b;
}

/** Red cells run on the same paths as the physical hoses. A gap always
 * stops them at the near end. Oxygen and nutrients leave at the muscle,
 * but blood keeps going past it and returns to the heart and lungs. */
function vessel(parent: T.Group, points: Point[], returning = false) {
  const root = group(parent);
  const route = path(points, 20);
  const edge = returning ? 0x722240 : 0x7b2338, red = returning ? 0xcf4058 : 0xe04246;
  hose(root, edge, route, returning ? 9 : 11);
  hose(root, red, path(points, 26), returning ? 6.4 : 7.1);
  for (const at of [points[0], points[points.length - 1]]) {
    ball(root, edge, at.x, at.y, 20, returning ? 9 : 11);
    ball(root, red, at.x, at.y, 26, returning ? 6.4 : 7.1);
  }
  return { root, route };
}

function chevron(parent: T.Group, route: Route, fraction: number) {
  const centre = along(route, fraction);
  const node = group(parent, centre.x, centre.y, 35);
  const tangent = route.getTangentAt(fraction);
  node.rotation.z = Math.atan2(tangent.y, tangent.x);
  for (const i of [-1, 1])
    panel(node, arrow, 0, 3.6 * i, 0, 12, 4, 1.5, 1, 0.5).rotation.z = i * 0.68;
}

function branch(parent: T.Group, id: Tube, from: Point[], to: Point[], returning = false) {
  const [a, b] = ends(id);
  const root = group(parent);
  const start = vessel(root, [...from, a], returning);
  const bridge = vessel(root, [a, b], returning);
  const end = vessel(root, [b, ...to], returning);
  if (returning) chevron(bridge.root, bridge.route, 0.53);
  // Allocate time by length, including the piece the player inserted.
  // A long approach and exit must not squeeze its crossing to one frame.
  const length = start.route.getLength() + bridge.route.getLength() + end.route.getLength();
  const before = start.route.getLength() / length;
  const after = 1 - end.route.getLength() / length;
  function at(u: number, linked = true) {
    if (u < before) return along(start.route, u / before);
    if (!linked) return a;
    if (u < after) return mix(a, b, (u - before) / (after - before));
    return along(end.route, (u - after) / (1 - after));
  }
  return { root, at, near: along(start.route, Math.max(0, 1 - 23 / start.route.getLength())), fixed: bridge.root, start, end };
}

function cell(parent: T.Group) {
  const disc = group(parent);
  ball(disc, border, 0, 0, 0, 9.2, 8.1, 2);
  ball(disc, cherry, 0, 0, 2, 7.1, 6.2, 2);
  ball(disc, centre, 0.5, -1, 4, 4, 2.7, 1);
  return disc;
}

export function circulation(parent: T.Group, gutWall: Point) {
  const channels = {
    air: branch(parent, 'air', [lungWall], [heart]),
    gut: branch(parent, 'gut', [gutWall], [p(323, 455), p(339, 408), heart]),
    stomach: branch(parent, 'stomach', [p(223, 379)], [heart]),
    arm: branch(parent, 'arm', [heart, p(371, 256)], [p(507, 257), p(500, 340)]),
    fork: branch(parent, 'fork', [heart], [p(482, 303)]),
    armBack: branch(parent, 'armBack', [p(500, 382)], [heart], true),
    leg: branch(parent, 'leg', [heart, p(412, 408)], [p(416, 522), p(355, 508)]),
    legBack: branch(parent, 'legBack', [p(350, 515)], [heart], true),
  };
  const fork = {
    arm: vessel(parent, [p(482, 303), p(502, 280), p(510, 302), p(500, 340)]),
    leg: vessel(parent, [p(482, 303), p(479, 379), p(494, 458), p(476, 519), p(416, 522), p(355, 508)]),
  };
  // A short raised sleeve distinguishes the crossing from the junction.
  const crossover = [0.17, 0.22, 0.27].map(u => along(fork.leg.route, u));
  hose(fork.leg.root, 0x182935, path(crossover, 34), 13);
  hose(fork.leg.root, 0xb9243c, path(crossover, 39), 10);
  hose(fork.leg.root, 0xe04246, path(crossover, 44), 7);
  chevron(fork.leg.root, fork.leg.route, 0.38);
  // A small brass splitter remains visible under a fitted tube. Trace
  // both branches from the junction, even with the dark return behind it.
  const split = group(channels.fork.root, 487, 303, 54);
  disc(split, brass, 0, 0, 0, 19);
  disc(split, navy, 0, 0, 4, 16);
  panel(split, arrow, -6, 0, 8, 15, 4, 2, 1, 1);
  for (const i of [-1, 1])
    panel(split, arrow, 4, 5 * i, 8, 16, 4, 2, 1, 1).rotation.z = -i * 0.76;
  // The fork joins the very same muscle anchors as the direct routes.
  // Draw and sample it from the same curves for both kinds of cargo.
  function outlet(flow: Flow, id: Limb) {
    if (!flow.split) return channels[id];
    const line = fork[id].route;
    const split = id === 'arm' ? 0.78 : 0.38;
    return {
      near: channels.fork.near,
      at: (u: number) => u <= split || !flow.fork ? channels.fork.at(u / split, flow.fork) :
        along(line, (u - split) / (1 - split)),
    };
  }
  const lung = vessel(parent, [heart, p(350, 292), p(326, 275), p(283, 269), lungWall], true);
  const food = vessel(parent, [heart, p(309, 389), p(296, 436), gutWall], true);
  chevron(lung.root, lung.route, 0.56);
  chevron(food.root, food.route, 0.46);
  chevron(channels.arm.end.root, channels.arm.end.route, 0.49);
  chevron(channels.leg.start.root, channels.leg.start.route, 0.56);
  chevron(channels.gut.end.root, channels.gut.end.route, 0.47);
  // Red cells have their own motion. They pass the coloured
  // supplies to a muscle without disappearing along with them.
  const cells = Array.from({ length: 9 }, () => cell(parent));
  const glints = cells.map(() => ball(parent, lamp(0xffaa8f), 0, 0, 0, 5.2, 4.6, 2));
  const stops = [cell(parent), cell(parent)];

  function display(b: Board, flow: Flow, spots: Muscle[], age: number, seconds: number) {
    for (const name of pipes) channels[name].fixed.visible = !b.gaps.includes(name);
    channels.stomach.root.visible = flow.stomach;
    channels.arm.root.visible = channels.leg.root.visible = !flow.split;
    channels.fork.root.visible = fork.arm.root.visible = fork.leg.root.visible = flow.split;
    const preview = age <= 0;
    let used = 0, blocked = 0;
    function drop(at: Point) { place((preview ? glints : cells)[used++], at, 83); }
    function stop(gap: Tube) { place(stops[blocked++], ends(gap)[0], 86); }
    function beat(id: Limb) {
      const part = flow[id], backId = id === 'arm' ? 'armBack' : 'legBack';
      const out = outlet(flow, id), back = channels[backId];
      const available = spots.filter(s => armPin(s.pin) === (id === 'arm'));
      if (!part.out && age > 2.41 && (!flow.split || id === 'arm')) stop(flow.split ? 'fork' : id);
      if (part.out && !part.back && age > 3.24) stop(backId);
      // Follow one cell. On a complete circuit it returns via the lungs
      // and starts the next lap at the same heart, with no jump or reset.
      for (let i = 0; i < 3; i++) {
        const elapsed = seconds + (id === 'arm' ? 0 : 0.83) + i * 1.66;
        const t = elapsed % 4.98;
        if (t < 1.18) drop(out.at(t / 1.18, part.out));
        else if (t < 2.32) {
          if (!part.out) continue;
          const u = (t - 1.18) / 1.14;
          const muscle = available.length ? available[(i + Math.floor(elapsed / 4.98)) % available.length] : null;
          const centre = muscle?.centre ?? out.at(1);
          const near = p(centre.x, centre.y - 10), far = p(centre.x, centre.y + 10);
          const anchor = muscle?.origin ?? centre;
          if (u < 0.44) drop(via(out.at(1), anchor, near, u / 0.44));
          else if (u < 0.6) drop(mix(near, far, (u - 0.44) / 0.16));
          else drop(via(far, anchor, back.at(0), (u - 0.6) / 0.4));
        } else if (t < 3.31) {
          if (part.out) drop(back.at((t - 2.32) / 0.99, part.back));
        } else if (t < 4.15) drop(along(lung.route, (t - 3.31) / 0.84));
        else drop(channels.air.at((t - 4.15) / 0.83, flow.oxygen));
      }
    }
    beat('arm');
    beat('leg');
    for (const offset of [0, 1.41]) {
      const t = (seconds + offset) % 2.82;
      drop(t < 1.35 ? along(food.route, t / 1.35) : channels.gut.at((t - 1.35) / 1.47, flow.nutrients));
    }
    if (flow.stomach) drop(channels.stomach.at((seconds % 1.6) / 1.6));
    cells.forEach((node, i) => { node.visible = !preview && i < used; });
    glints.forEach((node, i) => { node.visible = preview && i < used; });
    stops.forEach((node, i) => { node.visible = i < blocked; });
  }
  return { display, channels, outlet };
}
