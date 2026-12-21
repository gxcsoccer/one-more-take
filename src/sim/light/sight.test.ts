import { describe, expect, it } from 'vitest';
import { sightLevels } from '../../games/light/sight-levels';
import {
  Sight,
  fraction,
  inspect,
  lineOfSight,
  touches,
  walls,
  stop,
  gateRange,
  shutterRange,
  lampBounds,
} from './sight';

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
    expect(p.prediction).toMatchObject({ cause: 'sphere', key: 1 });
    expect(p.state.lampStop).toBeDefined();
    p.predict(0);
    p.begin();
    p.move('lamp', { x: 410, y: 431 });
    expect(p.state.lampStop).toBeDefined();
    expect(p.state.paths[1].incoming).toBeDefined();
    const stage = sightLevels[0].stages[1],
      at = inspect({ ...stage.start, gate: { ...stage.start.gate, x: 535 } }, stage.targets);
    expect(at.paths[0].lit).toBe(true);
    expect(at.paths[0].reflected).toBeDefined();
    expect(at.paths[0].seen).toBe(false);
    p.move('lamp', { x: 462, y: 526 });
    expect(p.matched).toBe(true);
    for (let i = 0; i < 6; i++) p.tick();
    expect(p.fade[1]).toBe(1);
    p.move('lamp', p.stage.start.lamp);
    expect(p.fade[1]).toBe(0);
    expect(p.state.paths[0].seen).toBe(true);
  });
  it('asks both about a dark object in line and a lit object hidden from the eye', () => {
    const [dark, blocked] = sightLevels[0].stages.map((stage) =>
      lineOfSight(stage.start, stage.targets.find((q) => q.kind === stage.ask)!)
    );
    expect(dark).toMatchObject({ lit: false, reflected: undefined });
    expect(blocked.lit).toBe(true);
    expect(blocked.reflected).toBeDefined();
  });
  it('does not send a ray into the eye from the back of a torch', () => {
    const r = sightLevels[0].stages[1].start;
    expect(inspect(r, []).lampSeen).toBe(true);
    const rear = inspect({ ...r, eye: { x: r.lamp.x - 100, y: r.lamp.y } }, []);
    expect(rear.lampStop).toBeUndefined();
    expect(rear.lampSeen).toBe(false);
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
  it('notices just the rim of the flower', () => {
    const poly = [
      { x: 0, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 20 },
      { x: 0, y: 20 },
    ];
    expect(touches({ x: 10, y: 10 }, 2.1, poly)).toBe(true);
    expect(touches({ x: 10, y: 10 }, 1.9, poly)).toBe(false);
  });
  it('needs two seconds in shade to open and closes again in direct light', () => {
    const p = new Sight(sightLevels[1]);
    p.predict(0);
    p.begin();
    expect(p.openness).toBe(0);
    expect(p.state.flowerSeen).toBe(true);
    expect(p.observed).toEqual([false, false]);
    p.move('shield', { x: 746, y: 557 });
    expect(p.state.clear).toBe(true);
    for (let i = 0; i < 119; i++) p.tick();
    expect(p.openness).toBeCloseTo(119 / 120);
    expect(p.matched).toBe(false);
    p.tick();
    expect(p.openness).toBe(1);
    expect(p.matched).toBe(true);
    expect(p.state.flowerSeen).toBe(false);
    expect(p.observed).toEqual([false, false]);
    for (let k = 0; k < 30; k++) p.tick(true);
    expect(p.observed).toEqual([true, false]);
    p.move('shield', { x: 746, y: 649 });
    expect(p.matched).toBe(false);
    expect(p.held).toBe(0);
    for (let i = 0; i < 24; i++) p.tick();
    expect(p.openness).toBe(0);
    expect(p.observed).toEqual([true, false]);
    p.move('shield', { x: 746, y: 472 });
    for (let i = 0; i < 120; i++) p.tick();
    expect(p.observed).toEqual([true, false]);
    expect(p.matched).toBe(false);
  });
  it('allows a full touch band for each one-axis sight control', () => {
    for (const [level, index, tool, range] of [
      [sightLevels[0], 1, 'gate', gateRange],
      [sightLevels[1], 0, 'shield', shutterRange],
      [sightLevels[1], 2, 'shield', shutterRange],
    ] as const) {
      const p = new Sight({ ...level, stages: [level.stages[index]] });
      if (index === 2) p.move('lamp', { x: 478, y: 472 });
      const [lo, hi] = typeof range === 'function' ? range(p.room) : range;
      const valid: number[] = [],
        shaded: number[] = [];
      for (let k = lo; k <= hi; k++) {
        p.move(tool, tool === 'gate' ? { x: k, y: 132 } : { x: 746, y: k + p.room.shield!.h / 2 });
        if (p.state.all && p.state.safe) valid.push(k);
        if (!p.state.all && p.state.safe) shaded.push(k);
      }
      expect(valid.at(-1)! - valid[0] + 1).toBe(valid.length);
      expect(valid[0] - lo).toBeGreaterThan(0.15 * (hi - lo));
      expect(hi - valid.at(-1)!).toBeGreaterThan(0.15 * (hi - lo));
      for (const unit of [258 / 844, 320 / 1024, 261 / 844, 1]) {
        expect((valid.length - 1) * unit).toBeGreaterThanOrEqual(24);
        expect(valid.length * unit).toBeLessThanOrEqual(((hi - lo) * unit) / 4);
        if (index === 0) expect((shaded.length - 1) * unit).toBeGreaterThanOrEqual(24);
      }
    }
  });
  it('offers a continuous blocked interval wider than 60 pixels on a tablet and waits for a return', () => {
    const p = new Sight({ ...sightLevels[0], stages: sightLevels[0].stages.slice(1) });
    p.predict(1);
    p.begin();
    p.move('gate', { x: 528, y: 98 });
    for (let i = 0; i < 40; i++) p.tick(true);
    expect(p.observed).toEqual([false, false]);
    const hidden = [];
    for (let x = gateRange[0]; x <= gateRange[1]; x++) {
      p.move('gate', { x, y: 98 });
      p.tick(true);
      const vase = p.state.paths[0];
      if (vase.lit && !vase.seen) {
        hidden.push(x);
        expect(vase.reflected).toBeDefined();
      }
    }
    expect(hidden.at(-1)! - hidden[0] + 1).toBe(hidden.length);
    expect(((hidden.length - 1) * 702) / 844).toBeGreaterThanOrEqual(60);
    expect(p.observed).toEqual([false, false]);
    for (const x of [535, 593]) {
      p.move('gate', { x, y: 98 });
      for (let i = 0; i < 30; i++) p.tick(true);
    }
    expect(p.compared).toBe(true);
  });
  it('keeps every lamp solution away from all four physical stops, even without the shutter', () => {
    for (const l of sightLevels)
      for (const stage of l.stages) {
        if (!stage.tools.includes('lamp')) continue;
        const p = new Sight({ ...l, stages: [stage] });
        p.predict(0);
        p.begin();
        const { left, right, top, bottom } = lampBounds(p.room),
          a = stage.start.lamp;
        for (const pos of [
          { ...a, x: left },
          { ...a, x: right },
          { ...a, y: top },
          { ...a, y: bottom },
        ]) {
          p.move('lamp', pos);
          for (let k = 0; k < 180; k++) p.tick(true);
          expect(p.matched).toBe(false);
        }
        const valid = (x: number, y: number) =>
          inspect({ ...p.room, lamp: { x, y }, shield: undefined }, stage.targets).all;
        for (let x = left; x <= right; x++) expect(valid(x, bottom) || valid(x, top)).toBe(false);
        for (let y = bottom; y <= top; y++) expect(valid(left, y) || valid(right, y)).toBe(false);
      }
  });
  it('keeps both final shutter solutions wider than 60 tablet pixels, away from the stops', () => {
    const stage = sightLevels[1].stages[2];
    const p = new Sight({ ...sightLevels[1], stages: [stage] });
    const [lo, hi] = shutterRange(p.room);
    for (const [i, x, y] of [
      [0, 425, 538],
      [1, 478, 472],
    ]) {
      p.move('lamp', { x, y });
      const valid: number[] = [];
      for (let k = lo; k <= hi; k++) {
        p.move('shield', { x: 870, y: k + p.room.shield!.h / 2 });
        if (p.state.safe && p.state.all && p.state.byLamp === Boolean(i)) valid.push(k);
      }
      expect(valid[0]).toBeGreaterThan(lo);
      expect(valid.at(-1)).toBeLessThan(hi);
      expect(valid.at(-1)! - valid[0] + 1).toEqual(valid.length);
      expect(((valid.length - 1) * 702) / 844).toBeGreaterThanOrEqual(60);
    }
  });
  it('distinguishes the two successful ways of keeping the flower in shade', () => {
    const p = new Sight({ ...sightLevels[1], stages: sightLevels[1].stages.slice(1) });
    p.predict(0);
    p.begin();
    for (const [i, x, y] of [
      [0, 425, 538],
      [1, 478, 472],
    ]) {
      p.move('lamp', { x, y });
      expect(p.state.all).toBe(true);
      expect(p.state.safe).toBe(true);
      expect(p.state.byLamp).toBe(Boolean(i));
      for (let n = 0; n < 31; n++) p.tick(true);
      expect(p.observed[i]).toBe(true);
    }
    expect(p.compared).toBe(true);
  });
});
