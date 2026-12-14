import { count, counts, inside, openBook } from '../../kit/save';
import type { Evidence } from '../../kit/evidence';
import { board, choices, levels, type Board, type Level, type Site } from './model';
import { plan } from './performance';

export const id = 'stunt';
export const total = levels.length;
type Layout = (Site | null)[];
export type Save = {
  run: number;
  level: Level;
  phase: 'edit' | 'roll' | 'result' | 'album' | 'wrap';
  sites: Layout;
  /** Misses in this pursuit of gold. Attempts include every reshoot. */
  misses: number;
  attempts: number[];
  wins: Layout[];
  stamped: boolean[];
  stats: ReturnType<typeof counts> & { misses: number };
  question: string;
};

export const layout = (b: Board) => b.parts.map(p => p.site);
export function fresh(run: number): Save {
  return {
    run, level: 1, phase: 'edit', sites: layout(board(1)), misses: 0, attempts: levels.map(() => 0),
    wins: [], stamped: [], stats: { ...counts(), misses: 0 }, question: '',
  };
}

export function openLevel(s: Save, level: Level) {
  if (!levels.includes(level) || level > s.wins.length + 1 || s.phase === 'roll') return false;
  s.level = level;
  s.phase = 'edit';
  s.sites = layout(board(level));
  s.misses = 0;
  return true;
}

export function restore(level: Level, sites: Layout) {
  const b = board(level);
  b.parts.forEach((part, i) => { part.site = sites[i]; });
  return b;
}

function valid(level: Level, sites: unknown): sites is Layout {
  const b = board(level), used = new Set<Site>();
  if (!Array.isArray(sites) || sites.length !== b.parts.length) return false;
  return b.parts.every((q, i) => {
    const site = sites[i];
    if (q.fixed && site !== q.site) return false;
    if (site === null) return !q.site;
    if (used.has(site) || (!q.fixed && !choices(b, q).includes(site))) return false;
    used.add(site);
    return true;
  });
}

/** Replays never call develop. A reload of a pending exposure projects
 * the saved arrangement first and then commits one observation. */
export function develop(s: Save): Omit<Evidence, 'at' | 'level'> | null {
  if (s.phase !== 'roll') return null;
  const b = restore(s.level, s.sites), { beats, miss, flow } = plan(b);
  const i = s.level - 1, attempt = ++s.attempts[i];
  const clean = !miss && !s.misses;
  s.phase = 'result';
  s.stats.shots++;
  if (miss) {
    s.misses++;
    s.stats.misses++;
  } else if (!s.stamped[i] || clean) {
    s.wins[i] = s.sites.slice();
    s.stamped[i] = clean;
  }
  return {
    run: s.run, shot: 'stunt-' + s.level, kind: miss ? 'take' : 'got-shot',
    objectives: ['H01', 'I04'],
    data: {
      level: s.level, attempt, setup: s.sites.join(','), beat: beats.length,
      cue: beats.at(-1)!.moves.join(','), reason: miss?.reason ?? 'win' + s.level,
      right: !miss, clean,
      ...(s.level < 4 ? {} : {
        oxygen: flow.oxygen, nutrients: flow.nutrients, shared: flow.fork,
        armRound: flow.arm.round, legRound: flow.leg.round,
      }),
    },
  };
}

export const questionLimit = 160;
export function askOwn(s: Save, text: string): Omit<Evidence, 'at' | 'level'> | null {
  const question = text.trim();
  if (s.phase !== 'wrap' || question.length > questionLimit || !/\p{L}/u.test(question) ||
    question === s.question) return null;
  s.question = question;
  return { run: s.run, shot: 'stunt-question', kind: 'take', objectives: ['H03'], data: { question } };
}

/** The earlier running-belt checkpoint cannot describe a single hinge.
 * Keep its entries in the book, without awarding any new prints for it. */
export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !Array.isArray(s.wins) || !Array.isArray(s.stamped) ||
      !levels.includes(s.level) || !['edit', 'roll', 'result', 'album', 'wrap'].includes(s.phase)) return null;
  const done = s.wins.length, v = s.stats;
  if (!Array.isArray(s.attempts) || s.attempts.length !== total ||
      !s.attempts.every((n, i) => count(n) && (i < done ? n > 0 : i === done || n === 0)) ||
      s.attempts.reduce((sum, n) => sum + n, 0) !== v.shots || s.misses > s.attempts[s.level - 1]) return null;
  if (![s.run, s.misses, v.shots, v.misses, v.first, v.asked, v.right].every(count) ||
    !s.run || done > total || s.level > done + 1 || !inside(v.time, 0, 1e8) ||
    v.first !== 0 || v.asked > 3 || v.right > v.asked || s.misses > v.misses || done + v.misses > v.shots ||
    typeof s.question !== 'string' || s.question.length > questionLimit ||
    (done < total && (v.asked > 0 || s.question || s.phase === 'album' || s.phase === 'wrap')) ||
    done !== s.stamped.length || !valid(s.level, s.sites)) return null;
  for (let i = 0; i < done; i++) {
    if (typeof s.stamped[i] !== 'boolean' || !valid(levels[i], s.wins[i]) ||
        plan(restore(levels[i], s.wins[i])).miss) return null;
  }
  if (s.phase === 'result') {
    const missed = plan(restore(s.level, s.sites)).miss;
    if (missed && !s.misses) return null;
    const i = s.level - 1;
    if (!missed && (s.level > done || (!s.misses && !s.stamped[i]) ||
        (!(s.misses && s.stamped[i]) && s.wins[i].join() !== s.sites.join()))) return null;
  }
  return s;
}

export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.wins.length, total };
