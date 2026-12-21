import { afterEach, describe, expect, it, vi } from 'vitest';
import { worldInput } from '../../kit/world-input';
import { worldView } from '../../kit/world-scene';
import { materialOf } from '../../sim/light/cards';
import { Trial } from '../../sim/light/trial';
import { Sight, angle } from '../../sim/light/sight';
import { levels } from './levels';
import { sightLevels } from './sight-levels';
import { Control } from './control';
import { SightControl } from './seeing';

const silent = () => undefined;
const trial = (n: number, index: number) => {
  const level = levels[n - 1];
  return new Trial({ ...level, stages: [level.stages[index]] });
};
const sight = (n: number, index: number) => {
  const level = sightLevels[n - 7];
  return new Sight({ ...level, stages: [level.stages[index]] });
};
function tick(p: Trial | Sight, frames: number, contact = true) {
  for (let i = 0; i < frames; i++) p.tick(contact);
}

describe('show the cause before answering', () => {
  it('keeps the goal off stage through the tap and through a move the wrong way', () => {
    for (const level of [...levels, ...sightLevels]) {
      for (const j of level.stages.keys()) {
        const p = 'sight' in level ? sight(level.id, j) : trial(level.id, j);
        p.predict(p.prediction.key);
        tick(p, 124, false);
        expect(p.goalVisible).toBe(false);
        expect(p.answeredAt).toBeUndefined();
        expect(p.guesses).toEqual([]);
        expect(p.held).toBe(0);
      }
    }
    const p = trial(1, 1);
    p.predict(0);
    p.begin();
    p.move(0);
    expect(p.goalVisible).toBe(false);
    p.move(0.63);
    expect(p.goalVisible).toBe(true);
  });
  it('does not accept the right height from the other prop, even for the whole hold', () => {
    for (const [j, i] of [
      [0, 0],
      [1, 1],
    ]) {
      const p = trial(3, j);
      p.predict(1 - p.prediction.key);
      p.begin();
      p.move(p.destination(1 - i), 1 - i);
      expect(p.matched).toBe(true);
      tick(p, 180, false);
      expect(p.answeredAt).toBeUndefined();
      expect(p.held).toBe(0);
      expect(p.result).toBeUndefined();
      p.move(p.position(1 - i, p.stage.start), 1 - i);
      p.move(p.destination(i), i);
      expect(p.ready).toBe(true);
      expect(p.guesses).toEqual([false]);
    }
  });
  it('points to the card after the screen stalls at its stop', () => {
    const p = trial(3, 2),
      c = new Control(p, silent);
    p.predict(p.prediction.key);
    expect(c.down(c.handle(1))).toBe(true);
    c.move(c.handle(1, 0));
    tick(p, 25);
    expect(c.stalled(0)).toBe(false);
    tick(p, 10);
    expect(c.stalled(0)).toBe(true);
    expect(c.stalled(1)).toBe(false);
    c.up(true);
    expect(c.down(c.handle())).toBe(true);
    c.move(c.handle(0, p.destination()));
    expect(p.ready).toBe(true);
    expect(c.stalled(0)).toBe(false);
  });
  it('waits for a turned match, even if the new chip inherits exactly the right angle', () => {
    const p = trial(4, 0);
    p.predict(0);
    p.begin();
    p.move(p.destination());
    p.select(0);
    expect(p.matched).toBe(true);
    tick(p, 160, false);
    expect(p.guesses).toEqual([]);
    expect(p.held).toBe(0);
    p.move(0.3);
    expect(p.guesses).toEqual([]);
    p.move(0.6);
    expect(p.guesses).toEqual([true]);
    expect(p.ready).toBe(true);
    const q = trial(4, 0);
    q.predict(2);
    q.begin();
    q.select(2);
    expect(q.answeredAt).toBeUndefined();
    q.move(1);
    expect(q.guesses).toEqual([false]);
    expect(q.ready).toBe(false);
  });
  it('asks about the named move in all six rooms and waits for the light to arrive', () => {
    for (const n of [7, 8])
      for (let j = 0; j < 3; j++) {
        const p = sight(n, j),
          key = p.prediction.key;
        const visible = () =>
          p.stage.ask === 'flower'
            ? p.state.flowerSeen
            : p.state.paths[p.targets.findIndex((q) => q.kind === p.stage.ask)].seen;
        expect(Number(visible())).toBe(1 - key);
        p.predict(key);
        p.begin();
        if (p.stage.tools.length === 2) p.move('shield', { x: 870, y: 527 });
        tick(p, 120);
        expect(p.answeredAt).toBeUndefined();
        p.move(p.promptTool, p.promptPoint);
        expect(Number(visible())).toBe(key);
        if (key === 1) expect(p.answeredAt).toBeUndefined();
        tick(p, 6);
        expect(p.guesses).toEqual([true]);
      }
  });
});

describe('return to a preview with live controls', () => {
  for (const level of [...levels, ...sightLevels])
    for (const j of level.stages.keys()) {
      for (const i of level.comparisons.keys()) {
        if ('sight' in level && !level.stages[j].examples[i]) continue;
        it(`credits ${level.comparisons[i]} at the shown pose in ${level.id}.${j + 1}`, () => {
          if ('sight' in level) {
            const p = sight(level.id, j),
              c = new SightControl(p, silent);
            p.predict(p.prediction.key);
            const ghost = p.example(i);
            const drag = (tool: 'lamp' | 'gate' | 'shield', x: number, y: number) => {
              const q = p.handle(tool),
                from = c.grip(tool);
              expect(c.down(from)).toBe(true);
              c.move({ x: from.x + x - q.x, y: from.y + y - q.y });
              c.up(true);
              tick(p, 1);
            };
            if (p.returning(i)) drag('gate', 445, 98);
            for (const tool of p.stage.tools) {
              const q = ghost.handle(tool);
              drag(tool, q.x, q.y);
              expect(p.handle(tool).x).toBeCloseTo(q.x);
              expect(p.handle(tool).y).toBeCloseTo(q.y);
            }
            tick(p, 160);
            expect(p.observed[i]).toBe(true);
          } else {
            const p = trial(level.id, j),
              c = new Control(p, silent);
            p.predict(p.prediction.key);
            const ghost = p.example(i);
            const move = (k: number, t: number) => {
              expect(c.down(c.handle(k))).toBe(true);
              c.move(c.handle(k, t));
              c.up(true);
              tick(p, 1);
            };
            if (p.material) {
              const taps = (materialOf(ghost.frame.pieces[0]) - materialOf(p.frame.pieces[0]) + 3) % 3 || 3;
              for (let t = 0; t < taps; t++) {
                expect(c.down(c.handle(0))).toBe(true);
                c.up(true);
              }
              tick(p, 9);
              expect(p.frame.pieces[0].sprite).toBe(ghost.frame.pieces[0].sprite);
            } else {
              const grips = p.stage.second ? [0, 1] : [0];
              if (p.returning(i)) for (const k of grips) move(k, i ? 0 : 1);
              for (const k of grips) {
                const t = ghost.position(k);
                if (Math.abs(p.position(k) - t) < 0.01) move(k, 0.25);
                move(k, t);
                expect(p.position(k)).toBeCloseTo(t);
              }
            }
            tick(p, 30);
            expect(p.observed[i]).toBe(true);
          }
        });
      }
    }
  it('does not count a shove through merged shadows or only the vase reaching the eye', () => {
    const p = trial(5, 0);
    p.predict(1);
    p.begin();
    for (let x = 60; x <= 316; x++) {
      p.move(x / 316);
      p.tick(true);
    }
    expect(p.observed[1]).toBe(false);
    const s = sight(7, 2);
    s.predict(1);
    s.begin();
    s.move('lamp', { x: 120, y: 459 });
    expect(s.state.paths[1].seen).toBe(true);
    expect(s.state.all).toBe(false);
    tick(s, 55);
    expect(s.observed[1]).toBe(false);
  });
  it('allows a second drag on the torch barrel and indicates the stop at the source', () => {
    const p = sight(8, 1),
      c = new SightControl(p, silent);
    p.predict(1);
    c.down(p.handle('lamp'));
    c.move({ x: 352, y: 513 });
    c.up(true);
    const k = angle(p.room),
      a = p.handle('lamp');
    const q = { x: a.x - 84 * Math.cos(k) + 74 * Math.sin(k), y: a.y - 84 * Math.sin(k) - 74 * Math.cos(k) };
    expect(c.down(q)).toBe(true);
    c.move({ ...q, y: q.y - 312 });
    expect(c.warning?.edge).toBe(true);
    expect(c.warning?.point.x).toBeCloseTo(p.room.lamp.x);
    expect(c.warning!.point.y).toBeLessThan(p.room.lamp.y);
  });
});

describe('viewport, pointer capture and rail share CSS pixels', () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each([
    [568, 320, 2, 62],
    [1024, 768, 1, 66],
    [1656, 962, 2, 66],
    [1194, 834, 2, 68],
  ])('holds the inclusive 12 px band at %i × %i, density %i', (w, h, density, top) => {
    for (const l of levels.slice(0, 5))
      for (const j of l.stages.keys()) {
        for (const i of l.stages[j].second ? [0, 1] : [0]) {
          const p = trial(l.id, j),
            c = new Control(p, silent);
          p.predict(p.prediction.key);
          if (p.stage.axis === 'turn') p.select(p.prediction.key);
          if (p.stage.second) p.move(p.position(1 - i, p.stage.goal), 1 - i);
          const target = p.destination(i);
          const canvas = {
            width: w * density,
            height: h * density,
            clientWidth: w,
            clientHeight: h,
            style: {},
            getBoundingClientRect: () => ({ left: 19, top: 13, width: w, height: h }),
            hasPointerCapture: () => true,
            setPointerCapture: silent,
            releasePointerCapture: silent,
          } as unknown as HTMLCanvasElement;
          const v = worldView({ width: 1024, height: 844, inset: { top, bottom: 0 } }, canvas);
          vi.stubGlobal('window', new EventTarget());
          const reset = worldInput(canvas, () => v, {
            down: (q, view) => c.down(q, view.unit),
            move: (q) => c.move(q),
            up: (cancel) => c.up(!cancel),
          });
          const event = (t: number, delta = 0) => {
            const q = c.handle(i, t);
            const rise = p.stage.axis === 'rise';
            // Start away from the centre of the handle.
            const clientX = 19 + v.left / density + (q.x + 8) * v.unit + (rise ? 0 : delta);
            const clientY = 13 + v.top / density + (q.y - 7) * v.unit - (rise ? delta : 0);
            return { pointerId: 5, clientX, clientY, button: 0 } as PointerEvent;
          };
          canvas.onpointerdown!(event(p.position(i)));
          expect(c.drag?.index).toBe(i);
          for (const px of [-13, -12, -11, 0, 11, 12, 13, 11]) {
            canvas.onpointermove!(event(target, px));
            expect(p.fits(i), `level ${l.id}.${j + 1}, grip ${i}, offset ${px}`).toBe(Math.abs(px) <= 12);
            expect(p.offset(i) * p.unit).toBeCloseTo(-px, 5);
          }
          canvas.onpointerup!(event(target, 11));
          if (p.goalVisible) expect(p.offset(i)).toBeCloseTo(0);
          reset();
        }
      }
  });
});
