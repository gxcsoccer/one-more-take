import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { diving } from '../../games/elements/levels/matter';
import { Air } from './air';
import { area, below } from './geometry';
import { dt } from '../elements';

const lab = () => new Air(diving, kit.assets);
function hold(p: Air, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) p.step();
}
function dive(p: Air, dx = 0, dy = 241) {
  const start = p.boat;
  expect(p.down(start)).toBe(true);
  p.move({ x: start.x + dx, y: start.y + dy });
}
describe('An upside down glass', () => {
  it('compresses a sealed pocket without losing air on a vertical dive', () => {
    const p = lab(),
      start = p.pressure,
      previous = p.centre.y - p.line;
    dive(p);
    hold(p, 0.65);
    expect(p.pressure).toBeGreaterThan(start);
    expect(p.centre.y - p.line).toBeGreaterThan(previous);
    expect(p.wet).toBe(false);
    expect(p.bubbles).toHaveLength(0);
    expect(p.air).toBe(p.capacity);
    const poly = p.inside.map((q) => p.local(q));
    expect(((p.capacity - area(below(poly, p.line))) * p.pressure) / p.air).toBeCloseTo(1, 4);
    p.up();
    hold(p, 1.5);
    expect(p.funnel).toBe(true);
    expect(p.bonus).toBe(false);
  });
  it.each([1, -1])('releases air from the higher lip only after sufficient tilt (%s)', (sign) => {
    const p = lab();
    dive(p, 48 * sign);
    hold(p, 0.7);
    expect(p.bubbles).toHaveLength(0);
    expect(p.air).toBe(p.capacity);
    p.move({ x: diving.start.x + sign * 128, y: diving.landing.y - 178 });
    hold(p, 0.46);
    expect(p.bubbles.length).toBeGreaterThan(1);
    expect(p.air).toBeLessThan(p.capacity);
    expect(p.high.y).toBeCloseTo(p.line, 2);
    expect(Math.max(...p.sides.map((q) => q.y))).toBeCloseTo(diving.landing.y, 4);
    for (const b of p.bubbles) {
      expect(b.origin).toEqual(p.high);
      expect(b.origin.y).toBeGreaterThan(diving.outside);
    }
    expect(p.wet).toBe(false);
    const left = p.air;
    p.up();
    hold(p, 0.6);
    expect(p.air).toBeCloseTo(left, 4);
    expect(p.docked).toBe(true);
  });
  it('does not pass a soaked boat and keeps the trial on recovery', () => {
    const p = lab();
    dive(p, 240, 198);
    hold(p, 0.54);
    expect(p.wet).toBe(true);
    expect(p.docked).toBe(false);
    p.up();
    hold(p, 3);
    expect(p.wet).toBe(false);
    expect(p.funnel).toBe(false);
    expect(p.air).toBeCloseTo(p.capacity, 4);
    expect(p.centre).toEqual(diving.start);
    expect(p.bonus).toBe(true);
  });
  it('keeps a blocked funnel full until vented and tracks both water and displaced air', () => {
    const p = lab();
    dive(p, 127);
    hold(p, 0.4);
    p.up();
    hold(p, 6);
    expect(p.funnel).toBe(true);
    expect(p.sample).toBe(diving.sample);
    expect(p.volume + p.transit).toBe(0);
    expect(p.escaped).toHaveLength(0);
    expect(p.down(p.inlet)).toBe(false);
    expect(p.refusal?.icon).toBe('hatch');
    expect(p.down(p.vent)).toBe(true);
    p.up();
    for (let k = 0; k < 260; k++) {
      p.step();
      expect(p.volume + p.sample + p.transit).toBeCloseTo(diving.sample, 7);
      expect(p.escaped.length).toBe(Math.floor((p.volume * p.specks) / p.bottle.capacity));
    }
    expect(p.volume).toBeCloseTo(diving.sample);
    expect(p.escaped.length).toBeGreaterThan(5);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
});
