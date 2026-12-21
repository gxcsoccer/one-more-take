import { count, counts, inside, openBook } from '../../kit/save';
import { isPlan, type Mark, type Subject } from './storyboard';
import type { Trick } from './rules';

export const id = 'hat';
const openingSteps = ['pool', 'ice', 'piston', 'air', 'bow'] as const;
export type FirstSave = {
  step: (typeof openingSteps)[number];
  filming: boolean;
  elapsed: number;
  misses: number;
  help?: true;
};
const homeSteps = ['grip', 'melt', 'release', 'boil', 'lower', 'home'] as const;
export type HomeSave = {
  step: (typeof homeSteps)[number];
  remaining: number;
  misses: number;
  recovered?: true;
  help?: true;
};
const progress = { toy: 0, rehearsal: 0, take: 0, return: 1, homeTake: 1, plan: 2, press: 3, wrap: 3 };
export interface Save {
  run: number;
  reel: keyof typeof progress;
  opening?: FirstSave;
  home?: HomeSave;
  stats: ReturnType<typeof counts>;
  score: number;
  homeScore: number;
  plan: Mark[];
  failed?: Subject;
  takes: number;
  misses: number;
}
export function fresh(run: number): Save {
  return { run, reel: 'toy', stats: counts(), score: 0, homeScore: 0, plan: [], takes: 0, misses: 0 };
}
export const done = (s: Save) => progress[s.reel];
export function decode(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || typeof s.reel !== 'string' || !Object.hasOwn(progress, s.reel) || !count(s.run) || !s.run)
    return null;
  if (!isPlan(s.plan) || !count(s.score) || s.score > 12 || !count(s.takes) || !count(s.misses)) return null;
  if (s.failed !== undefined && !s.plan.some((m) => m.part === s.failed)) return null;
  if (!count(s.homeScore) || s.homeScore > 12) return null;
  const a = s.stats;
  if (!inside(a.time, 0, 1e8) || ![a.shots, a.first, a.asked, a.right].every(count)) return null;
  const n = done(s);
  if (s.opening !== undefined) {
    const opening = s.opening;
    if (
      n ||
      !opening ||
      !openingSteps.includes(opening.step) ||
      opening.filming !== (s.reel === 'take') ||
      !inside(opening.elapsed, 0, 1e8) ||
      !count(opening.misses) ||
      (opening.help !== undefined &&
        (opening.help !== true || !opening.filming || !opening.misses || opening.step === 'bow'))
    )
      return null;
  }
  if (s.home !== undefined) {
    const h = s.home;
    if (
      n !== 1 ||
      !h ||
      !homeSteps.includes(h.step) ||
      !count(h.misses) ||
      !inside(h.remaining, 0, 60) ||
      (s.reel === 'return' && h.remaining !== 60) ||
      (h.help !== undefined && (h.help !== true || !h.misses || h.step === 'home' || s.reel !== 'homeTake')) ||
      (h.recovered !== undefined &&
        (h.recovered !== true || !h.misses || (h.step !== 'grip' && h.step !== 'release'))) ||
      (h.step === 'release' && !h.recovered)
    )
      return null;
  }
  if (a.first > n || a.right > a.asked || a.asked > 3 || (n < 3 && a.asked)) return null;
  if (
    // A finished take with under five seconds left saves no lamps.
    (n === 0 && s.score > 0) ||
    (n < 2 && s.homeScore > 0) ||
    (n < 2 && (s.takes || s.plan.length)) ||
    (n === 3 && (!s.takes || s.plan.length !== 8))
  )
    return null;
  return s;
}
export const book = openBook(id, decode);
export const status = () => book.checkpoint && { done: done(book.checkpoint), total: 3 };
export function save(s: Save, g: Trick) {
  s.plan = g.board.marks.map((m) => ({ ...m }));
  s.failed = g.board.failed;
  s.score = g.score;
  s.homeScore = g.homeScore;
  s.takes = g.takes;
  s.misses = g.misses;
  book.write(structuredClone(s));
}
export function restore(s: Save, g: Trick) {
  g.score = s.score;
  g.homeScore = s.homeScore;
  g.takes = s.takes;
  g.misses = s.misses;

  g.board.failed = s.failed;
  g.board.marks = s.plan.map((m) => ({ ...m }));
  switch (s.reel) {
    case 'toy':
      break;
    case 'rehearsal':
      g.rehearse();
      break;
    case 'take':
      g.restart(1);
      break;
    case 'return':
      g.restart(2);
      break;
    case 'homeTake':
      g.wave = 2;
      g.homeSet(true);
      break;
    case 'plan':
      g.restart(3);
      break;
    case 'press':
      g.press();
      break;
    case 'wrap':
      g.finish();
      break;
  }
}
