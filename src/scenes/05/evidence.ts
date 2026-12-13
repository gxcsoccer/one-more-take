import { deliver } from '../../sim/ice';
import { book, type Save } from './progress';
import { cycle, desks, driving, final, lineup, linking, race, relay, route, short, verdict } from './rules';

/** Commit once, at contact or on the child's clap. Playing a recorded
 * trip (with or without its cover) cannot spend another attempt. */
export function cut(s: Save) {
  if (s.result) return;
  const result = verdict(s);
  if (!result) return;
  s.result = result;
  const right = result === 'right', prediction = s.done === final;
  const free = s.done === short && !s.attempt && !right;
  if (free) s.stats.free = true;
  if (!right) s.stats.misses++;
  if (prediction) {
    s.stats.shots++;
    if (right && !s.attempt) s.stats.first++;
  }
  const common = { run: s.run, kind: right ? 'got-shot' as const : 'take' as const };
  const marker = { take: s.done + 1, attempt: s.attempt + 1, right, result, prediction, free };
  if (s.done === race) {
    book.record({ ...common, shot: 'ice-race', objectives: ['T07', 'I01'], data: {
      ...marker, first: s.tips[0]!, last: s.tips[1]!, actualFirst: 'steel', actualLast: 'air',
      order: lineup(s.roll, s.attempt).join(','), changed: 'material', station: 38, equalCubes: true,
    } });
  } else if (linking(s.done)) {
    book.record({ ...common, shot: 'ice-relay', objectives: ['T03'], data: {
      ...marker, left: s.done === relay ? 38 : 4, rightStart: s.done === relay ? 4 : 38,
      leftTip: s.arrows[0]!, rightTip: s.arrows[1]!, equilibrium: 21,
    } });
  } else {
    const legs = route(s), [a, b] = legs, { first, second, end } = deliver(legs, s.done === short);
    book.record({ ...common, shot: 'ice-route', objectives: ['T03', 'T07', 'I04'], data: {
      ...marker, start: 20, first: a.station, second: b.station, linerA: a.liner, linerB: b.liner,
      stopA: a.stop, stopB: b.stop, automaticFirst: s.done === short,
      desks: prediction ? desks(s.roll).join(',') : '', trayA: first.tray, trayB: second.tray,
      meltA: first.melt, meltB: second.melt, tray: end.tray, melt: end.melt,
    } });
  }
}

export function reset(s: Save) {
  if (!s.result) return;
  if (s.done === final) s.roll = (s.roll + 1) % cycle;
  if (s.result === 'right') { s.done++; s.attempt = 0; }
  else s.attempt++;
  s.result = '';
  s.elapsed = 0;
  s.stops = [false, false];
  s.liners = [driving(s.done) ? 'steel' : null, null];
  s.tips = [null, null];
  s.arrows = [null, null];
}
