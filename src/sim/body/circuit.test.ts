import { describe, it, expect } from 'vitest';
import { running } from '../../games/body/levels';
import { Demonstration } from '../../games/body/demonstrate';
import { dt } from '../body';
import { Runner, interval } from './circuit';

function advance(p: Runner, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) p.step();
}
function breath(p: Runner, amplitude = 1, side = 1) {
  const {
    chest: { x, y },
    reach,
  } = running;
  const at = (u: number) => ({ x: x + side * (35 + reach * u), y });
  expect(p.down(at(0))).toBe(true);
  p.move(at(amplitude));
  p.move(at(0));
  p.up();
}
function beat(p: Runner, cancel = false) {
  expect(p.down(running.heart)).toBe(true);
  p.up(cancel);
}

describe('Breath and circulation', () => {
  it('requires actual breathing and one ordered passage through each organ', () => {
    const p = new Runner(running);
    const start = p.cells.map((_, i) => p.along(i));
    advance(p, 70);
    expect(p.air + p.beats + p.distance).toBe(0);
    breath(p);
    expect(p.air).toBe(5);
    expect(p.marks().map((x) => x.count)).toEqual([0, 0, 1]);
    expect(p.down(running.heart)).toBe(true);
    advance(p, 1.8);
    expect(p.beats).toBe(0);
    p.up(true);
    expect(p.cells.map((_, i) => p.along(i))).toEqual(start);
    beat(p);
    advance(p, 0.1);
    expect(p.heartScale()).toBeCloseTo(0.88, 2);
    expect(p.down(running.heart)).toBe(false);
    expect(p.cue?.icon).toBe('heart');
    advance(p, 0.32);
    expect(p.cells[1].air).toBe(true);
    expect(p.cells[1].food).toBe(false);
    expect(p.air).toBe(4);
    expect(p.oxygen).toBe(0);
    expect(p.beats).toBe(1);
    expect(p.heartScale()).toBeCloseTo(1);
    advance(p, 6);
    expect(p.along(1)).toBeCloseTo(start[1] + 1 / 8);
    for (let i = 0; i < 2; i++) {
      beat(p);
      advance(p, 0.48);
    }
    expect(p.cells[1].air && p.cells[1].food).toBe(true);
    expect(p.oxygen).toBe(0);
    expect(p.nutrients).toBeGreaterThan(0);
    for (let i = 0; i < 2; i++) {
      beat(p);
      advance(p, 0.48);
    }
    expect(p.cells[1].air || p.cells[1].food).toBe(false);
    expect(p.oxygen).toBeGreaterThan(0);
    expect(p.nutrients).toBeGreaterThan(p.oxygen);
  });
  it('does not credit scrubbing, tapping the lung or leaving it open as another breath', () => {
    const p = new Runner(running);
    p.down(running.chest);
    p.up();
    expect(p.cue?.icon).toBe('lung-right');
    p.down(running.chest);
    for (let j = 0; j < 20; j++) p.move({ x: running.chest.x + 124 + (j % 2) * 7, y: running.chest.y });
    advance(p, 8);
    expect(p.air).toBe(5);
    expect(p.marks().map((x) => x.count)).toEqual([0, 0, 0]);
    p.move(running.chest);
    p.up();
    breath(p, 0.56, -1);
    expect(p.marks().map((x) => x.count)).toEqual([0, 1, 1]);
    expect(p.air).toBe(7);
    expect(p.distance).toBe(0);
  });
  it('can begin the next beat during rebound without creating extra flow', () => {
    const p = new Runner(running);
    let fraction = p.along(3);
    for (let k = 0; k < 32; k++) {
      const scale = p.heartScale();
      beat(p);
      expect(p.heartScale()).toBeCloseTo(scale);
      expect(p.along(3)).toBe(fraction);
      advance(p, 0.25);
      fraction = p.along(3);
    }
    advance(p, 1);
    expect(p.beats).toBe(32);
    expect(p.along(3)).toBeCloseTo(3.5 / 8);
    expect(p.oxygen + p.distance).toBe(0);
    expect(p.nutrients).toBeGreaterThan(0);
  });
  it('waits for both supplies, keeps completed work when the runner stops, and recovers', () => {
    const p = new Runner(running);
    for (let i = 0; i < 19; i++) {
      beat(p);
      advance(p, 1);
    }
    expect(p.distance).toBe(0);
    expect(p.oxygen).toBe(0);
    expect(p.nutrients).toBe(5);
    for (let i = 0; i < 20; i++) {
      if (i % 4 === 0) breath(p);
      beat(p);
      advance(p, 1);
    }
    expect(p.pace).toBeGreaterThan(0.9);
    advance(p, 15);
    const progress = p.distance;
    expect(progress).toBeGreaterThan(10);
    expect(p.pace).toBe(0);
    advance(p, 65);
    expect(p.distance).toBe(progress);
    expect(p.won).toBeUndefined();
    for (let i = 0; i < 18; i++) {
      if (i % 3 === 0) breath(p);
      beat(p);
      advance(p, 1);
    }
    expect(p.distance).toBeGreaterThan(progress);
  });
  it.each([
    [interval, true, [true, true, true]],
    [interval, false, [true, true, false]],
    [1.4, true, [true, false, true]],
    [1.4, false, [true, false, false]],
  ] as const)('saves only the supply at the finish and the breaths actually taken (%d, %s)', (space, both, stars) => {
    const p = new Runner(running);
    for (let i = 0; i < 88 && !p.won; i++) {
      if (i === 0 && both) breath(p, 0.6);
      if (i % 4 === 0) breath(p);
      beat(p);
      advance(p, space);
    }
    expect(p.distance).toBe(40);
    expect(p.won?.at).toBeGreaterThan(40);
    expect(p.won?.stars).toEqual(stars);
  });
  it('never hands over with a spare finger down and does not let the demo score', () => {
    const p = new Runner(running),
      d = new Demonstration(new Runner(running));
    while (!d.done) d.step();
    expect(d.model.won).toBeUndefined();
    expect((d.model as Runner).beats).toBe(2);
    p.pressed = true;
    for (let i = 0; i < 45 && p.distance < 40; i++) {
      if (i % 4 === 0) breath(p);
      beat(p);
      advance(p, interval);
    }
    expect(p.distance).toBe(40);
    const remaining = p.pair;
    advance(p, 5);
    expect(p.pair).toBe(remaining);
    expect(p.won).toBeUndefined();
    p.pressed = false;
    p.step();
    expect(p.won).toBeDefined();
  });
});
