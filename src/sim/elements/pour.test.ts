import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { Pour, Vessel, transform } from './pour';
import { measure, relay } from '../../games/elements/levels/matter';
import { dt } from '../elements';

function wait(p: Pour, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    p.step();
    expect(p.total).toBeCloseTo(p.volume, 6);
  }
}
function start(p: Pour, i = p.index) {
  const h = p.handle(i);
  expect(p.down(h)).toBe(true);
  p.move({ x: h.x + 394, y: h.y - 184 });
}
function tip(p: Pour, i = p.index) {
  start(p, i);
  wait(p, 1.95);
  p.up();
  wait(p, 2.25);
}

describe('A measured pour', () => {
  it('does not release anything until the water reaches the lower lip', () => {
    const p = new Pour(relay, kit.assets);
    const h = p.handle();
    p.down(h);
    p.move({ x: h.x + 146, y: h.y });
    wait(p, 1);
    expect(p.amount).toBe(150);
    expect(p.flying).toBe(false);
    p.move({ x: h.x + 391, y: h.y - 220 });
    wait(p, 0.1);
    expect(p.received).toBe(0);
    const lip = transform(p.pose(), p.source, p.source.lip);
    expect(p.stream[0].from).toEqual(lip);
    expect(p.inFlight).toBeGreaterThan(1);
    p.up();
    wait(p, 1.1);
    expect(p.inFlight).toBe(0);
    expect(p.received).toBeGreaterThan(1);
    expect(p.amount).toBeGreaterThan(1);
    expect(p.bonus).toBe(true);
    for (let i = 0; i < 3; i++) tip(p);
    expect(p.received).toBeCloseTo(150);
    expect(p.dest.id).toBe('cylinder');
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('has consistent units for each unscaled, non-rectangular vessel', () => {
    const c = new Vessel(kit.assets, 'cylinder');
    expect(c.capacity).toBeCloseTo(200, 5);
    for (const id of relay.shapes) {
      const v = new Vessel(kit.assets, id);
      expect(v.unit).toBe(c.unit);
      expect(v.holds(0)).toBeGreaterThan(150);
      expect(v.holds(2.4)).toBeCloseTo(0, 5);
      expect(v.holds(0.77)).toBeCloseTo(v.holds(-0.77), 6);
    }
  });
  it('requires draining a measured sample, returns the short one and counts a fair comparison', () => {
    const p = new Pour(measure, kit.assets);
    for (let i = 0; i < 2; i++) {
      tip(p, i);
      expect(p.received).toBeCloseTo(measure.supply[i]);
      expect(p.measuring).toBe(true);
      expect(p.down(p.handle(1 - i))).toBe(false);
      expect(p.refusal?.icon).toBe('hatch');
      expect(p.down(p.valve)).toBe(true);
      p.up();
      wait(p, 0.18);
      expect(p.tank).toBe(0);
      expect(p.inFlight).toBeGreaterThan(1);
      wait(p, 3.55);
      if (!i) {
        expect(p.measuring).toBe(false);
        expect(p.amount).toBeCloseTo(140);
        expect(p.won).toBeUndefined();
      }
    }
    expect(p.tank).toBeCloseTo(180);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('allows the correct first guess but keeps the comparison star empty', () => {
    const p = new Pour(measure, kit.assets);
    tip(p, 1);
    p.down(p.valve);
    p.up();
    wait(p, 4);
    expect(p.won?.stars).toEqual([true, false, true]);
  });
  it('locks a partly measured sample and never mixes the two jugs', () => {
    const p = new Pour(measure, kit.assets);
    start(p, 1);
    wait(p, 0.11);
    p.up(true);
    wait(p, 0.92);
    expect(p.down(p.handle(0))).toBe(false);
    expect(p.index).toBe(1);
    expect(p.total).toBeCloseTo(180);
  });
});
