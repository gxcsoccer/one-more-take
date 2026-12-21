import { finish } from './finish-fixture';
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
function right(p: Air) {
  const [start, end] = p.guide();
  expect(p.down(start)).toBe(true);
  p.move(end);
  hold(p, 0.24);
  expect(p.docked).toBe(false);
  p.up();
  hold(p, 0.2);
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
    expect(p.docked).toBe(true);
    expect(p.centre.y).toBe(diving.landing.y);
    expect(p.bonus).toBe(true);
  });
  it.each([1, -1])('releases air from the higher lip only after sufficient tilt (%s)', (sign) => {
    const p = lab();
    dive(p, 48 * sign);
    hold(p, 0.7);
    expect(p.bubbles).toHaveLength(0);
    expect(p.air).toBe(p.capacity);
    p.move({ x: diving.start.x + sign * 128, y: diving.landing.y - 178 });
    for (let t = 0; t < 0.46; t += dt) {
      const count = p.bubbles.length;
      p.step();
      for (const b of p.bubbles.slice(count)) expect(b.origin).toEqual(p.high);
      expect(Math.max(...p.sides.map((q) => q.y))).toBeLessThanOrEqual(diving.landing.y);
    }
    expect(p.bubbles.length).toBeGreaterThan(1);
    expect(p.air).toBeLessThan(p.capacity);
    expect(p.high.y).toBeCloseTo(p.line, 2);
    expect(Math.max(...p.sides.map((q) => q.y))).toBeCloseTo(diving.landing.y, 4);
    for (const b of p.bubbles) {
      expect(b.origin.y).toBeGreaterThan(diving.outside);
    }
    expect(p.wet).toBe(false);
    const left = p.air;
    p.up();
    hold(p, 0.6);
    expect(p.air).toBeCloseTo(left, 4);
    expect(p.docked).toBe(false);
    expect(Math.abs(p.tilt)).toBeGreaterThan(0.3);
    right(p);
    expect(p.docked).toBe(true);
    expect(p.air).toBeCloseTo(left, 4);
    expect(p.bonus).toBe(false);
    hold(p, 1.03);
    expect(p.blend).toBeGreaterThan(0.1);
    expect(p.blend).toBeLessThan(1);
    hold(p, 0.7);
    expect(p.funnel).toBe(true);
  });
  it.each([-1, 1])('shows the stuck corner, keeps a level sling and lets the player refill the bell (%i)', (sign) => {
    const p = lab();
    dive(p, sign * 131);
    hold(p, 0.53);
    expect(p.corner?.y).toBeCloseTo(p.level.landing.y);
    expect(Math.sign(p.corner!.x - p.centre.x)).toBe(sign);
    const [left, rightCord] = p.cords;
    expect(left.foot).toBeCloseTo(rightCord.foot);
    expect(Math.abs(left.hook - rightCord.hook)).toBeGreaterThan(17);
    expect(p.line).toBeGreaterThan(p.boat.y + 39);
    expect(p.comparison[0]).toBeLessThan(90);
    p.up();
    hold(p, 12);
    expect(p.docked).toBe(false);
    const from = p.boat;
    expect(p.down(from)).toBe(true);
    p.move({ x: from.x - sign * 131, y: from.y - 266 });
    hold(p, 0.31);
    expect(p.corner).toBeUndefined();
    expect(p.sides.every((q) => q.y < diving.outside)).toBe(true);
    expect(p.air).toBeCloseTo(p.capacity);
    p.up();
    right(p);
    expect(p.bonus).toBe(true);
    expect(p.observedSites.has(0)).toBe(true);
  });
  it('can revisit a missed bubble after closing the vent or even emptying the funnel', () => {
    const p = lab();
    right(p);
    hold(p, 2.3);
    tap(p, p.tap);
    hold(p, 1.76);
    tap(p, p.vent);
    hold(p, 0.36);
    tap(p, p.vent);
    expect([...p.observedSites]).toEqual([1]);
    tap(p, p.vent);
    hold(p, 2.18);
    expect(p.sample).toBeCloseTo(0);
    expect(p.won).toBeUndefined();
    tap(p, p.redive);
    expect(p.reservoir).toBe(p.level.sample);
    expect(p.volume + p.transit + p.sample + p.inputWater).toBe(0);
    expect(p.open || p.docked || p.funnel).toBe(false);
    dive(p, 106);
    hold(p, 0.58);
    p.up();
    right(p);
    hold(p, 2.3);
    pour(p, false);
    expect(finish(p)).toEqual([true, true, true]);
  });
  it('does not reset a soaked boat while held, and can recover after release', () => {
    const p = lab();
    dive(p, 240, 198);
    hold(p, 0.54);
    expect(p.wet).toBe(true);
    expect(p.docked).toBe(false);
    const angle = p.tilt,
      at = { ...p.centre };
    hold(p, 4.5);
    p.move(diving.start);
    expect(p.grip?.part).toBe('cup');
    expect(p.wet).toBe(true);
    expect(p.tilt).toBe(angle);
    expect(p.centre).toEqual(at);
    p.up();
    hold(p, 3);
    expect(p.wet).toBe(false);
    expect(p.funnel).toBe(false);
    expect(p.air).toBeCloseTo(p.capacity, 4);
    expect(p.centre).toEqual(diving.start);
    expect(p.bonus).toBe(false);
    right(p);
    expect(p.docked).toBe(true);
    expect(p.bonus).toBe(true);
    hold(p, 2);
    pour(p, true);
    expect(finish(p)).toEqual([true, true, true]);
  });
  function tap(p: Air, q: { x: number; y: number }) {
    expect(p.down(q)).toBe(true);
    p.up();
  }
  function pour(p: Air, interrupt: boolean) {
    expect(p.funnel).toBe(true);
    expect(p.down(p.vent)).toBe(false);
    expect(p.sample + p.transit + p.volume).toBe(0);
    tap(p, p.tap);
    const run = (n: number) => {
      for (let i = 0; i < n; i++) {
        p.step();
        expect(p.reservoir + p.inputWater + p.sample + p.transit + p.volume).toBeCloseTo(diving.sample, 7);
        expect(p.escaped.length).toBe(Math.floor((p.volume * p.specks) / p.bottle.capacity));
      }
    };
    run(92);
    expect(p.sample).toBeCloseTo(diving.sample, 7);
    expect(p.blocked).toBe(true);
    expect(p.volume + p.transit).toBe(0);
    tap(p, p.vent);
    run(48);
    if (interrupt) {
      tap(p, p.vent);
      run(40);
      const stopped = p.volume;
      expect(stopped).toBeGreaterThan(0);
      expect(stopped).toBeLessThan(diving.sample);
      run(10);
      expect(p.volume).toBe(stopped);
      tap(p, p.vent);
    }
    run(211);
    expect(p.volume).toBeCloseTo(diving.sample);
    expect(p.escaped.length).toBeGreaterThan(5);
  }
  it.each([
    [0, false, true, false],
    [128, true, false, true],
    [106, true, true, true],
  ] as const)(
    'lets a sealed bell arrive and separates saved air from discoveries (%i)',
    (dx, interrupt, bonus, finds) => {
      const p = lab();
      if (dx) {
        dive(p, dx);
        hold(p, 0.46);
        p.up();
        expect(p.wet).toBe(false);
      }
      right(p);
      hold(p, 2);
      pour(p, interrupt);
      expect(finish(p)).toEqual([true, bonus, finds]);
    }
  );
});
