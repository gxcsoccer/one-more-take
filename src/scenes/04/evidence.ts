import { degrees, heatFlow, trace, watch } from '../../sim/heat';
import { book, canClap, canLift, type Save } from './progress';
import { covered, demo, final, hot, left, order, patience, sources, stationWater, supply, verdict, water,
  type Pour, type Tag, type Vessel } from './rules';

const shot = (s: Save) => demo(s) ? 'trial' : covered(s) ? 'blind' : s.done < 2 ? 'live' : 'supply';
const take = (s: Save) => ({ order: s.done + 1, attempt: s.attempt + 1, mode: shot(s) });
const station = (s: Save) => sources[s.station] ?? '';

export function sign(s: Save, i: number, tag: Tag) {
  const pan = s.done >= 2;
  const v: Vessel = pan ? 'pitcher' : i ? 'bucket' : 'kettle';
  if (pan) s.station = i;
  s.tags[v] = tag;
  const actual = pan ? stationWater(order(s), i) : supply(s, v);
  book.record({
    run: s.run, kind: 'take', shot: 'bath-probe', objectives: pan ? ['T01', 'T04'] : ['T04'],
    data: { ...take(s), ...tag, vessel: v, manual: !pan, actual, correct: actual === tag.read,
      station: station(s), heatedBy: order(s).source ?? '', hot: actual === hot },
  });
}

export function deliver(s: Save, pour: Pour) {
  if (!canLift(s, pour.vessel) || pour.starts.length > left(s, pour.vessel) ||
    (!pour.starts.length && (s.done < 2 || demo(s)))) return;
  const before = water(s), after = watch(before, pour), amount = pour.starts.length;
  const tag = s.tags[pour.vessel];
  s.pours.push(pour);
  book.record({
    run: s.run, kind: 'take', shot: 'bath-pour', objectives: ['T02', 'T04', 'I02'],
    data: { ...take(s), vessel: pour.vessel, station: station(s), supply: pour.supply, amount,
      read: tag?.read ?? pour.supply, manual: s.done === 1, measured: !!tag,
      startParts: before.parts, before: degrees(before), after: degrees(after), goal: order(s).goal,
      trace: JSON.stringify(trace(before, pour)), flow: heatFlow(before, pour.supply, amount) },
  });
}

/** The pose is sealed on release. Record the shot just once, before the
 * towel rises. Reloading a reveal cannot debit a second light. */
export function call(s: Save, late = false) {
  if (s.result || !(late ? s.elapsed >= patience(s) : canClap(s))) return;
  const why = s.result = late ? 'late' : verdict(s);
  const right = why === 'right', plan = order(s), first = s.attempt === 0;
  if (!right) {
    s.lamps--;
    s.stats.misses++;
    if (!s.lamps) s.stats.walkouts++;
  }
  if (covered(s)) {
    s.stats.shots++;
    if (right && first) s.stats.first++;
  }
  const p = s.pours[0];
  book.record({
    run: s.run, kind: right ? 'got-shot' : 'take', shot: 'bath-take',
    objectives: plan.source ? ['T01', 'T02', 'I02'] : ['T02', 'I02'],
    data: { ...take(s), done: right, reason: why, station: station(s), vessel: p?.vessel ?? '',
      pours: s.pours.map(p => p.vessel + '/' + p.starts.length).join(','),
      amount: water(s).parts - 12, before: plan.from, goal: plan.goal, after: degrees(water(s)),
      lamps: s.lamps, prediction: covered(s), clapped: !late, seconds: Math.round(s.elapsed * 10) / 10 },
  });
}

export function resetTake(s: Save) {
  if (!s.result) return;
  if (s.result === 'right') {
    if (demo(s)) s.rehearsal++;
    else s.done++;
    s.attempt = 0;
  } else s.attempt++;
  if (!s.lamps) s.lamps = 3;
  s.result = '';
  s.pours = [];
  s.elapsed = 0;
  s.tags = {};
  s.station = -1;
  if (s.done < final) s.rehearsal = 0;
}
