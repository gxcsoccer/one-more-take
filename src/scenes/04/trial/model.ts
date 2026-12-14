import { bath, clamp01, mix, sensor, settle } from '../../../sim/heat';

export type Level = 1 | 2 | 3;
export type Item = 'plain' | 'red' | 'cup';
export type Prop = Item | 'probe';
export type Place = 'cradle' | 'sun' | 'stove' | 'blanket' | 'fire' | 'lamp';
export type Phase = 'edit' | 'warm' | 'lift' | 'pour' | 'settle' | 'jump' | 'result';
export interface Point { x: number; y: number }
export const heatSpots = ['sun', 'blanket', 'stove', 'lamp', 'fire'] as const;
export const levels: Level[] = [1, 2, 3];
export const band = { low: 36, high: 39 };
export const inside = (reading: number) => reading >= band.low && reading <= band.high;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const parts = (item: Item) => item === 'cup' ? 1 : 6;

export const start: Record<Level, number> = { 1: 30, 2: 32, 3: 26 };
export const tray: Record<Level, Item[]> = { 1: ['plain', 'red'], 2: ['plain'], 3: ['plain', 'cup'] };
export const spots = (n: Level): readonly Place[] => n === 2 ? heatSpots : ['cradle'];
export function initial(n: Level, item: Item) {
  if (n === 1) return item === 'red' ? 20 : 52;
  return n === 2 ? 24 : 60;
}

// Illustrative time lapses. The water and both inactive props start at
// room temperature. Different sources get different runs on the clock.
export const exposure = {
  sun: { minutes: 90, degrees: 45 },
  stove: { minutes: 6, degrees: 50 },
  fire: { minutes: 4, degrees: 52 },
  blanket: { minutes: 90, degrees: 24 },
  lamp: { minutes: 90, degrees: 24 },
} as const;
export type Pick = { item: Item; site: Place };
export type Probe = { item: Item; age: number; from: number };
export interface Board {
  level: Level;
  picked?: Pick;
  probe?: Probe;
  column: number;
  reads: Partial<Record<Item, number>>;
}

export function board(level: Level): Board {
  return { level, column: 24, reads: {} };
}
export function dip(b: Board, item: Item) {
  if (!tray[b.level].includes(item)) return;
  b.probe = { item, age: 0, from: b.column };
}
export function sample(b: Board, dt: number) {
  const p = b.probe;
  if (!p || p.age >= settle) return false;
  p.age = Math.min(settle, p.age + dt);
  const actual = initial(b.level, p.item);
  b.column = sensor(p.from, actual, p.age);
  if (p.age < settle) return false;
  b.reads[p.item] = actual;
  return true;
}
export function place(b: Board, item: Item, site: Place | 'home') {
  if (!tray[b.level].includes(item) || (site !== 'home' && !spots(b.level).includes(site))) return;
  delete b.probe;
  if (site !== 'home') b.picked = { item, site };
  else if (b.picked?.item === item) delete b.picked;
}

// A frozen take. No taps, skipped frames or replay speeds can change
// the quantity of water reaching the bath or which evidence was collected.
export function take(b: Board) {
  if (!b.picked) return;
  const { item, site } = b.picked;
  const source = initial(b.level, item);
  const lapse = site === 'cradle' ? null : exposure[site];
  const supply = lapse?.degrees ?? source;
  const before = bath(start[b.level]);
  const amount = parts(item);
  const after = mix(before, supply, amount);
  const mood: 'right' | 'cold' | 'hot' = inside(after.celsius) ? 'right' : after.celsius < band.low ? 'cold' : 'hot';
  const liftAt = lapse ? 3.1 : 0;
  const tipAt = liftAt + (lapse ? 1.05 : .15);
  const flowAt = tipAt + .82;
  const pourTime = amount === 1 ? .43 : 1.42;
  const fall = .23;
  const fullAt = flowAt + pourTime + fall;
  const jumpAt = fullAt + .88;
  const landAt = jumpAt + .57;
  const end = landAt + 1.05;
  const evidence = { level: b.level, item, site, readings: { ...b.reads }, before: before.celsius, source,
    supply, after: after.celsius, amount, mood };
  function frame(at: number) {
    const phase: Phase = at < liftAt ? 'warm' : at < tipAt ? 'lift' : at < fullAt ? 'pour'
      : at < jumpAt ? 'settle' : at < end ? 'jump' : 'result';
    const warmed = lapse ? clamp01((at - .16) / (liftAt - .68)) : 0;
    const lift = lapse ? smooth((at - liftAt) / (tipAt - liftAt)) : 1;
    const tipped = smooth((at - tipAt) / .82) * (1 - smooth((at - fullAt) / .75));
    const front = clamp01((at - flowAt) / fall);
    const tail = clamp01((at - flowAt - pourTime) / fall);
    const served = clamp01((at - flowAt - fall) / pourTime);
    const water = mix(before, supply, amount * served);
    // The bulb lags the surface. Do not call a pass as it crosses the band.
    const caught = smooth((at - flowAt - fall) / (jumpAt - flowAt - fall));
    const reading = before.celsius + (after.celsius - before.celsius) * Math.min(served, caught);
    return {
      phase, warmed, lift, progress: tipped, front, tail, water, reading,
      source: source + (supply - source) * warmed, minutes: Math.floor((lapse?.minutes ?? 0) * warmed),
      jump: smooth((at - jumpAt) / (landAt - jumpAt)), reaction: Math.max(0, at - landAt),
      mood: (at >= landAt ? mood : '') as typeof mood | '',
    };
  }
  return { evidence, mood, frame, liftAt, flowAt, fullAt, jumpAt, landAt, end } as const;
}
export type Take = NonNullable<ReturnType<typeof take>>;
export type Frame = ReturnType<Take['frame']>;
