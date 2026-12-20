import { describe, expect, it } from 'vitest';
import { sightLevels } from '../../games/light/sight-levels';
import { Sight, fraction, inspect, lineOfSight, touches, walls, stop } from './sight';

describe('straight light paths to the eye', () => {
  it('handles parallel, grazing, blocked and reversed segments', () => {
    const box = { x: 4, y: 4, w: 2, h: 2 },
      a = { x: 0, y: 4 },
      b = { x: 10, y: 4 };
    expect(fraction(a, b, box)).toBeCloseTo(0.4);
    expect(stop(b, a, [box])).toEqual({ x: 6, y: 4 });
    expect(stop({ x: 0, y: 3 }, { x: 9, y: 3 }, [box])).toBeUndefined();
    expect(stop({ x: 5, y: 5 }, { x: 5, y: 5 }, [box])).toEqual({ x: 5, y: 5 });
  });
  it('does not need the lamp to see an emitter. Either broken leg obscures the vase', () => {
    const p = new Sight(sightLevels[0]);
    expect(p.state.paths.map((q) => q.seen)).toEqual([true, false, false]);
    expect(p.state.paths[1].incoming).toBeDefined();
    const stage = sightLevels[0].stages[1],
      at = inspect(stage.start, stage.targets);
    expect(at.paths[1].lit).toBe(true);
    expect(at.paths[1].reflected).toBeDefined();
    expect(at.paths[1].seen).toBe(false);
    p.move('lamp', p.stage.demo[0]);
    expect(p.matched).toBe(true);
    for (let i = 0; i < 6; i++) p.tick();
    expect(p.fade[1]).toBe(1);
    p.move('lamp', p.stage.start.lamp);
    expect(p.fade[1]).toBe(0);
    expect(p.state.paths[0].seen).toBe(true);
  });
  it('uses the same solid wall for the light pool and both sight lines', () => {
    for (const level of sightLevels)
      for (const { start } of level.stages) {
        const r = inspect(start, []),
          blocks = walls(start);
        for (let x = 253; x <= 970; x += 31)
          for (let y = 112; y < 620; y += 37) {
            const q = { kind: 'sphere' as const, x, y };
            expect(touches(q, 0, r.beam)).toBe(lineOfSight(start, q, blocks).lit);
          }
      }
  });
  it('notices just the rim of the sleeping spot', () => {
    const poly = [
      { x: 0, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 20 },
      { x: 0, y: 20 },
    ];
    expect(touches({ x: 10, y: 10 }, 2.1, poly)).toBe(true);
    expect(touches({ x: 10, y: 10 }, 1.9, poly)).toBe(false);
  });
  it.each(sightLevels.flatMap((l) => l.stages.map((s, j) => ({ level: l.id, n: j + 1, plan: { ...l, stages: [s] } }))))(
    'offers a clean, playable route for level $level, stage $n',
    ({ plan }) => {
      const p = new Sight(plan);
      expect(p.matched).toBe(false);
      p.started = true;
      p.moves = 0;
      p.stage.tools.forEach((tool, i) => {
        p.moves++;
        p.move(tool, p.stage.demo[i]);
      });
      expect(p.state.all, JSON.stringify(p.state.paths)).toBe(true);
      expect(p.state.safe).toBe(true);
      expect(
        p.state.clear,
        JSON.stringify([
          plan.id,
          p.stage.start.lamp,
          p.stage.targets.map((q) => lineOfSight(p.room, q, walls(p.room), 5)),
        ])
      ).toBe(true);
      for (let i = 0; i < 60; i++) p.tick();
      expect(p.result?.stars).toEqual([true, true, true]);
    }
  );
});
