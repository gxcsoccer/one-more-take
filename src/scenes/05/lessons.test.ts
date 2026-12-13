import { describe, expect, it } from 'vitest';
import { advance, pulse, spoon, travel } from '../../sim/ice';
import { layout } from './layout';
import { guided, lesson } from './lessons';
import { cause } from './rules';

function frame(level: number, age: number) {
  const cue = lesson(level, age)!;
  const b = layout(level),
    m = b.start.slice();
  if (cue.drag === 1) [m[cue.from], m[cue.to]] = [m[cue.to], m[cue.from]];
  const heat = pulse(b, m);
  advance(b, m.map(spoon), heat, cue.elapsed);
  return { b, m, cue, heat };
}

describe('First visits to the spoon set', () => {
  it('shows a melt, a real rewind and a safe exchange before handing control back', () => {
    expect(layout(0).start).toEqual(['steel', 'steel', 'steel', 'wood']);
    const melt = frame(0, 3.5);
    expect(melt.cue.elapsed - melt.heat.hits[0]).toBeGreaterThan(0.78);
    expect(frame(0, 4.79).heat.contacts.some(Boolean)).toBe(false);
    const protectedDuck = frame(0, 9.9);
    expect(protectedDuck.m).toEqual(['steel', 'wood', 'steel', 'steel']);
    expect(protectedDuck.heat.hits[0]).toBe(Infinity);
    expect(lesson(0, 10)).toBeNull();
  });
  it('swaps two on-board spoons and points at a fixed pipe during transfer', () => {
    const { b, cue, heat } = frame(2, 3.85);
    expect(cue.hand).toBe('pipe');
    for (const i of [cue.from, cue.to]) expect(b.links.some((e) => e.slot === i)).toBe(true);
    const pipe = b.links.filter((e) => e.slot < 0)[1];
    const front = heat.pipes[b.links.indexOf(pipe)];
    expect(front.a).toBeGreaterThan(0);
    expect(front.a).toBeLessThan(pipe.length);
    expect(lesson(2, 5.9)).toBeNull();
  });
  it('burns out on the long route and gives back the unaltered scene', () => {
    const { b, m, cue, heat } = frame(3, 5);
    expect(cue.elapsed).toBeGreaterThan(travel);
    expect(heat.hits[0]).toBe(Infinity);
    expect(cause(b, m, false)?.kind).toBe('path');
    expect(m).toEqual(b.start);
    expect(lesson(3, 6)).toBeNull();
    expect([0, 1, 2, 3, 4, 5, 6, 7].filter(guided)).toEqual([0, 2, 3]);
  });
});
