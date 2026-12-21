import { count, counts, inside, openBook } from '../../kit/save';
import type { Film } from './film';
import type { Mark } from './insert';
import { briefs, organs, type Pins } from './briefs';
import type { Print } from './photo';

export const id = 'cookie';
const reels = ['toy', 'ready', 'page', 'second', 'plan', 'press', 'wrap'] as const;
export interface Save {
  run: number;
  stats: ReturnType<typeof counts>;
  reel: (typeof reels)[number];
  wave: Film['wave'];
  bites: number;
  start?: Mark;
  takes: number;
  pins: Pins;
  tilted?: Pins;
  // The submitted cameras survive an interrupted hands-off run, even
  // while the photographer moves a pin on the restored plan.
  pendingPlan?: Pins;
  // Older saves recorded a partial stroke. It cannot limit absorption.
  crossed?: number;
  first?: Pins;
  burped: boolean;
  // The actual first negative and its bite travel together into wave 2.
  // No full-screen captures or images from earlier attempts go in the log.
  prints: Print[];
  pair?: [string, string];
  chews: number;
}
export const fresh = (run: number): Save => ({
  run,
  stats: counts(),
  reel: 'toy',
  wave: 1,
  bites: 0,
  takes: 0,
  pins: {},
  burped: false,
  prints: [],
  chews: 4,
});
const complete = (pins: Pins) => !!pins.gold && !!pins.water;
export function isPins(value: unknown): value is Pins {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([k, v]) => (k === 'gold' || k === 'water') && organs.includes(v));
}
export function done(s: Save) {
  if (s.reel === 'press' || s.reel === 'wrap') return 3;
  if (s.reel === 'page' && (s.wave === 1 ? s.prints.at(-1)?.hit : s.prints.every((p) => p.hit))) return s.wave;
  return s.wave - 1;
}
export function validPhoto(src: unknown): src is string {
  return typeof src === 'string' && src.length <= 500000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(src);
}
function validPrint(p: Print, i: number) {
  if (
    !p ||
    p.number !== i + 1 ||
    (p.slot !== undefined && p.slot !== 0 && p.slot !== 1) ||
    !organs.includes(p.part) ||
    !briefs.includes(p.brief) ||
    typeof p.hit !== 'boolean' ||
    !count(p.grains) ||
    p.grains > 7 ||
    !validPhoto(p.image)
  )
    return false;
  const gold = p.brief === 'gold';
  return p.hit === (gold ? p.part === 'small' && p.grains > 0 : p.part === 'large' && p.grains === 5);
}
function validStart(m: Mark) {
  if (!m || !count(m.chews) || m.chews > 6) return false;
  if (m.part === 'mouth') return true;
  if (m.chews < 4) return false;
  if (m.part === 'gullet') return inside(m.down, 0, 1);
  if (m.part === 'stomach') return inside(m.flow, 0, 4 * Math.PI);
  return m.part === 'small' && count(m.grains) && m.grains <= m.chews + 1;
}
export function decode(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !reels.includes(s.reel) || ![1, 2, 3].includes(s.wave) || !count(s.run) || !s.run) return null;
  const a = s.stats;
  if (
    ![a.shots, a.first, a.asked, a.right, s.bites, s.takes, s.chews].every(count) ||
    !inside(a.time, 0, 1e8) ||
    a.asked > 3 ||
    a.right > a.asked ||
    a.first > 1 ||
    s.chews < 4 ||
    s.chews > 6 ||
    typeof s.burped !== 'boolean'
  )
    return null;
  if (!isPins(s.pins) || (s.first !== undefined && (!isPins(s.first) || !complete(s.first)))) return null;
  if (s.tilted !== undefined && (!isPins(s.tilted) || briefs.some((b) => s.tilted?.[b] && s.pins[b] !== s.tilted[b])))
    return null;
  if (
    s.pendingPlan !== undefined &&
    (s.reel !== 'plan' || !s.takes || !isPins(s.pendingPlan) || !complete(s.pendingPlan))
  )
    return null;
  if (
    s.start !== undefined &&
    (s.wave !== 1 || !s.bites || (s.reel !== 'ready' && s.reel !== 'page') || !validStart(s.start))
  )
    return null;
  if (s.crossed !== undefined && (!count(s.crossed) || s.crossed < 1 || s.crossed > s.chews + 1)) return null;
  if (!Array.isArray(s.prints) || s.prints.length > 2 || !s.prints.every(validPrint)) return null;
  if (
    s.pair !== undefined &&
    (s.wave !== 3 || !Array.isArray(s.pair) || s.pair.length !== 2 || !s.pair.every(validPhoto))
  )
    return null;
  if (s.wave < 3 && (s.takes || s.first || s.pins.water || s.pins.gold)) return null;
  if (s.wave > 1 && !s.bites) return null;
  if (s.wave === 3 && !!s.takes !== !!s.first) return null;
  const [x, y] = s.prints;
  if (y && x.slot !== undefined && y.slot === x.slot) return null;
  const filed = s.prints.find((p) => p.brief === 'gold' && p.hit);
  if (s.wave !== 3 && filed && filed.grains > (s.crossed ?? s.chews + 1)) return null;
  if (s.reel === 'page') {
    if (!x || !s.bites) return null;
    if (s.wave === 1 && (x.brief !== 'gold' || (y && (x.hit || y.brief !== 'gold')))) return null;
    if (s.wave === 2 && (!x.hit || x.brief !== 'gold' || y?.brief !== 'water')) return null;
    if (s.wave === 3 && (!s.takes || !y || x.brief === y.brief || s.prints.some((p) => s.pins[p.brief] !== p.part)))
      return null;
  } else if (s.reel === 'second') {
    if (s.wave !== 2 || !x?.hit || x.brief !== 'gold' || y) return null;
  } else if (x || s.wave !== (s.reel === 'ready' || s.reel === 'toy' ? 1 : 3)) return null;
  if (s.reel === 'press' || s.reel === 'wrap') {
    if (!s.takes || s.pins.gold !== 'small' || s.pins.water !== 'large') return null;
  } else if (a.asked) return null;
  return s;
}
export const book = openBook(id, decode);
export const status = () => book.checkpoint && { done: done(book.checkpoint), total: 3 };

// Re-clapping the same interrupted plan resumes its attempt. Once the
// page has developed, even a repeat of the same plan is a new take.
export function beginPlan(s: Save, pins: Pins) {
  if (!complete(pins) || briefs.every((b) => s.pendingPlan?.[b] === pins[b])) return false;
  s.pendingPlan = { ...pins };
  s.takes++;
  s.stats.shots++;
  return true;
}

// A released shutter reopens its page, so a reload never grants a
// third frame. A started first take bypasses the rehearsal slate.
export function save(s: Save, f: Film, prints: Print[]) {
  // Retain just the successful live pair. Future automatic retakes use
  // a new strip and can never replace the child's own photographs.
  if (s.wave === 2 && f.wave === 3 && s.prints.length === 2 && s.prints.every((p) => p.hit)) {
    s.pair = [s.prints[0].image, s.prints[1].image];
  }
  s.wave = f.wave;
  if (f.wave === 1 && s.bites && f.start) s.start = f.start;
  else delete s.start;
  if (f.first) s.first = { ...f.first };
  else delete s.first;
  s.pins = { ...f.pins };
  s.tilted = { ...f.tilted };
  s.burped = f.burped;
  switch (f.mode) {
    case 'rolling':
      s.reel = f.wave === 2 ? 'second' : prints.length ? 'page' : 'ready';
      break;
    case 'auto':
      s.reel = 'plan';
      break;
    case 'flash':
      if (f.wave === 3 && f.won) s.stats.first = Number(s.takes === 1);
      s.reel = 'page';
      break;
    default:
      s.reel = f.mode;
  }
  if (s.reel !== 'plan') delete s.pendingPlan;
  s.prints = s.reel === 'page' || s.reel === 'second' ? prints.slice() : [];
  if (s.wave === 1 && s.reel === 'page' && f.food.eaten >= 4) {
    s.chews = f.food.eaten;
    delete s.crossed;
  }
  book.write(structuredClone(s));
}
export function restore(s: Save, f: Film) {
  f.wave = s.wave;
  f.start = s.start;
  f.first = s.first && { ...s.first };
  f.pins = { ...s.pins };
  f.tilted = { ...s.tilted };
  f.burped = s.burped;
  f.roll = s.prints.map(({ image: _, ...item }) => item);
  if (s.reel === 'page') f.shot = f.lastPrint;
  if (s.reel === 'plan') f.selected = briefs.find((b) => !f.pins[b]);
  if (s.wave === 2 || f.firstPhoto) {
    // Both a reload during the good flash and a water retake park here.
    const gold = f.roll.find((p) => p.brief === 'gold' && p.hit)!;
    f.slot = gold.slot === 1 ? 0 : 1;
    f.rewindWater(s.chews);
  } else if (s.reel === 'page' && f.lastPrint?.part === 'small') {
    // Keep the spare at the same organ as the missed gold frame.
    f.rewindGold(s.chews);
  } else if (s.reel === 'ready' && s.start) f.rewindStart();
  if (s.reel !== 'toy') f.touch();
  f.enter(s.reel === 'ready' && s.bites ? 'rolling' : s.reel);
}
