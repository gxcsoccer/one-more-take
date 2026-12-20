import { describe, expect, it } from 'vitest';
import { levels } from '../../games/light/levels';
import { cast, expose, match, project } from './optics';
import { Trial, dt, value } from './trial';

describe('the receiving screen', () => {
  it('maps every corner onto a straight ray before clipping the shadow at the table', () => {
    const f = levels[0].stages[0].start,
      p = f.pieces[0],
      q = cast(f, p);
    const k = (f.screen - f.lamp.d) / (p.d - f.lamp.d);
    for (const [j, a] of q.shape.entries()) {
      const b = q.shadow[j];
      expect(b.x - f.lamp.z).toBeCloseTo(k * (a.x - f.lamp.z));
      expect(b.y - f.lamp.h).toBeCloseTo(k * (a.y - f.lamp.h));
    }
    expect(q.shadow[0].y).toBeLessThan(0);
    expect(q.blur).toBeCloseTo(1.6 * (k - 1));
  });
  it('moves opposite the lamp and cannot match an empty screen', () => {
    const f = structuredClone(levels[0].stages[0].start);
    const a = project(f)[0];
    f.lamp.z += 11;
    expect(project(f)[0].shadow[0].x - a.shadow[0].x).toBeCloseTo(11 * (1 - f.screen / f.pieces[0].d));
    expect(match(expose([]), expose([]))).toBe(0);
    f.pieces[0].d = f.screen;
    expect(() => project(f)).toThrow(RangeError);
  });
  it('requires an uninterrupted second, even if a drag leaves and re-enters between ticks', () => {
    const p = new Trial(levels[0]),
      k = value(p.stage.goal, p.stage.axis);
    p.started = true;
    p.set(k);
    for (let i = 0; i < 59; i++) p.tick();
    expect(p.next).toBe(0);
    expect(p.held).toBeCloseTo(1 - dt);
    p.set(57);
    p.set(k);
    expect(p.held).toBe(0);
    for (let i = 0; i < 60; i++) p.tick();
    expect(p.next).toBeGreaterThan(p.age);
  });
  it('cannot solve the opening by watching the demonstration', () => {
    const p = new Trial(levels[0]);
    p.set(value(p.stage.goal, p.stage.axis));
    for (let i = 0; i < 900; i++) p.tick();
    expect(p.held).toBe(0);
    expect(p.result).toBeUndefined();
    expect(p.elapsed).toBe(0);
  });
});

describe('measurement on the distance rails', () => {
  it('doubles the real height by moving only the light source', () => {
    const p = new Trial(levels[1]);
    expect(p.height).toBe(175);
    expect(p.wanted).toBe(350);
    const piece = structuredClone(p.frame.pieces);
    let h = p.height;
    for (let k = 0; k <= 304; k += 4) {
      p.set(k);
      expect(p.height).toBeGreaterThanOrEqual(h);
      h = p.height;
    }
    expect(p.frame.pieces).toEqual(piece);
    expect(p.frame.screen).toBe(594);
  });
  it('makes a smaller, sharper shadow as the card approaches the screen', () => {
    const p = new Trial(levels[2]);
    p.set(158);
    const before = p.shadows[0],
      h = p.height;
    p.set(355);
    expect(p.height).toBeLessThan(h);
    expect(p.shadows[0].blur).toBeLessThan(before.blur);
    expect(p.frame.screen).toBe(594);
    expect(p.frame.lamp).toEqual(p.stage.start.lamp);
  });
  it('keeps the comparison fixed when moving the screen itself', () => {
    const p = new Trial({ ...levels[2], stages: levels[2].stages.filter((s) => s.axis === 'wall') });
    const wanted = p.wanted,
      h = p.height;
    p.set(p.stage.goal.screen);
    expect(p.wanted).toBe(wanted);
    expect(p.height).toBeLessThan(h);
    expect(p.score).toBe(1);
    expect(p.frame.pieces).toEqual(p.stage.start.pieces);
  });
});

describe('ruler detents', () => {
  it('uses the same five percent band for every height and centres both the picture and the labels', () => {
    for (const level of levels.slice(1, 3))
      for (const s of level.stages) {
        const trial = new Trial({ ...level, stages: [s] });
        let inside = false,
          outside = false;
        for (let k = s.range[0]; k <= s.range[1]; k += 0.5) {
          trial.set(k);
          const error = trial.error;
          if (error < 0.042 || error > 0.061) continue;
          trial.set(k, 0, true);
          if (error <= 0.05) {
            expect(trial.height).toBe(trial.wanted);
            expect(trial.score).toBe(1);
            expect(trial.accuracy).toBeLessThan(0.94);
            inside = true;
          } else {
            expect(trial.matched).toBe(false);
            outside = true;
          }
        }
        expect(inside && outside, s.axis).toBe(true);
      }
  });
  it('ends the lamp rail at double height, without overrunning the screen', () => {
    const p = new Trial(levels[1]);
    p.set(1e3);
    expect(p.height).toBe(350);
    expect(p.frame.pieces[0].d - p.frame.lamp.d).toBeGreaterThan(72);
    expect(Math.max(...p.shadows[0].shadow.map((point) => point.y))).toBeCloseTo(350);
  });
});
