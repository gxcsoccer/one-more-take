import { book, guided, type Save } from './progress';
import { draw, id, recap, result, type Prop } from './rules';

const objectives = ['L01', 'L05'];
export const win = (s: Save) => s.exposed && result(s.lineup, s.picks).every(r => r.correct);
export const ways = ['red', 'red', 'exitWay', 'bounce', 'lastWay'];

function live(s: Save) {
  const { stats, rig, charge } = s;
  return {
    duck: stats.found + 1, attempt: s.attempts + 1, seconds: stats.time,
    x: rig.aim.x, y: rig.aim.y, lamp: rig.on, turned: rig.turned, charge,
  };
}
export function retake(s: Save, reason: 'wake' | 'flat') {
  book.record({ run: s.run, shot: id + '-hunt', kind: 'take', objectives: ['L01'],
    data: { ...live(s), hit: false, reason } });
  s.attempts++;
  if (reason === 'flat') s.stats.flat++;
  else s.stats.woke++;
}

export function rescue(s: Save) {
  const i = s.stats.found;
  book.record({ run: s.run, shot: id + '-' + ways[i], kind: 'got-shot', objectives: i < 4 ? ['L01'] : objectives,
    data: { ...live(s), method: ways[i], attempt: i < 4 ? s.attempts + 1 : s.stats.shots, hit: true } });
  s.stats.found++;
  s.attempts = s.stirring = 0;
  s.moved = false;
}

export function expose(s: Save) {
  const assisted = guided(s);
  s.stats.shots++;
  s.exposed = true;
  const hit = win(s);
  if (hit && s.stats.shots === 1) s.stats.first = 1;
  result(s.lineup, s.picks).forEach(({ item, choice, lit, correct }, i) => {
    s.observed[item] = lit;
    book.record({ run: s.run, shot: id + '-prediction', kind: 'take', objectives,
      data: { tray: s.stats.shots, index: i, item, prediction: !!choice, observed: lit,
        correct, assisted, hit, reason: correct ? '' : lit ? 'source' : 'reflected', seconds: s.stats.time } });
  });
}

export function replaceTray(s: Save) {
  if (!s.exposed || win(s)) return;
  s.lineup = s.stats.shots === 1 ? draw(s.lineup) : recap(Object.keys(s.observed) as Prop[], s.lineup);
  s.picks.fill(null);
  s.exposed = s.moved = false;
}

/** No locked-in prediction can be changed. On the guided take, all five
 * tags have to agree with the stored observations before the switch works. */
export function canCut(s: Save) {
  return !s.exposed && s.lineup.every((item, i) =>
    s.picks[i] !== null && (!guided(s) || s.picks[i] === s.observed[item]));
}

export function mark(s: Save, i: number) {
  if (!s.exposed && Number.isInteger(i) && i >= 0 && i < s.picks.length) {
    s.picks[i] = s.picks[i] !== true;
    s.moved = true;
  }
}
