import { describe, expect, it } from 'vitest';
import { Trial } from '../../sim/light/trial';
import { Sight } from '../../sim/light/sight';
import { project, expose, match } from '../../sim/light/optics';
import { distance } from '../../sim/beam';
import { levels } from './levels';
import { sightLevels } from './sight-levels';
import { Control } from './control';
import { SightControl } from './seeing';

const silent = () => undefined;
function step(c: Control | SightControl, n: number) {
  for (let i = 0; i < n; i++) {
    c.tick();
    c.game.tick(!!c.drag);
  }
}
describe('light gestures', () => {
  it('never gives a demonstration a gold hold or a record, and returns all props to their starts', () => {
    for (const level of levels)
      for (const stage of level.stages) {
        // Each verb has one example. Later stages with the same verb open directly.
        if (level.stages.find((s) => s.axis === stage.axis) !== stage) continue;
        const p = new Trial({ ...level, stages: [stage] });
        const c = new Control(p, silent);
        let solved = false;
        for (let i = 0; i < 320; i++) {
          step(c, 1);
          solved ||= p.matched;
        }
        expect(solved, 'example of ' + stage.axis).toBe(false);
        expect([p.moves, p.elapsed, p.held, p.result]).toEqual([0, 0, 0, undefined]);
        expect(p.frame).toEqual(stage.start);
        expect(p.observed).toEqual([false, false]);
      }
  });
  it('separates the two grips, keeps both silhouettes on the screen and starts with a gap', () => {
    const p = new Trial(levels[4]);
    const c = new Control(p, silent);
    const [a, b] = project(p.frame);
    expect(match(expose([a]), expose([b]))).toBe(0);
    p.set(p.range(0)[1]);
    p.set(p.range(1)[0], 1);
    expect(distance(c.handle(), c.handle(1))).toBeGreaterThan(88);
    for (const i of [0, 1]) {
      expect(c.hit(c.handle(i))).toBe(i);
      for (const k of p.range(i)) {
        p.set(k, i);
        const ends = p.shadows[i].shadow;
        expect(ends.every((v) => Math.abs(v.x) < 159 && v.y > 7 && v.y < 392)).toBe(true);
      }
    }
    for (const stage of p.level.stages) {
      const t = new Trial({ ...p.level, stages: [stage] });
      t.set(stage.goal.pieces[0].d + 10);
      t.set(stage.goal.pieces[1].d - 10, 1);
      expect(t.matched).toBe(true);
    }
  });
  it('replies at the finger when a lamp is fixed and marks a real stop on the shutter', () => {
    const a = new Control(new Trial(levels[2]), silent);
    step(a, 240);
    a.down({ x: 209, y: 498 });
    expect(a.drag).toBeUndefined();
    expect(a.warning).toMatchObject({ point: { x: 209, y: 498 }, edge: false });
    const c = new SightControl(new Sight(sightLevels[1]), silent);
    step(c, 360);
    const q = c.game.handle('shield');
    c.down(q);
    c.move({ ...q, y: 290 });
    expect(c.warning?.edge).toBe(true);
    expect(c.game.room.shield!.y).toBe(312);
    c.move({ ...q, y: 555 });
    expect(c.game.matched).toBe(true);
    expect(c.warning).toBeUndefined();
  });
  it('holds the solved room under the pointer, then leaves a beat before the next stage and the results', () => {
    const p = new Sight(sightLevels[0]),
      c = new SightControl(p, silent);
    for (const [i, to] of [
      { x: 488, y: 580 },
      { x: 640, y: 196 },
    ].entries()) {
      step(c, 245);
      c.down(p.handle(p.stage.tools[0]));
      c.move(to);
      step(c, 155);
      const pose = structuredClone(p.room);
      c.move({ x: 104, y: 253 });
      step(c, 30);
      expect(p.room).toEqual(pose);
      expect(p.index).toBe(i);
      expect(p.result).toBeUndefined();
      c.up(true);
      step(c, 22);
      expect(p.index).toBe(i);
      expect(p.result).toBeUndefined();
      step(c, 9);
    }
    expect(p.result?.stars).toEqual([true, true, true]);
  });
  it('a fast, accurate match in only one direction does not earn a comparison', () => {
    const p = new Trial({ ...levels[0], stages: levels[0].stages.slice(0, 1) });
    p.started = true;
    p.set(p.stage.goal.lamp.z);
    for (let i = 0; i < 61; i++) p.tick();
    expect(p.observed).toEqual([false, true]);
    expect(p.result?.stars).toEqual([true, true, false]);
  });
  it('awards all three stars on the first correct attempt even after exploring every stage at length', () => {
    const p = new Trial(levels[0]);
    p.moves = 100;
    for (const [i, s] of p.level.stages.entries()) {
      p.started = true;
      for (let k = 0; k < 3600; k++) p.tick();
      p.set(s.goal.lamp.z);
      for (let k = 0; k < 95; k++) p.tick();
      expect(p.observed).toEqual([i >= 1, true]);
    }
    expect(p.elapsed).toBeGreaterThan(180);
    expect(p.result?.stars).toEqual([true, true, true]);
  });
});
