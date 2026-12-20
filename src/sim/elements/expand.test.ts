import { describe, expect, it } from 'vitest';
import { expansion } from '../../games/elements/levels/heat';
import { Expand, expanded } from './expand';
import { dt } from '../elements';
function run(p: Expand, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt) && !p.won; i++) p.step();
}
function heat(p: Expand, seconds: number) {
  expect(p.down(p.hotPlate)).toBe(true);
  run(p, seconds);
  p.up();
}
describe('Thermal expansion', () => {
  it('has an anchored end, a real gap, and contracts when left to cool', () => {
    const p = new Expand(expansion);
    expect(p.length).toBeCloseTo(424);
    expect(expanded(170)).toBeCloseTo(1.08);
    heat(p, 2);
    const hot = p.length;
    expect(hot).toBeGreaterThan(424);
    expect(p.contact).toBe(false);
    run(p, 6);
    expect(p.length).toBeLessThan(hot);
    heat(p, 5);
    expect(p.contact).toBe(true);
    run(p, 3);
    expect(p.stage).toBe(1);
  });
  it('cannot cross if even a fully expanded bar falls short', () => {
    const p = new Expand({ ...expansion, gap: 38 });
    heat(p, 14);
    expect(p.contact).toBe(false);
    expect(p.stage).toBe(0);
  });
  it('heating the ball jams it harder, heating the ring makes the hole grow', () => {
    const p = new Expand(expansion);
    heat(p, 7);
    expect(p.down(p.level.ring)).toBe(true);
    run(p, 4);
    expect(p.ballSize).toBeGreaterThan(1);
    expect(p.free).toBe(false);
    expect(p.runs[0].at(-1)).toBeCloseTo(20);
    expect(p.runs[1].at(-1)).toBeGreaterThan(120);
    p.up();
    heat(p, 2);
    expect(p.free).toBe(false);
    expect(p.ringSize).toBeGreaterThan(1);
    heat(p, 6);
    expect(p.stage).toBe(2);
    expect(p.bonus).toBe(true);
  });
  it('requires the stem and bulb, then shows rising AND falling liquid', () => {
    const p = new Expand(expansion);
    heat(p, 7);
    heat(p, 6);
    expect(p.down(p.hotPlate)).toBe(true);
    p.up();
    expect(p.attached).toBe(false);
    expect(p.down(p.level.stem)).toBe(true);
    p.move(p.target);
    p.up(true);
    expect(p.attached).toBe(false);
    expect(p.down(p.level.stem)).toBe(true);
    p.move(p.target);
    p.up();
    expect(p.attached).toBe(true);
    const low = p.column;
    heat(p, 3);
    expect(p.column).toBeGreaterThan(low);
    expect(p.pastMark).toBe(false);
    run(p, 2);
    expect(p.cooled).toBe(true);
    heat(p, 7);
    expect(p.pastMark).toBe(true);
    expect(p.won).toBeUndefined();
    run(p, 6);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
});
