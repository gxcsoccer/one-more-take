import { describe, expect, it } from 'vitest';
import { dt, type Organ, type Pair, point } from './body';
import { Mouth } from './body/digest';
import { chewing } from '../games/body/levels';
import { Demonstration } from '../games/body/demonstrate';

function run(p: Organ, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) p.step();
}
function tap(p: Organ, q: Pair) {
  expect(p.down(point(q))).toBe(true);
  p.up();
  run(p, 0.365);
}
function drag(p: Organ, a: Pair, b: Pair, cancel = false) {
  expect(p.down(point(a))).toBe(true);
  p.move(point(b));
  p.up(cancel);
}

describe('Mouth', () => {
  it('keeps the bite at the teeth until it has both been chewed and wetted', () => {
    const p = new Mouth(chewing);
    run(p, 40);
    expect(p.started).toBe(false);
    expect(p.down({ x: 0, y: 0 })).toBe(false);
    expect(p.cue?.where).toEqual({ x: 0, y: 0 });
    drag(p, [558, 385], [881, 397]);
    expect(p.cue?.icon).toBe('saliva');
    expect(p.position.x).toBeLessThan(chewing.opening.x - 100);
    run(p, 2);
    expect(p.position).toEqual(chewing.bite);
    expect(p.chews).toBe(0);
    for (let i = 0; i < 3; i++) tap(p, [513, 518]);
    p.down({ x: 534, y: 527 });
    p.up();
    run(p, 0.1);
    expect(p.contact).toBeCloseTo(1);
    expect(p.chews).toBe(4);
    expect(p.wet).toBeLessThan(4);
    expect(p.ready).toBe(false);
    run(p, 0.3);
    expect(p.ready).toBe(true);
    expect(p.contact).toBe(0);
    expect(p.down({ x: 560, y: 382 })).toBe(true);
    p.move({ x: 848, y: 385 });
    expect(p.marks()[2].count).toBe(0);
    p.up(true);
    run(p, 2);
    expect(p.travel).toBe(0);
    expect(p.won).toBeUndefined();
    drag(p, [560, 382], [850, 385]);
    run(p, 0.4);
    expect(p.won).toBeUndefined();
    run(p, 0.5);
    expect(p.won?.stars).toEqual([true, false, false]);
    expect(p.marks().map((m) => m.count)).toEqual([4, 0, 85]);
  });
  it('counts contacts on a rub without turning a long press or a single fast flick into many bites', () => {
    const p = new Mouth(chewing);
    p.down({ x: 436, y: 516 });
    run(p, 3);
    expect(p.chews).toBe(1);
    p.move({ x: 705, y: 516 });
    run(p, 0.4);
    expect(p.chews).toBe(2);
    for (let i = 0; i < 6; i++) {
      p.move({ x: i % 2 ? 622 : 470, y: 528 });
      run(p, 0.36);
    }
    p.up();
    expect(p.marks()[0].count).toBe(6);
    expect(p.won).toBeUndefined();
    expect(p.wet).toBe(chewing.soft);
    drag(p, [560, 382], [595, 382]);
    run(p, 0.8);
    expect(p.won).toBeUndefined();
    drag(p, [550, 377], [856, 388]);
    run(p, 0.7);
    const result = p.won;
    expect(result?.stars).toEqual([true, true, true]);
    run(p, 5);
    expect(p.won).toBe(result);
  });
  it('demonstrates an actual swallow without using the player’s reserve of time', () => {
    const guide = new Demonstration(new Mouth(chewing)),
      child = new Mouth(chewing);
    for (let i = 0; i < 520 && !guide.done; i++) guide.step();
    expect(guide.done).toBe(true);
    expect(guide.model.won?.stars).toEqual([true, true, true]);
    expect(child.marks().map((m) => m.count)).toEqual([0, 0, 0]);
    expect(child.started).toBe(false);
    expect(child.won).toBeUndefined();
  });
  it('can collect both movements with only the minimum wetting', () => {
    const p = new Mouth(chewing);
    drag(p, [503, 509], [630, 518]);
    run(p, 0.81);
    tap(p, [541, 378]);
    tap(p, [541, 378]);
    drag(p, [557, 381], [841, 381]);
    run(p, 1);
    expect(p.won?.stars).toEqual([true, false, true]);
  });
  it('rewards a full push independently of waiting or retries', () => {
    const p = new Mouth(chewing);
    for (let i = 0; i < 6; i++) tap(p, [555, 372]);
    run(p, 95);
    drag(p, [557, 383], [730, 390]);
    run(p, 1);
    expect(p.won?.stars).toEqual([true, true, false]);
    const full = new Mouth(chewing);
    drag(full, [498, 510], [632, 510]);
    run(full, 0.7);
    for (let i = 0; i < 4; i++) tap(full, [555, 372]);
    run(full, 115);
    full.pressed = true;
    drag(full, [557, 383], [863, 390]);
    run(full, 2);
    expect(full.won).toBeUndefined();
    full.pressed = false;
    run(full, 0.05);
    expect(full.won?.stars).toEqual([true, true, true]);
  });
});
