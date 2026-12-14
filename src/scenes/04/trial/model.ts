import { clamp01, mix, sensor, settle, type Water } from '../../../sim/heat';

export type Level = 1 | 2 | 3 | 4;
export type Item = 'plain' | 'red' | 'cup' | 'gold' | 'sea' | 'short';
export type Prop = Item | 'probe';
export const heatSpots = ['sun', 'blanket', 'stove', 'lamp', 'fire'] as const;
export type Source = typeof heatSpots[number];
export const sockets = ['left', 'middle', 'right'] as const;
export type Socket = typeof sockets[number];
export type Place = Socket | Source;
export type Phase = 'edit' | 'warm' | 'lift' | 'pour' | 'settle' | 'react' | 'result';
export type Mood = 'cold' | 'right' | 'hot';
export interface Point { x: number; y: number }
export const band = { low: 36, high: 38.5 };
export const inside = (n: number) => n >= band.low && n <= band.high;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const parts = (id: Item) => id === 'cup' ? .25 : id === 'short' ? 2 : 4;
export const start: Record<Level, number> = { 1: 30, 2: 33, 3: 35.5, 4: 24 };
export const tray: Record<Level, Item[]> = {
  1: ['plain', 'red'], 2: ['plain', 'sea', 'cup'],
  3: ['gold', 'sea', 'plain', 'cup'], 4: ['gold', 'short', 'plain'],
};
export const rack = (n: Level) => sockets.slice(n < 3 ? 2 : n === 3 ? 1 : 0);
export const isSource = (s?: string): s is Source => heatSpots.some(h => h === s);

export interface Probe { item: Item; age: number; from: number }
export interface Board {
  level: Level;
  at: Partial<Record<Item, Place>>;
  hot: 'plain' | 'red';
  column: number;
  probe?: Probe;
  reads: Partial<Record<Item, number>>;
}
export function board(level: Level, draw = Math.random()): Board {
  const b: Board = { level, hot: draw < .5 ? 'plain' : 'red', at: {}, column: 24, reads: {} };
  if (level === 4) tray[4].forEach((id, i) => b.at[id] = sockets[i]);
  return b;
}
export function initial(b: Board, item: Item) {
  if (b.level === 1) return item === b.hot ? 52 : 20;
  if (b.level === 4) return 24;
  if (item === 'cup') return b.level === 2 ? 80 : 60;
  return item === 'plain' ? 45 : item === 'sea' ? 20 : 60;
}
export function dip(b: Board, item: Item) {
  if (b.level !== 1 || !tray[1].includes(item)) return;
  b.probe = { item, age: 0, from: b.column };
}
export function sample(b: Board, dt: number) {
  const p = b.probe;
  if (!p || p.age >= settle) return false;
  p.age = Math.min(settle, p.age + dt);
  b.column = sensor(p.from, initial(b, p.item), p.age);
  if (p.age < settle) return false;
  b.reads[p.item] = initial(b, p.item);
  return true;
}

export function occupant(b: Board, site: Place) {
  return tray[b.level].find(id => b.at[id] === site);
}
export function seat(b: Board, item: Item) {
  // In the fourth take, a jug keeps its own place on the rack while away.
  // The three return automatically after the time lapse.
  return b.level === 4 ? sockets[tray[4].indexOf(item)] : b.at[item] as Socket | undefined;
}
export function place(b: Board, item: Item, dest: Place | 'home') {
  if (!tray[b.level].includes(item)) return;
  delete b.probe;
  const from = b.at[item];
  if (dest === 'home' || (b.level === 4 && !isSource(dest))) {
    if (b.level === 4) b.at[item] = seat(b, item);
    else delete b.at[item];
    return;
  }
  if (isSource(dest) ? b.level !== 4 : !rack(b.level).includes(dest)) return;
  if (from === dest) return;
  const displaced = occupant(b, dest);
  if (displaced) {
    if (b.level === 4) b.at[displaced] = isSource(from) ? from : seat(b, displaced);
    else if (from) b.at[displaced] = from;
    else {
      const open = rack(b.level).find(name => !occupant(b, name));
      if (open) b.at[displaced] = open;
      else delete b.at[displaced];
    }
  }
  b.at[item] = dest;
}
export const full = (b: Board) => rack(b.level).every(s => tray[b.level].some(id => seat(b, id) === s));

// These are the observed end temperatures of these props in one fixed
// time lapse. The smaller jug heats faster, the larger transfers more
// energy. Only a lit element and fire can make a hot jug in this shot.
const exposure = {
  sun: [30, 33], blanket: [24, 24], stove: [56, 65], lamp: [24, 24], fire: [61, 74],
} as const;
export const warmed = (b: Board, item: Item) => {
  const site = b.at[item];
  return isSource(site) ? exposure[site][item === 'short' ? 1 : 0] : initial(b, item);
};

export function take(b: Board) {
  if (!full(b)) return;
  const level = b.level;
  const pours = tray[level].filter(id => b.at[id]).map(item => ({
    item, site: b.at[item]!, slot: seat(b, item)!, source: initial(b, item),
    supply: warmed(b, item), amount: parts(item),
  }));
  const before: Water = { celsius: start[level], parts: 8 };
  const fill = (portion: number) => pours.reduce((w, p) => mix(w, p.supply, p.amount * portion), before);
  const after = fill(1);
  const mood: Mood = inside(after.celsius) ? 'right' : after.celsius < band.low ? 'cold' : 'hot';
  const liftAt = level === 4 ? 2.45 : 0;
  const tipAt = level === 4 ? liftAt + .71 : .12;
  const flowAt = tipAt + .51;
  const fall = .17;
  const travel = .32;
  const span = pours.every(p => p.item === 'cup') ? .38 : 1.02;
  const fullAt = flowAt + fall + travel + span;
  const reactAt = fullAt + .51;
  const end = reactAt + 1.98;
  const readings = { ...b.reads };
  const guessed = level === 1 && !Object.keys(readings).length;
  const evidence = { level, pours, readings, before: before.celsius, after: after.celsius, mood, guessed };
  function frame(at: number) {
    const phase: Phase = at < liftAt ? 'warm' : at < tipAt ? 'lift' : at < fullAt ? 'pour'
      : at < reactAt ? 'settle' : at < end ? 'react' : 'result';
    const heat = level === 4 ? clamp01((at - .11) / 1.95) : 0;
    const lift = level === 4 ? smooth((at - liftAt) / (tipAt - liftAt)) : 1;
    const progress = smooth((at - tipAt) / .51) * (1 - smooth((at - flowAt - span) / .56));
    const front = clamp01((at - flowAt) / fall), tail = clamp01((at - flowAt - span) / fall);
    const run = at - flowAt - fall;
    const reach = clamp01(run / travel), clear = clamp01((run - span) / travel);
    const portion = clamp01((run - travel) / span);
    const water = fill(portion);
    const read = Math.min(portion, smooth((run - travel) / (span + reactAt - fullAt)));
    return {
      phase, heat, lift, progress, front, tail, reach, clear, water,
      reading: before.celsius + (after.celsius - before.celsius) * read,
      reaction: Math.max(0, at - reactAt), mood: (at >= reactAt ? mood : '') as Mood | '',
    };
  }
  return { evidence, mood, frame, liftAt, flowAt, fullAt, reactAt, end };
}
export type Take = NonNullable<ReturnType<typeof take>>;
export type Frame = ReturnType<Take['frame']>;

export function cause(t: Take) {
  const { mood, level, pours } = t.evidence;
  if (mood === 'right') return;
  if (level === 4 && mood === 'cold') {
    const cool = pours.filter(p => p.supply < 36).sort((a, b) => a.supply - b.supply);
    return cool.find(p => isSource(p.site)) ?? cool[0];
  }
  return [...pours].sort((a, b) => (mood === 'hot' ? -1 : 1) *
    ((a.supply - band.low) * a.amount - (b.supply - band.low) * b.amount))[0];
}
