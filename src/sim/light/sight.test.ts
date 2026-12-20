import { describe, expect, it } from 'vitest';
import { sightLevels } from '../../games/light/sight-levels';
import { Sight, fraction, inspect, lineOfSight, touches, walls, stop } from './sight';

// Solve from ordinary positions, independent of the ghost's partial gestures.
const routes = [
  [[{ x: 488, y: 580 }], [{ x: 640, y: 196 }]],
  [
    [{ x: 746, y: 547 }],
    [{ x: 475, y: 571 }],
    [
      { x: 463, y: 588 },
      { x: 746, y: 541 },
    ],
  ],
];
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
    expect(p.state.paths.map((q) => q.seen)).toEqual([true, false]);
    expect(p.state.lampStop).toBeDefined();
    p.move('lamp', p.stage.demo[0]);
    expect(p.state.lampStop).toBeUndefined();
    expect(p.state.paths[1].incoming).toBeDefined();
    const stage = sightLevels[0].stages[1],
      at = inspect(stage.start, stage.targets);
    expect(at.paths[1].lit).toBe(true);
    expect(at.paths[1].reflected).toBeDefined();
    expect(at.paths[1].seen).toBe(false);
    p.move('lamp', routes[0][0][0]);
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
  it('notices just the rim of the photo', () => {
    const poly = [
      { x: 0, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 20 },
      { x: 0, y: 20 },
    ];
    expect(touches({ x: 10, y: 10 }, 2.1, poly)).toBe(true);
    expect(touches({ x: 10, y: 10 }, 1.9, poly)).toBe(false);
  });
  it('the first shutter sweep bleaches the print, and shading it clears both legs to the ball', () => {
    const p = new Sight(sightLevels[1]);
    p.showing = true;
    p.room.sweep = -1.03;
    p.move('shield', p.handle('shield'));
    expect(p.state.safe).toBe(true);
    p.room.sweep = 0;
    p.move('shield', p.handle('shield'));
    for (let i = 0; i < 24; i++) p.tick();
    expect(p.bleached).toBe(1);
    expect(p.state.paths[1].seen).toBe(false);
    const from = p.handle('shield').y;
    p.move('shield', p.stage.demo[0]);
    expect(p.handle('shield').y - from).toBeGreaterThan(115);
    for (let i = 0; i < 120; i++) p.tick(true);
    expect(p.bleached).toBe(0);
    expect(p.state.clear).toBe(true);
    expect(p.held).toBe(0);
    expect(p.result).toBeUndefined();
    expect(p.observed).toEqual([false, false]);
  });
  it('the eye badge distinguishes direct light from reflection, and a visible ball from a recovered print', () => {
    const room = new Sight(sightLevels[0]);
    room.started = true;
    room.move('lamp', room.stage.demo[0]);
    room.tick();
    expect(room.observed).toEqual([true, false]);
    room.move('lamp', routes[0][0][0]);
    room.tick();
    expect(room.compared).toBe(true);

    const photo = new Sight(sightLevels[1]);
    photo.started = true;
    photo.move('shield', routes[1][0][0]);
    photo.tick();
    expect(photo.observed).toEqual([true, false]);
    for (let i = 0; i < 22; i++) photo.tick();
    expect(photo.compared).toBe(true);
  });
  it('previews the other sight gestures without giving away the answer', () => {
    for (const l of sightLevels)
      for (const [i, s] of l.stages.entries()) {
        if (l.id === 8 && i === 0) continue;
        const p = new Sight({ ...l, stages: [s] });
        s.tools.forEach((tool, j) => p.move(tool, s.demo[j]));
        expect(p.matched).toBe(false);
      }
  });
  it.each(sightLevels.flatMap((l) => l.stages.map((s, j) => ({ level: l.id, n: j + 1, plan: { ...l, stages: [s] } }))))(
    'offers a clean, playable route for level $level, stage $n',
    ({ plan, n }) => {
      const p = new Sight(plan);
      expect(p.matched).toBe(false);
      p.started = true;
      p.moves = 0;
      p.stage.tools.forEach((tool, i) => {
        p.moves++;
        p.move(tool, routes[plan.id - 7][n - 1][i]);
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
