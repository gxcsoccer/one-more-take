import type { Profile } from '../../sim/projection';
import { blocking } from './blocking';
import { book, exact, guided, type Save } from './progress';
import { fitting, fittings, id, initial, order, path, project, results, type Material } from './rules';

export function fitRecord(shape: Profile, s: Save) {
  const { step, bend, aligned } = blocking(s.stats.done, s.clock, s.elapsed);
  const fit = fittings[s.stats.done], { rig } = s;
  const before = path(fit.start), after = path(rig);
  const { width, target, reason, hit } = fitting(shape, s.stats.done, rig, aligned);
  return {
    actor: fit.actor, step, bend, part: fit.move, firstMove: s.direction, angle: rig.turn, at: rig[fit.move], start: fit.start[fit.move],
    width, goal: target.width, was: project(shape, fit.start).width,
    fromLamp: before.toProp, fromScreen: before.toScreen, toProp: after.toProp, toScreen: after.toScreen,
    reason, hit, seconds: s.stats.time, attempt: s.attempts + 1,
  };
}

export function snap(shape: Profile, s: Save) {
  const data = fitRecord(shape, s);
  book.record({ run: s.run, shot: id + '-' + data.part, kind: data.hit ? 'got-shot' : 'take',
    objectives: s.stats.done < 2 ? ['L02', 'L03'] : ['L03', 'L04', 'I03'], data });
  if (data.hit) keep(s);
  else {
    s.stats.misses++;
    s.attempts++;
    s.miss = true;
  }
  return data;
}

export function keep(s: Save) {
  s.stats.done++;
  s.rig = initial(s.stats.done);
  s.attempts = s.direction = s.clock = s.elapsed = 0;
  s.moved = s.miss = false;
}

export function choose(s: Save, piece: Material) {
  if (s.exposed || s.stats.done !== 4) return;
  s.picks[s.slot] = piece;
  const next = s.picks.indexOf(null);
  if (next >= 0) s.slot = next;
  s.moved = true;
}
export const canClap = (s: Save) => s.stats.done === 4 && !s.exposed && !s.picks.includes(null) && (!guided(s) || exact(s));

export function expose(s: Save) {
  if (!canClap(s)) return;
  const hit = exact(s), assisted = guided(s);
  s.exposed = true;
  s.stats.shots++;
  if (s.stats.shots === 1 && hit) s.stats.first = 1;
  for (const [i, r] of results(s.wanted, s.picks).entries()) {
    book.record({ run: s.run, shot: id + '-mask', kind: 'take', objectives: ['L02', 'I03'],
      data: { frame: i + 1, attempt: s.stats.shots, requested: r.goal, material: r.prop!, lightPass: r.pass!,
        observed: r.actual!, correct: r.correct, reason: r.correct ? '' : r.actual!, hit, assisted, seconds: s.stats.time } });
  }
}

export function retake(s: Save) {
  if (s.miss) {
    s.miss = s.moved = false;
    s.direction = s.clock = s.elapsed = 0;
    return;
  }
  if (!s.exposed || exact(s)) return;
  s.wanted = order(s.wanted);
  s.picks.fill(null);
  s.slot = 0;
  s.moved = s.exposed = false;
}
