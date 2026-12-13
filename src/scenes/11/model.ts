/** The geometry, hit areas, storyboard and performance share this board. */
export type Point = { x: number; y: number };
export const p = (x: number, y: number): Point => ({ x, y });
export const mix = (a: Point, b: Point, t: number) => p(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const width = 1024, height = 768;
export const elbow = p(669, 361), knee = p(318, 573);
export const shoulder = p(487, 361), hip = p(304, 490);
export const heart = p(343, 351), mouth = p(276, 183);
export const loose = p(565, 453);
export const pieStart = p(926, 176);
export const halfTube = 36;

export type Take = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Level = Exclude<Take, 0>;
export const levels: Level[] = [1, 2, 3, 4, 5, 6, 7, 8];
export type Move = 'high' | 'low' | 'kick' | 'back';
export type Pin = Move | 'high2' | 'low2';
export type Tube = 'air' | 'gut' | 'stomach' | 'arm' | 'leg' | 'armBack' | 'legBack' | 'fork';
export type Site = Pin | Tube | 'shin';
export type Part = {
  kind: 'muscle' | 'tube' | 'bone';
  site: Site | null;
  rack: Point;
  fixed: boolean;
};
export type Board = {
  take: Take;
  beats: Move[][];
  pins: Pin[];
  gaps: Tube[];
  parts: Part[];
  /** The camera can pull out the arm bone for an interview prediction. */
  missingArm?: boolean;
};
export const angle = { high: -Math.PI * 0.267, low: Math.PI * 0.267, kick: -1.12, back: 1.12 };
export const armPins: Pin[] = ['high', 'low', 'high2', 'low2'];
export const pins: Pin[] = [...armPins, 'kick', 'back'];
export const pipes: Tube[] = ['air', 'gut', 'stomach', 'arm', 'leg', 'armBack', 'legBack', 'fork'];
const sources: Tube[] = ['air', 'gut', 'stomach', 'arm', 'leg'];
const split: Tube[] = ['arm', 'leg', 'fork'];
const returns: Tube[] = ['armBack', 'legBack'];
const muscle = (pin: Pin | null, rack: Point, fixed = false): Part =>
  ({ kind: 'muscle', site: pin, rack, fixed });
const sewn = (pin: Pin) => muscle(pin, p(0, 0), true);
const tube = (site: Tube | null, x = 686, y = 577): Part => ({ kind: 'tube', site, rack: p(x, y), fixed: false });
const bone = (x: number, y: number): Part => ({ kind: 'bone', site: null, rack: p(x, y), fixed: false });
export const armMove = (m: Move) => m === 'high' || m === 'low';
export const side = (site: Pin): Move => site === 'high2' ? 'high' : site === 'low2' ? 'low' : site;
export const armPin = (site: Pin) => armMove(side(site));

/** Take 0 is the separate boot rehearsal. Each snap point can hold one
 * hook. Opposite sides of one bone can each take two hooks. */
export function board(take: Take): Board {
  switch (take) {
    case 0: return { take, beats: [['kick']], pins: ['kick', 'back'], gaps: [],
      parts: [muscle(null, p(588, 539))] };
    case 1: return { take, beats: [['high']], pins: ['high', 'low'], gaps: [],
      parts: [muscle(null, loose)] };
    case 2: return { take, beats: [['low']], pins: ['high2', 'low', 'low2'], gaps: [],
      parts: [sewn('high'), muscle(null, p(566, 398))] };
    case 3: return { take, beats: [['back'], ['kick', 'high']], pins: [...armPins, 'kick'], gaps: [],
      parts: [sewn('back'), muscle(null, p(609, 567)), muscle(null, p(772, 567)), bone(899, 567)] };
    case 4: return { take, beats: [['kick']], pins: [], gaps: ['arm', 'armBack', 'leg', 'legBack'],
      parts: [sewn('high'), sewn('kick'), tube('arm'), tube('armBack')] };
    case 5: return { take, beats: [['low'], ['high']], pins: ['high2', 'low', 'low2'],
      gaps: sources, parts: [sewn('high'), sewn('kick'), muscle('high2', p(567, 556)),
        tube('arm'), tube('leg'), tube(null, 694)] };
    // One spare link after joining the two sources. An outlet to one
    // limb wastes it. The junction beyond the middle gap serves both.
    case 6: return { take, beats: [['kick'], ['high'], ['low']], pins, gaps: [...sources, 'fork'],
      parts: [muscle(null, p(607, 583)), muscle(null, p(770, 583)), muscle(null, p(933, 583)),
        tube(null, 553, 482), tube(null, 789, 482), tube(null, 937, 482)] };
    // Two simultaneous pairs. The direct paths look fine on the way out,
    // but both muscles need a way home too.
    case 7: return { take, beats: [['kick', 'high'], ['back', 'low']], pins: [...armPins, 'back'],
      gaps: [...split, ...returns], parts: [sewn('kick'), muscle('high', p(597, 567)),
        muscle('high2', p(758, 567)), muscle(null, p(917, 567)), tube('arm'), tube('leg'), tube(null, 601)] };
    // Eight ends with a bell reprise. Repair the missing support and
    // choreograph four pulls with five lengths of tubing.
    case 8: return { take, beats: [['back'], ['kick', 'high'], ['back', 'low']], pins: [...armPins, 'kick'],
      gaps: [...sources, 'fork', ...returns], parts: [sewn('back'), muscle('low', p(600, 576)),
        muscle('low2', p(762, 576)), muscle(null, p(928, 576)), bone(566, 576),
        tube('air'), tube('stomach'), tube('arm'), tube('legBack'), tube(null, 729)] };
  }
}

export function swing(axis: Point, dx: number, dy: number, turn: number) {
  return p(axis.x + Math.cos(turn) * dx - Math.sin(turn) * dy,
    axis.y + Math.sin(turn) * dx + Math.cos(turn) * dy);
}
export function socket(site: Site, turn = 0): Point {
  switch (site) {
    case 'high': return swing(elbow, 43, -54, turn);
    case 'low': return swing(elbow, 43, 54, turn);
    case 'high2': return swing(elbow, -8, -139, turn);
    case 'low2': return swing(elbow, -17, 115, turn);
    case 'kick': return swing(knee, 49, 19, turn);
    case 'back': return swing(knee, -49, 19, turn);
    case 'shin': return p(318, 634);
    case 'fork': return p(427, 303);
    case 'arm': return p(433, 236);
    case 'armBack': return p(433, 370);
    case 'leg': return p(451, 475);
    case 'legBack': return p(379, 446);
    case 'air': return p(266, 294);
    case 'gut': return p(265, 466);
    case 'stomach': return p(275, 375);
  }
}

export function tendon(pin: Pin) {
  switch (pin) {
    case 'back': return p(280, 508);
    case 'kick': return p(354, 508);
    case 'high': return p(500, 340);
    case 'high2': return p(500, 285);
    case 'low': return p(500, 382);
    case 'low2': return p(500, 437);
  }
}
export function pinMotion(pin: Pin, arm: number, leg: number) {
  return socket(pin, armPin(pin) ? arm : leg);
}
export const vertical = (tube: Site) => tube === 'leg' || tube === 'legBack' || tube === 'shin';
export function ends(tube: Tube) {
  const { x, y } = socket(tube);
  const a = vertical(tube) ? p(x, y - halfTube) : p(x - halfTube, y);
  const b = vertical(tube) ? p(x, y + halfTube) : p(x + halfTube, y);
  return tube === 'armBack' || tube === 'legBack' ? [b, a] : [a, b];
}
export const atRest = (b: Board, site: Site) =>
  socket(site, b.take === 2 && armPins.includes(site as Pin) ? angle.high : 0);
export const grip = (b: Board, part: Part) => part.site ? atRest(b, part.site) : part.rack;
export const tether = (b: Board, item: Part) =>
  item.kind === 'muscle' && (b.take === 1 || b.take === 2) && !item.site;

function gapDistance(pos: Point, centre: Point, upright: boolean) {
  const x = Math.max(0, Math.abs(pos.x - centre.x) - (upright ? 0 : halfTube));
  const y = Math.max(0, Math.abs(pos.y - centre.y) - (upright ? halfTube : 0));
  return Math.hypot(x, y);
}

export function pick(b: Board, pos: Point, radius: number): number {
  let item = -1, closest = radius;
  b.parts.forEach((part, index) => {
    if (part.fixed) return;
    const tip = grip(b, part);
    const d = part.kind !== 'muscle' ? gapDistance(pos, tip, !!part.site && vertical(part.site)) :
      !part.site && !tether(b, part) ? gapDistance(pos, p(tip.x - 17, tip.y), false) : dist(pos, tip);
    if (d < closest) { closest = d; item = index; }
  });
  // A small hook takes priority over a nearby muscle belly.
  if (item >= 0) return item;
  b.parts.forEach((part, index) => {
    if (part.fixed || part.kind !== 'muscle' || (!part.site && !tether(b, part))) return;
    const a = part.site ? tendon(part.site as Pin) : tendon('low');
    const tip = grip(b, part), dx = tip.x - a.x, dy = tip.y - a.y;
    const t = ((pos.x - a.x) * dx + (pos.y - a.y) * dy) / (dx * dx + dy * dy);
    const d = dist(pos, mix(a, tip, Math.max(0.18, Math.min(1, t))));
    if (d < closest) { closest = d; item = index; }
  });
  return item;
}

export const choices = (b: Board, part: Part): readonly Site[] => part.kind === 'muscle' ? b.pins :
  part.kind === 'bone' ? ['shin'] : b.gaps;
export function nearest(b: Board, index: number, pos: Point, radius: number) {
  const part = b.parts[index];
  let best = radius, match: Site | null = null;
  for (const site of choices(b, part)) {
    if (b.parts.some((q, i) => i !== index && q.site === site)) continue;
    const centre = atRest(b, site);
    const d = part.kind === 'muscle' ? dist(pos, centre) : gapDistance(pos, centre, vertical(site));
    if (d < best) { best = d; match = site; }
  }
  return match;
}
export function attach(b: Board, index: number, site: Site | null) {
  const part = b.parts[index];
  if (!part || part.fixed || !site || part.site === site || !choices(b, part).includes(site) ||
      b.parts.some(q => q.site === site)) return false;
  part.site = site;
  return true;
}

export const clamp = (t: number) => Math.max(0, Math.min(1, t));
export function ease(t: number, start: number, duration: number) {
  const x = clamp((t - start) / duration);
  return x * x * (3 - 2 * x);
}
