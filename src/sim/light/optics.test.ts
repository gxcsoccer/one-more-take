import { describe, expect, it } from 'vitest';
import { levels } from '../../games/light/levels';
import { cast, expose, match, project } from './optics';
import { Trial, dt, value } from './trial';
import { radius } from './rail';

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
    expect(project(f)[0].shadow[0].x - a.shadow[0].x).toBeCloseTo(
      11 * (1 - (f.screen - f.lamp.d) / (f.pieces[0].d - f.lamp.d))
    );
    expect(match(expose([]), expose([]))).toBe(0);
    f.pieces[0].d = f.screen;
    expect(() => project(f)).toThrow(RangeError);
  });
  it('requires an uninterrupted second, even if a drag leaves and re-enters between ticks', () => {
    const p = new Trial(levels[0]),
      k = p.position(0, p.stage.goal);
    p.predict(0);
    p.begin();
    p.move(k);
    for (let j = 0; j < 59; j++) p.tick();
    expect(p.next).toBe(0);
    expect(p.held).toBeCloseTo(1 - dt);
    p.move(1);
    p.move(k);
    expect(p.held).toBe(0);
    for (let j = 0; j < 60; j++) p.tick();
    expect(p.next).toBeCloseTo(0.45);
  });
});

describe('Rails and rulers', () => {
  it('doubles the actual height, then shortens the shadow by raising the lamp', () => {
    const [first, rise] = levels[1].stages;
    const p = new Trial(levels[1]);
    const before = p.height;
    p.move(p.position(0, first.goal));
    expect(p.frame.pieces).toEqual(first.start.pieces);
    expect(p.height).toBe(2 * before);
    expect(new Trial({ ...levels[1], stages: [rise] }).height).toBe(2 * before);
    const q = new Trial({ ...levels[1], stages: [rise] });
    const initial = q.height;
    q.move(q.position(0, rise.goal));
    expect(q.frame.lamp.h).toBeGreaterThan(rise.start.lamp.h);
    expect(q.height).toBeLessThan(initial);
    expect(q.frame.lamp.d).toBe(rise.start.lamp.d);
  });
  it('resolves even the final tiny motion instead of jumping the lamp to the answer', () => {
    for (const stage of levels[1].stages) {
      const p = new Trial({ ...levels[1], stages: [stage] });
      const to = p.position(0, stage.goal);
      let last = -Infinity;
      for (const t of [0, to - 0.105, to - 0.099, to - 0.04, to, to + 0.04, to + 0.099, to + 0.105, 1]) {
        p.move(t);
        const k = value(p.frame, stage.axis);
        expect(k).toBeGreaterThan(last);
        expect(p.position()).toBeCloseTo(t, 8);
        expect(p.matched).toBe(Math.abs(t - to) * p.travel <= 12);
        if (t !== to) expect(k).not.toEqual(value(stage.goal, stage.axis));
        last = k;
      }
      expect(p.height).toBeLessThan(400);
    }
  });
  it('skips the end stops and leaves a finger-sized match on every continuous rail', () => {
    for (const level of levels.slice(0, 5))
      for (const stage of level.stages) {
        const p = new Trial({ ...level, stages: [stage] });
        expect(p.matched).toBe(false);
        if (stage.axis === 'distance')
          for (const a of [0, 1])
            for (const b of [0, 1]) {
              p.move(a);
              p.move(b, 1);
              expect(p.matched).toBe(false);
            }
        if (stage.axis === 'turn') p.select(p.prediction.key);
        const targets = stage.second
          ? [p.position(0, stage.goal), p.position(1, stage.goal)]
          : [p.position(0, stage.goal)];
        targets.forEach((k, i) => p.move(k, i));
        targets.forEach((t, i) => {
          const [lo, hi] = i ? stage.second! : stage.range;
          const physical = (value(stage.goal, stage.axis, i) - lo) / (hi - lo);
          for (const v of [physical, t]) {
            expect(v).toBeGreaterThan(0.15);
            expect(v).toBeLessThan(0.85);
          }
          for (const unit of [258 / 844, 320 / 1024, 261 / 844, 324 / 844, 702 / 844, 1, 1.5]) {
            p.unit = unit;
            const halfBand = radius(unit) / p.travel;
            expect(2 * halfBand * p.travel * unit).toBeCloseTo(24);
            expect(2 * halfBand).toBeLessThanOrEqual(0.25);
            for (const step of [-1, 1]) {
              p.move(t + step * halfBand, i);
              expect(p.matched, level.id + ' boundary on ' + stage.axis).toBe(true);
              p.move(t + step * (halfBand + 0.001), i);
              expect(p.matched).toBe(false);
              p.move(t, i);
            }
          }
        });
      }
  });
  it('rejects a straight shove from the start even with a short landscape phone', () => {
    for (const l of levels.slice(0, 5))
      for (const stage of l.stages)
        for (const i of stage.second ? [0, 1] : [0])
          for (const k of [0, 1]) {
            const p = new Trial({ ...l, stages: [stage] });
            p.unit = 258 / 844;
            if (stage.axis === 'turn') p.select(p.prediction.key);
            p.move(k, i);
            expect(p.matched).toBe(false);
            if (stage.axis === 'lamp' || stage.axis === 'rise') expect(p.height).toBeLessThan(400);
          }
  });
  it('moving the card away shortens and sharpens the shadow, moving the screen away enlarges it', () => {
    const p = new Trial(levels[2]),
      h = p.height,
      blur = p.shadows[0].blur;
    p.move(1);
    expect(p.height).toBeLessThan(h);
    expect(p.shadows[0].blur).toBeLessThan(blur);
    const card = structuredClone(p.frame.pieces),
      height = p.height;
    p.move(1, 1);
    expect(p.height).toBeGreaterThan(height);
    expect(p.frame.pieces).toEqual(card);
    expect(p.frame.lamp).toEqual(p.stage.start.lamp);
  });
  it('offers two solutions, then needs both handles and never a shove to the end', () => {
    expect(levels[2].stages).toHaveLength(3);
    levels[2].stages.forEach((stage, n) => {
      for (const i of [0, 1]) {
        const p = new Trial({ ...levels[2], stages: [stage] });
        const t = p.destination(i);
        p.move(t, i);
        expect(p.matched).toBe(n < 2);
        p.move(0, i);
        expect(p.matched).toBe(false);
        p.move(1, i);
        expect(p.matched).toBe(false);
        p.move(p.position(0, stage.goal));
        p.move(p.position(1, stage.goal), 1);
        expect(p.matched).toBe(true);
      }
    });
  });
});
