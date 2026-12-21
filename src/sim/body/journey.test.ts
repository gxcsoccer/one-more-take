import { describe, expect, it } from 'vitest';
import kit from '../../../public/assets/body/kit.json';
import { churning, chewing, meal, nutrients, squeezing, water } from '../../games/body/levels';
import { dt, type Organ, type Pair } from '../body';
import { Mouth, toWorld } from './digest';
import { Gullet } from './gullet';
import { Stomach } from './stomach';
import { Intestine } from './absorption';
import { Journey } from './journey';

const tracks = Object.fromEntries(Object.entries(kit.paths).map(([k, ps]) => [k, ps.map(([x, y]): Pair => [x, y])]));
function run(p: Organ, sec: number) {
  for (let i = 0; i < Math.round(sec / dt); i++) p.step();
}
function handover(j: Journey, p: Organ) {
  expect(p.won).toBeDefined();
  expect(j.result(p)).toBeUndefined();
  p.pressed = true;
  run(p, 2);
  expect(j.next(p)).toBeUndefined();
  p.pressed = false;
  const next = j.next(p)!;
  expect(next.stage).toBe(j.stage + 1);
  return next;
}
function collect(p: Intestine, howMany: number) {
  for (let k = 0; k < howMany; k++) {
    const q = p.available.at(-1)!;
    expect(p.down(q.pos)).toBe(true);
    p.move(q.goal.point);
    p.up();
    run(p, 0.28);
    expect(p.count).toBe(k + 1);
  }
}
function finish(p: Intestine, count: number) {
  collect(p, count);
  if (count < p.total) {
    expect(p.down(p.exit)).toBe(true);
    p.up();
  }
  run(p, 3);
}

describe('One bite through five organs', () => {
  it.each([
    [4, 1.55, 4, 3, [true, false, false]],
    [4, 1, 5, 4, [true, true, false]],
    [5, 1, 6, 3, [true, true, false]],
    [6, 1.55, 6, 4, [true, true, false]],
    [6, 1, 4, 3, [true, false, true]],
    [6, 1, 7, 5, [true, true, true]],
  ] as const)('chews %i, radius %d, returns %i gold and %i water', (bites, r, gold, blue, stars) => {
    let course = new Journey(meal);
    const intro = new Intestine(water, tracks);
    finish(intro, 5);
    course = handover(course, intro);
    const mouth = new Mouth(chewing);
    expect(course.marks(mouth).map((m) => m.count)).toEqual([0, 0, 0]);
    for (let i = 0; i < bites; i++) {
      mouth.down({ x: 521, y: 517 });
      mouth.up();
      run(mouth, 0.44);
    }
    mouth.down({ x: 553, y: 381 });
    mouth.move({ x: 802, y: 387 });
    mouth.up();
    run(mouth, 0.68);
    expect(course.next(mouth)).toBeUndefined();
    course = handover(course, mouth);
    expect(course.supply()).toBe(bites + 1);

    const tube = new Gullet(squeezing, true);
    tube.down(tube.where(tube.ring));
    tube.move(tube.where(440));
    tube.up();
    run(tube, 0.6);
    expect(tube.turn).toBe(0);
    course = handover(course, tube);

    const stomach = new Stomach(churning);
    const orbit = (i: number) => toWorld(churning, stomach.orbit((i * Math.PI) / 16, r));
    stomach.down(orbit(0));
    for (let i = 1; i <= 98; i++) stomach.move(orbit(i));
    stomach.up();
    run(stomach, 2.5);
    course = handover(course, stomach);
    expect(course.juice).toBe(r === 1 ? 3 : 0);

    const small = new Intestine(nutrients, tracks, course.supply());
    finish(small, gold);
    course = handover(course, small);
    const large = new Intestine(water, tracks);
    expect(course.marks(large)[0].count).toBe(gold);
    finish(large, blue);
    expect(course.next(large)).toBeUndefined();
    expect(course.marks(large)[0]).toEqual({ icon: 'particles', count: gold + blue, target: 9 });
    expect(course.result(large)?.stars).toEqual(stars);
  });
  it.each([4, 5])('restores only stage %i on a late miss, with no credit carried from that attempt', (stage) => {
    const course = new Journey(meal, stage, 4, 3, stage === 5 ? 5 : 0);
    const p = new Intestine(stage === 4 ? nutrients : water, tracks, stage === 4 ? course.supply() : undefined);
    const atEntry = course.marks(p);
    collect(p, 2);
    p.pressed = true;
    run(p, 86);
    expect(p.count).toBe(2);
    expect(course.next(p)).toBeUndefined();
    p.pressed = false;
    run(p, 1);
    expect(p.won).toBeUndefined();
    expect(p.count).toBe(0);
    expect(p.available.length).toBe(5);
    expect(course.marks(p)).toEqual(atEntry);
    finish(p, 5);
    if (stage === 4) expect(course.next(p)?.gold).toBe(5);
    else expect(course.result(p)?.stars).toEqual([true, true, false]);
  });
});
