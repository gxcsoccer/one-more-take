import { describe, expect, it } from 'vitest';
import { levels } from '../../games/light/levels';
import { Trial, value } from './trial';
import { selection, materialOf } from './cards';
import { cast, expose, match, project } from './optics';

describe('the shape of the shadow', () => {
  it('includes the edge of a real card as a disc turns to 90 degrees', () => {
    const f = levels[3].stages[1].goal;
    const flat = cast(f, { ...f.pieces[0], yaw: 0 }),
      edge = project(f)[0];
    const width = (p: typeof edge) => Math.max(...p.shadow.map((q) => q.x)) - Math.min(...p.shadow.map((q) => q.x));
    expect(width(edge)).toBeGreaterThan(10);
    expect(width(edge)).toBeLessThan(width(flat) * 0.1);
    for (const { through, end, d } of edge.rays!) {
      expect((through.x - f.lamp.z) * f.screen).toBeCloseTo((end.x - f.lamp.z) * d);
      expect((through.y - f.lamp.h) * f.screen).toBeCloseTo((end.y - f.lamp.h) * d);
    }
  });
  it('cannot substitute either other silhouette at any step of the turn', () => {
    for (const stage of levels[3].stages) {
      const p = new Trial({ ...levels[3], stages: [stage] });
      for (const [i, m] of selection.entries()) {
        if (m.sprite === stage.goal.pieces[0].sprite) continue;
        p.select(i);
        for (let degree = 0; degree <= 90; degree++) {
          p.set((degree * Math.PI) / 180);
          expect(p.matched, m.sprite + ' at ' + degree).toBe(false);
        }
      }
    }
  });
  it('judges the union of two overlapping shadows and needs both', () => {
    for (const stage of levels[4].stages) {
      const casts = project(stage.goal),
        goal = expose(casts);
      const left = expose(casts.slice(0, 1)),
        right = expose(casts.slice(1));
      expect(match(left, right)).toBeGreaterThan(0.02);
      expect(match(left, goal)).toBeLessThan(0.89);
      expect(match(right, goal)).toBeLessThan(0.89);
    }
  });
  it('multiplies transmittance and reverses from the current density on a rapid tap', () => {
    const f = levels[5].stages[0].goal;
    const a = project(f)[0];
    a.opacity = 0.46;
    expect(Math.max(...expose([a, a])) / 255).toBeCloseTo(1 - 0.54 ** 2, 2);
    const p = new Trial(levels[5]);
    p.cycle(0);
    for (let i = 0; i < 4; i++) p.tick();
    const x = p.frame.pieces[0].opacity;
    expect(x).toBeGreaterThan(0.072);
    expect(x).toBeLessThan(0.99);
    p.cycle(0);
    expect(p.frame.pieces[0].opacity).toBe(x);
    for (let i = 0; i < 10; i++) p.tick();
    expect(p.frame.pieces[0].opacity).toBeCloseTo(0.46);
  });
  it('counts both rails independently and keeps observations through retries', () => {
    const p = new Trial(levels[4]);
    p.started = true;
    p.set(135, 0);
    p.tick();
    expect(p.observed).toEqual([true, false]);
    p.set(p.stage.start.pieces[0].d, 0);
    p.tick();
    p.set(328, 1);
    p.tick();
    expect(p.compared).toBe(true);
    expect(p.matched).toBe(false);
  });
  it('compares the post only after its shadow has settled on the new material', () => {
    const p = new Trial(levels[5]);
    p.started = true;
    p.cycle(0);
    p.tick();
    expect(p.observed).toEqual([false, false]);
    for (let i = 0; i < 10; i++) p.tick();
    expect(p.observed).toEqual([true, false]);
    p.cycle(0);
    for (let i = 0; i < 10; i++) p.tick();
    expect(p.observed).toEqual([true, false]);
    p.cycle(0);
    for (let i = 0; i < 10; i++) p.tick();
    expect(p.compared).toBe(true);
  });
  it('can solve every stage by the given controls, never at rest', () => {
    for (const level of levels) {
      const p = new Trial(level);
      for (const stage of level.stages) {
        expect(p.matched, 'initial state ' + level.id).toBe(false);
        expect(p.stage).toBe(stage);
        p.started = true;
        p.moves++;
        if (stage.axis === 'turn') p.select(selection.findIndex((s) => s.sprite === stage.goal.pieces[0].sprite));
        if (p.material) {
          stage.goal.pieces.forEach((q, i) => {
            for (let j = 0; j < 2 && materialOf(p.frame.pieces[i]) !== materialOf(q); j++) p.cycle(i);
          });
        } else {
          p.set(value(stage.goal, stage.axis));
          if (stage.axis === 'pair') p.set(value(stage.goal, stage.axis, 1), 1);
        }
        for (let i = 0; i < 72; i++) p.tick();
        expect(p.score, 'final score ' + level.id).toBeCloseTo(1, 3);
        expect(p.held).toBeGreaterThanOrEqual(1);
        for (let i = 0; i < 33; i++) p.tick();
      }
      expect(p.result?.stars).toEqual([true, true, true]);
    }
  });
});
