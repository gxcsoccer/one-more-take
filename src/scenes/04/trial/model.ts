import { clamp01, mix, sensor, settle, type Water } from '../../../sim/heat';

export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Jug = 'plain' | 'red' | 'cup' | 'gold' | 'sea' | 'short' | 'mint' | 'deep';
export type Item = Jug | 'stone';
export type Prop = Item | 'probe';
export const heatSpots = ['sun', 'blanket', 'stove', 'lamp', 'fire'] as const;
export type Source = typeof heatSpots[number];
export const sockets = ['left', 'middle', 'right'] as const;
export type Socket = typeof sockets[number];
export type Place = Socket | Source;
export type Move = Place | Item | 'home';
export type Phase = 'edit' | 'warm' | 'lift' | 'pour' | 'settle' | 'drop' | 'exchange' | 'react' | 'result';
export type Mood = 'cold' | 'right' | 'hot';
export interface Point { x: number; y: number }
export const band = { low: 36, high: 38.5 };
export const rival = { start: 24, band: { low: 29, high: 31.5 } };
export const inside = (n: number, zone = band) => n >= zone.low && n <= zone.high;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const parts = (id: Jug) => id === 'cup' ? .25 : id === 'short' ? 2 : 4;
export const start: Record<Level, number> = { 1: 30, 2: 33, 3: 30, 4: 24, 5: 37, 6: 30, 7: 26 };
const mystery: Jug[] = ['plain', 'red', 'sea'];
export const tray: Record<Level, Item[]> = {
  1: mystery, 2: ['plain', 'sea', 'red', 'cup'], 3: ['gold', 'red', 'plain'],
  4: ['gold', 'short', 'plain'], 5: ['stone'], 6: ['gold'], 7: ['gold', 'short', 'cup'],
};
// The first jug changes the correction. On an album reshoot every colour
// changes role, but the amount of water and the green band stay the same.
const toeRefills = { deep: 10, sea: 20, mint: 30, cup: 20 };
type Supplies = Partial<Record<Item, number>>;
const toeOrders: Supplies[] = [
  { plain: 52, gold: 60, red: 70 },
  { plain: 68, gold: 53, red: 59 },
  { plain: 61, gold: 69, red: 51 },
].map(first => ({ ...first, ...toeRefills }));
// The paper strip can stop below, inside or above the band. This time
// there is a warm jug, a half-size cold jug and a small cup.
const stripRefills = { red: 49, short: 14, cup: 16 };
const hidden: Supplies[] = [41, 54, 65].map(gold => ({ gold, ...stripRefills }));
export const corrections = Object.keys(toeRefills) as Jug[];
const stripJugs = Object.keys(stripRefills) as Jug[];
export const refills = (n: Level) => n === 6 ? stripJugs : corrections;
export const rack = (n: Level): readonly Socket[] =>
  n === 4 ? sockets : n === 5 ? [] : n === 7 ? ['left', 'right'] : ['right'];
export const sites = (n: Level): readonly Source[] =>
  n === 4 ? heatSpots : n === 7 ? ['stove', 'fire'] : heatSpots.slice(0, n === 5 ? 3 : 0);
export const isSource = (s?: string): s is Source => heatSpots.some(h => h === s);
export const isSocket = (s?: string): s is Socket => sockets.some(h => h === s);
export const dwell = 3;

export interface Probe { item: Jug; age: number; from: number }
type Readings = Partial<Record<Jug, number>>;
interface Pour { item: Jug; site: Place; slot: Socket; source: number; supply: number; amount: number }
export interface Board {
  level: Level;
  variant: number;
  at: Partial<Record<Item, Place>>;
  order: Item[];
  hot: Jug;
  column: number;
  probe?: Probe;
  reads: Readings;
  partial: Readings;
  first?: Pour;
  // Rack reservations follow their jug, independently of the heat spots.
  routes: Partial<Record<Item, Socket>>;
  pen: number;
}
type Order = Pick<Board, 'level' | 'variant'>;
function deal(level: Level, variant: number): Board {
  const hot = mystery[level === 1 ? variant : 0];
  const b: Board = { level, variant, hot, at: {}, routes: {}, pen: 0, order: [...tray[level]], column: 24, reads: {}, partial: {} };
  if (level === 4) b.order.forEach((id, i) => b.at[id] = sockets[i]);
  if (level === 6) b.at.gold = 'right';
  return b;
}

const variants = (level: Level) => level === 1 ? mystery.length : level === 3 ? toeOrders.length
  : level === 6 ? hidden.length : level === 7 ? 2 : 1;
const pick = (count: number, draw: number) => Math.min(count - 1, Math.floor(draw * count));
export function board(level: Level, draw = Math.random()) {
  return deal(level, level === 1 || level === 6 ? pick(variants(level), draw) : 0);
}

// Pass the previous board or its evidence. A new photo gets a clean rack
// and a different order. Replaying the same film must never draw again.
export function reshoot({ level, variant }: Order, draw = Math.random()) {
  const count = variants(level);
  return deal(level, count === 1 ? 0 : (variant + 1 + pick(count - 1, draw)) % count);
}

// Keep the starting water with its target. Swapping the bands alone
// would leave no way to bring the left bath into the cooler range.
export function orders({ level, variant }: Order) {
  const warm = { start: start[level], band };
  return level === 7 && variant === 1 ? { left: rival, right: warm } : { left: warm, right: rival };
}

export function initial(b: Board, item: Item) {
  if (b.level === 1) return item === b.hot ? 52 : 20;
  if (b.level === 4 || b.level === 7) return 24;
  if (b.level === 3 || b.level === 6) {
    const supply = (b.level === 3 ? toeOrders : hidden)[b.variant][item];
    if (supply != null) return supply;
  }
  if (item === 'red') return 34;
  if (b.level === 5) return 20;
  return item === 'plain' ? 45 : item === 'cup' ? 80 : 20;
}
export function withdraw(b: Board) {
  const p = b.probe;
  if (!p) return;
  if (p.age < dwell && b.reads[p.item] == null) b.partial[p.item] = b.column;
  delete b.probe;
}
export function dip(b: Board, item: Item) {
  if (b.level !== 1 || item === 'stone' || !mystery.includes(item)) return;
  withdraw(b);
  b.probe = { item, age: 0, from: b.column };
}
export function sample(b: Board, dt: number) {
  const p = b.probe;
  if (!p || p.age >= dwell) return false;
  p.age = Math.min(dwell, p.age + dt);
  b.column = sensor(p.from, initial(b, p.item), p.age * settle / dwell);
  if (p.age < dwell) return false;
  b.reads[p.item] = initial(b, p.item);
  delete b.partial[p.item];
  return true;
}

export const occupant = (b: Board, site: Place) => b.order.find(id => b.at[id] === site);
export function seat(b: Board, item: Item) {
  if (b.level === 7) return b.routes[item];
  if (b.level === 4) return sockets[b.order.indexOf(item)];
  const at = b.at[item];
  return isSocket(at) ? at : undefined;
}
function swap(b: Board, a: Item, c: Item) {
  const i = b.order.indexOf(a), j = b.order.indexOf(c);
  [b.order[i], b.order[j]] = [b.order[j], b.order[i]];
}
// Only an explicit drop on a rack can reserve a bath. The heater carries
// no implied address. A pot left on it without a badge stays out of the shot.
export const assigned = (b: Board, socket: Socket) => b.order.find(id => b.routes[id] === socket);
function plan(b: Board, item: Item, dest: Move) {
  const from = b.at[item], tub = b.routes[item];
  if (dest === 'home') {
    delete b.routes[item];
    delete b.at[item];
    return;
  }
  if (isSocket(dest) && rack(7).includes(dest)) {
    const other = assigned(b, dest);
    if (other && other !== item) {
      if (tub) b.routes[other] = tub;
      else delete b.routes[other];
      if (isSocket(b.at[other])) {
        if (tub) b.at[other] = tub;
        else delete b.at[other];
      }
    }
    b.routes[item] = dest;
    // A second drop on the same rack brings it back off the heater.
    if (!isSource(from) || dest === tub) b.at[item] = dest;
    return;
  }
  if (!isSource(dest) || !sites(7).includes(dest) || from === dest) return;
  const other = occupant(b, dest);
  if (other) {
    const back = isSource(from) ? from : b.routes[other];
    if (back) b.at[other] = back;
    else delete b.at[other];
  }
  b.at[item] = dest;
}
export function place(b: Board, item: Item, dest: Move) {
  if (!b.order.includes(item) || b.first?.item === item) return;
  if (b.level === 7) return plan(b, item, dest);
  const from = b.at[item];
  if (b.probe?.item === item) withdraw(b);
  if (item === 'stone') {
    if (isSource(dest) && sites(5).includes(dest)) b.at.stone = dest;
    else if (dest === 'home') delete b.at.stone;
    return;
  }
  if (dest === 'home') {
    if (b.level === 4) b.at[item] = seat(b, item);
    else delete b.at[item];
    return;
  }
  if (!isSocket(dest) && !isSource(dest)) {
    // Release over a second occupied coaster. The two props trade actual positions.
    if (b.level >= 4 || item === dest || b.first?.item === dest || !b.order.includes(dest)) return;
    if (b.probe?.item === dest) withdraw(b);
    const other = b.at[dest];
    swap(b, item, dest);
    if (from) b.at[dest] = from; else delete b.at[dest];
    if (other) b.at[item] = other; else delete b.at[item];
    return;
  }
  if (isSource(dest) ? b.level !== 4 : !rack(b.level).includes(dest)) return;
  if (from === dest) return;
  const displaced = occupant(b, dest);
  if (b.probe?.item === displaced) withdraw(b);
  if (displaced) {
    if (from) b.at[displaced] = from;
    else { delete b.at[displaced]; swap(b, item, displaced); }
  }
  b.at[item] = dest;
  if (b.level === 4) {
    // Reserve a distinct return socket even while all three are away.
    for (const id of [item, displaced]) {
      const s = id && b.at[id];
      if (id && isSocket(s)) swap(b, id, b.order[sockets.indexOf(s)]);
    }
  }
}
export const full = (b: Board) => b.level === 7 ? rack(7).every(s => !!assigned(b, s))
  : b.level === 4 || b.level === 5 || !!occupant(b, 'right');

// End readings for one exposure on this set. Heat sources differ, and
// a smaller mass of water warms faster on the same source.
const exposure = {
  sun: [31, 34], blanket: [24, 24], stove: [53, 55], lamp: [24, 24], fire: [62, 71],
} as const;
export const warmed = (b: Board, item: Item) => {
  const site = b.at[item];
  if (item === 'stone') return site === 'stove' ? 40 : site === 'sun' ? 26 : 20;
  if (item === 'cup' && (site === 'fire' || site === 'stove')) return site === 'fire' ? 80 : 72;
  return isSource(site) ? exposure[site][item === 'short' ? 1 : 0] : initial(b, item);
};
export function bathWater(b: Board): Water {
  const water = { celsius: orders(b).left.start, parts: 8 };
  return b.first ? mix(water, b.first.supply, b.first.amount) : water;
}
export function temperature(value: number, zone = band): Mood {
  return inside(value, zone) ? 'right' : value < zone.low ? 'cold' : 'hot';
}
export const gap = (value: number, zone = band) => Math.max(0, zone.low - value, value - zone.high);
export const farOff = (value: number, zone = band) => gap(value, zone) > 4;
export const closeCall = (value: number, zone = band) => gap(value, zone) <= 1.5;

// The first pour finishes while the pen is moving. Give the nib a steady
// speed up to the flat section. Easing to a stop made the last decimal
// look settled almost a second early. Both pours fit the nine-second strip.
export const stroke = 5.75, flat = stroke + .63, openAt = 1.13;
export function runPen(b: Board, seconds: number) {
  if (b.level !== 6 || !b.first || b.pen >= flat) return false;
  const was = b.pen;
  b.pen = Math.min(flat, b.pen + seconds);
  return was < stroke && b.pen >= stroke;
}
export const penReading = (to: number, age: number) => start[6] + (to - start[6]) * clamp01(age / stroke);
export const waiting = (b: Board) => b.level === 6 && !!b.first && b.pen < stroke;

// The stone stores as much heat per degree as three portions of water.
// This is a heat capacity, never added to the tub's water level.
export const stoneCapacity = 3;
export function exchange(water: Water, stone: number, fraction: number) {
  const equilibrium = (water.celsius * water.parts + stone * stoneCapacity) / (water.parts + stoneCapacity);
  const at = (n: number) => fraction >= 1 ? equilibrium : n + (equilibrium - n) * clamp01(fraction);
  return { water: { parts: water.parts, celsius: at(water.celsius) }, stone: at(stone) };
}

// Time and temperature in the two segments of one continuous recording.
export function trace(before: number, after: number, pen: number, second?: number, span = 1.02) {
  const first = second == null ? after : before;
  const atTurn = penReading(first, pen);
  const length = span + 1.27;
  const elapsed = Math.min(length + .31, second ?? 0);
  const reading = second == null ? atTurn : atTurn + (after - atTurn) * smooth(elapsed / length);
  return { first, pen, atTurn, after, elapsed, length, reading };
}
export function paper(b: Board) {
  if (b.level !== 6) return;
  return trace(start[6], bathWater(b).celsius, b.pen);
}

export function take(b: Board) {
  if (!full(b)) return;
  const { level, first } = b;
  const { left, right } = orders(b);
  const toe = (level === 3 || level === 6) && !first;
  const recording = level === 6, duet = level === 7;
  const now: Pour[] = [];
  for (const item of b.order) {
    if (item === 'stone' || item === first?.item) continue;
    const site = b.at[item], slot = seat(b, item);
    if (site && slot) now.push({ item, site, slot, source: initial(b, item),
      supply: warmed(b, item), amount: parts(item) });
  }
  const pours = first ? [first, ...now] : now;
  const before = bathWater(b), pouring = now.length > 0;
  const fill = (portion: number, small = false) => {
    const base = small ? { parts: 8, celsius: right.start } : before;
    return now.reduce((w, p) => duet && (p.slot === 'right') !== small ? w
      : mix(w, p.supply, p.amount * portion), base);
  };
  const mixed = fill(1);
  const other = duet ? fill(1, true) : undefined;
  const second = other && { before: right.start, band: { ...right.band }, after: other.celsius,
    mood: temperature(other.celsius, right.band), far: farOff(other.celsius, right.band) };
  const toy = level === 5 ? { site: b.at.stone, initial: initial(b, 'stone'), supply: warmed(b, 'stone') } : undefined;
  const after = toy ? exchange(mixed, toy.supply, 1).water : mixed;
  const mood = temperature(after.celsius, left.band), far = farOff(after.celsius, left.band);
  const readings = { ...b.reads }, partial = { ...b.partial };
  const guessed = level === 1 && readings[now[0].item] == null;
  const early = (guessed && partial[now[0].item] != null) || waiting(b);
  const passed = !toe && mood === 'right' && !guessed && !early && (!second || second.mood === 'right');
  const recorded = recording && first ? { pen: b.pen, atClap: penReading(before.celsius, b.pen) } : undefined;
  const evidence = { level, variant: b.variant, pours, readings, partial, second, recorded, before: left.start, band: { ...left.band },
    interim: first && before.celsius, after: after.celsius, mood, guessed, early, passed, toy, mixed: mixed.celsius };

  const heatFirst = level === 4 || !!toy?.site || duet && Object.values(b.at).some(isSource);
  const liftAt = heatFirst ? 2.45 : 0;
  const tipAt = liftAt + (level === 4 || duet && heatFirst ? .71 : .12);
  const flowAt = tipAt + .51;
  const fall = .17, travel = .32;
  const span = now.every(p => p.item === 'cup') ? .38 : 1.02;
  const fullAt = pouring ? flowAt + fall + travel + span : tipAt;
  const flowStart = flowAt + fall + travel;
  const dropAt = fullAt + (recorded ? 1.6 : pouring ? .51 : .1);
  const contactAt = dropAt + 1.04;
  const meetAt = contactAt + 3.26;
  const reactAt = toy ? meetAt + .6 : dropAt;
  const waveAt = reactAt + 2.34;
  const end = recording && toe ? flowStart + openAt
    : duet ? waveAt + (passed ? 5.42 : .4) : reactAt + (toe ? 1.6 : 1.98);
  function frame(at: number) {
    const phase: Phase = at >= end ? 'result' : at < liftAt ? 'warm' : at < tipAt ? 'lift' : at < fullAt ? 'pour'
      : at < dropAt ? 'settle' : toy && at < contactAt ? 'drop' : toy && at < meetAt ? 'exchange'
      : at < reactAt ? 'settle' : 'react';
    const heat = heatFirst ? clamp01((at - .11) / 1.95) : 0;
    const lift = level === 4 || duet && heatFirst ? smooth((at - liftAt) / (tipAt - liftAt)) : 1;
    const progress = pouring ? smooth((at - tipAt) / .51) * (1 - smooth((at - flowAt - span) / .56)) : 0;
    const front = pouring ? clamp01((at - flowAt) / fall) : 0;
    const tail = pouring ? clamp01((at - flowAt - span) / fall) : 0;
    const run = at - flowAt - fall;
    const reach = pouring ? clamp01(run / travel) : 0, clear = pouring ? clamp01((run - span) / travel) : 0;
    const portion = clamp01((run - travel) / span);
    const filled = fill(portion);
    const read = Math.min(portion, smooth((run - travel) / (span + dropAt - fullAt)));
    const flight = smooth((at - dropAt) / (contactAt - dropAt));
    const elapsed = clamp01((at - contactAt) / (meetAt - contactAt));
    const change = 1 - (1 - elapsed) ** 2;
    const transfer = toy && at >= contactAt ? exchange(mixed, toy.supply, change) : undefined;
    const stone = toy && {
      flight, elapsed, reading: transfer?.stone ?? toy.initial + (toy.supply - toy.initial) * heat,
      direction: at < contactAt || at >= meetAt ? 0 : Math.sign(mixed.celsius - toy.supply),
    };
    const wave = duet && passed ? Math.max(0, at - waveAt) : 0;
    const half = other && second && {
      ...second, water: fill(portion, true), reading: right.start + (other.celsius - right.start) * read,
      reaction: Math.max(0, at - reactAt - .34), ready: at >= reactAt + .34,
    };
    const drawing = Math.max(0, at - flowStart);
    const pen = recorded ? Math.min(flat, recorded.pen + Math.min(at, flowStart))
      : Math.min(openAt, drawing);
    const ink = recording ? trace(before.celsius, mixed.celsius, pen, recorded && drawing, span) : undefined;
    return {
      phase, heat, lift, progress, front, tail, reach, clear, toe, far, guessed, early, stone, ink, half, wave,
      water: transfer?.water ?? filled,
      reading: ink?.reading ?? transfer?.water.celsius ?? before.celsius + (mixed.celsius - before.celsius) * read,
      reaction: Math.max(0, at - reactAt), mood: (at >= reactAt ? mood : '') as Mood | '',
      review: Math.max(0, at - end),
    };
  }
  return { evidence, mood, passed, toe, far, pouring, frame, liftAt, flowAt, fullAt, contactAt, meetAt, reactAt, waveAt, end };
}
export type Take = NonNullable<ReturnType<typeof take>>;
export type Frame = ReturnType<Take['frame']>;

// Only feed fully watched shots into this check. Warming a different size
// on the same source, or reversing the stone's heat flow, is a new sight.
export function needsFullExposure(shot: Take, watched: readonly Take['evidence'][]) {
  const { level, pours, toy, mixed } = shot.evidence;
  const earlier = watched.filter(e => e.level === level);
  if (!earlier.length) return true;
  if (level === 4) {
    return pours.some(p => isSource(p.site) &&
      !earlier.some(e => e.pours.some(q => q.site === p.site && q.amount === p.amount)));
  }
  if (toy) return !earlier.some(e => e.toy && Math.sign(e.toy.supply - e.mixed) === Math.sign(toy.supply - mixed));
  return false;
}

export function afterToe(b: Board, shot: Take): Board {
  if (!shot.toe || b.first) throw new Error('Not a first pour');
  const first = shot.evidence.pours[0];
  return { ...b, order: [...refills(b.level), first.item], first, at: {}, pen: b.level === 6 ? openAt : 0 };
}

// The line and the hand consult exactly the same observation. Show weak
// sources one at a time, in table order. Never indicate a solution.
export function cause(t: Take, review = 0): { item: Item; site?: Place } | undefined {
  const { mood, level, pours, toy } = t.evidence;
  if (t.passed || t.toe) return;
  if (level === 5) return { item: 'stone', site: toy?.site };
  if (level === 3 || level === 6) return pours[1];
  if (level === 7) {
    const jug = pours.find(p => p.slot === (mood === 'right' ? 'right' : 'left'));
    return jug && { item: jug.item };
  }
  if (level === 4 && mood === 'cold') {
    const weak = ['blanket', 'lamp', 'sun'].flatMap(s => pours.filter(p => p.site === s));
    const i = Math.min(weak.length - 1, Math.floor(review / 4.6));
    return weak[i] ?? pours.find(p => p.supply < band.low);
  }
  return [...pours].sort((a, b) => (mood === 'hot' ? -1 : 1) *
    ((a.supply - band.low) * a.amount - (b.supply - band.low) * b.amount))[0];
}
