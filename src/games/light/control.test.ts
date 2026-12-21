import { describe, expect, it } from 'vitest';
import { Trial } from '../../sim/light/trial';
import { materialOf } from '../../sim/light/cards';
import { Sight } from '../../sim/light/sight';
import { project, expose, match } from '../../sim/light/optics';
import { distance } from '../../sim/beam';
import { levels } from './levels';
import { sightLevels } from './sight-levels';
import { Control } from './control';
import { SightControl } from './seeing';
import { source } from './projector';
import { questions } from './challenge';

const silent = () => undefined;
function advance(p: Trial | Sight, n: number, pressed = false) {
  for (let k = 0; k < n; k++) p.tick(pressed);
}
function step(c: Control | SightControl, n: number) {
  for (let i = 0; i < n; i++) {
    c.tick();
    c.game.tick(!!c.drag);
  }
}
const routes = [
  [[{ x: 462, y: 526 }], [{ x: 593, y: 98 }], [{ x: 390, y: 475 }]],
  [
    [{ x: 746, y: 605 }],
    [{ x: 425, y: 538 }],
    [
      { x: 425, y: 538 },
      { x: 870, y: 527 },
    ],
  ],
];
function solve(p: Trial | Sight, extra = false) {
  if (p.asking) p.predict(p.prediction.key);
  if (p instanceof Sight) {
    const route = routes[p.level.id - 7][p.index];
    p.stage.tools.forEach((tool, i) => {
      p.begin();
      p.move(tool, extra && p.room.flower && p.index === 1 ? { x: 478, y: 472 } : route[i]);
    });
    expect(p.state.clear).toBe(true);
  } else if (p.material) {
    p.stage.goal.pieces.forEach((piece, i) => {
      const turns = (3 + materialOf(piece) - materialOf(p.frame.pieces[i])) % 3;
      for (let k = 0; k < turns; k++) {
        p.begin();
        p.cycle(i);
        advance(p, 12);
      }
    });
  } else {
    if (p.stage.axis === 'turn') {
      p.begin();
      p.select(p.prediction.key);
    }
    for (const i of p.stage.second ? [0, 1] : [0]) {
      p.begin();
      p.move(p.position(i, p.stage.goal), i);
    }
    expect(p.matched).toBe(true);
  }
}
function compare(p: Trial | Sight) {
  p.begin();
  if (p instanceof Sight) {
    if (p.index === 1 && p.stage.tools.includes('gate')) {
      p.move('gate', { x: 445, y: 98 });
      p.tick();
      p.move('gate', { x: 535, y: 98 });
      advance(p, 31, true);
    }
  } else if (p.material) {
    for (let i = 0; i < 3; i++) {
      p.cycle(0);
      advance(p, 42, true);
    }
  } else {
    if (p.stage.axis === 'turn') p.select(2);
    for (const t of [0.5, 1, 0]) {
      p.move(t);
      if (p.stage.second) p.move(1 - t, 1);
      advance(p, 31, true);
    }
  }
}
describe('light gestures', () => {
  it('never changes any prop or the score before play, even when the hint is interrupted', () => {
    for (const level of [...levels, ...sightLevels]) {
      const c = 'sight' in level ? new SightControl(new Sight(level), silent) : new Control(new Trial(level), silent);
      const p = c.game;
      for (const [index, stage] of level.stages.entries()) {
        step(c, 72);
        const pose = () => (p instanceof Sight ? p.room : p.frame);
        expect(pose()).toEqual(stage.start);
        expect(p.started).toBe(false);
        expect(p.asking).toBe(true);
        expect(p.held).toBe(0);
        expect(p.matched).toBe(false);
        c.down({ x: 26, y: 64 });
        expect(c.demo).toBe(false);
        expect(c.warning).toBeUndefined();
        p.predict(0);
        c.down({ x: 26, y: 64 });
        expect(c.warning?.edge).toBe(false);
        step(c, 90);
        expect(c.warning).toBeDefined();
        step(c, 137);
        expect(c.warning).toBeUndefined();
        expect(pose()).toEqual(stage.start);
        expect(p.index).toBe(index);
        expect(p.result).toBeUndefined();
        solve(p);
        advance(p, 257);
      }
    }
  });
  it('only offers reachable previews in the current room, without touching the experiment', () => {
    for (const l of [...levels, ...sightLevels])
      for (const index of l.stages.keys()) {
        const p =
          'sight' in l
            ? new Sight({ ...l, stages: [l.stages[index]] })
            : new Trial({ ...l, stages: [l.stages[index]] });
        const before = structuredClone(p instanceof Trial ? p.frame : p.room);
        p.predict(p.prediction.key);
        for (const i of p.comparison.keys()) {
          if (p instanceof Sight && !p.stage.examples[i]) continue;
          const preview = p.example(i);
          expect(preview.stage).toEqual(p.stage);
          expect(preview).not.toBe(p);
          if (preview instanceof Sight) {
            expect(preview.room.eye).toEqual(preview.stage.start.eye);
            expect(preview.targets).toEqual(preview.stage.targets);
            if (preview.room.flower) {
              expect(preview.matched).toBe(true);
              expect(preview.state.byLamp).toBe(i === 1);
            } else {
              const vase = preview.state.paths[preview.targets.findIndex((q) => q.kind === 'vessel')];
              expect(vase.lit).toBe(true);
              expect(vase.seen).toBe(i === 1);
            }
          }
        }
        expect(p instanceof Trial ? p.frame : p.room).toEqual(before);
        expect(p.picked).toBe(p.prediction.key);
        expect(p.held).toBe(0);
        expect(p.observed.some(Boolean)).toBe(false);
      }
  });
  it('waits for a visible change in the predicted direction before marking it', () => {
    for (const [l, index, j] of [
      [levels[0], 0, 0],
      [levels[1], 2, 0],
      [levels[2], 1, 1],
    ] as const) {
      const p = new Trial({ ...l, stages: [l.stages[index]] });
      p.predict(p.prediction.key);
      p.begin();
      const start = p.position(j);
      p.move(start + 0.05, j);
      expect(p.answeredAt).toBeUndefined();
      p.move(start - 0.001, j);
      expect(p.answeredAt).toBeUndefined();
      p.move(p.position(j, p.stage.goal), j);
      expect(p.demonstrated).toBe(true);
      expect(p.guesses).toEqual([true]);
      p.move(start + 0.02, j);
      expect(p.demonstrated).toBe(false);
    }
  });
  it('ignores a drag before the prediction, and only offers a hand after six idle seconds', () => {
    for (const l of [...levels, ...sightLevels]) {
      const ctl = 'sight' in l ? new SightControl(new Sight(l), silent) : new Control(new Trial(l), silent);
      const p = ctl.game;
      const q = ctl instanceof Control ? ctl.handle() : ctl.game.handle(ctl.game.stage.tools[0]);
      expect(ctl.down(q)).toBe(false);
      step(ctl, 420);
      expect(p.asking).toBe(true);
      expect(ctl.demo).toBe(false);
      p.predict(0);
      step(ctl, 359);
      expect(ctl.demo).toBe(false);
      step(ctl, 2);
      expect(ctl.demo).toBe(true);
      ctl.down(q);
      expect(ctl.demo).toBe(false);
    }
  });
  it('drags the lamp itself one for one, through the band, from an off-centre grab', () => {
    for (const stage of [...levels[0].stages, ...levels[1].stages]) {
      const p = new Trial({ ...levels[0], stages: [stage] });
      const c = new Control(p, silent);
      p.predict(0);
      const l = source(p.frame.lamp),
        at = { x: l.x - 12, y: l.y };
      expect(c.down(at)).toBe(true);
      for (const delta of [-13, 0, 13]) {
        const d = (p.destination() - p.position(0, stage.start)) * p.travel + delta;
        const rise = stage.axis === 'rise';
        const now = rise ? { x: at.x, y: at.y - d } : { x: at.x + d, y: at.y };
        c.move(now);
        const q = source(p.frame.lamp);
        expect(rise ? q.y - l.y : q.x - l.x).toBeCloseTo(rise ? -d : d);
        expect(p.matched).toBe(delta === 0);
      }
      c.up();
    }
  });
  it('locks a fixed prop at the point of refusal, including the eye', () => {
    const c = new Control(new Trial(levels[2]), silent);
    const lamp = source(c.game.frame.lamp);
    c.game.predict(0);
    expect(c.down(lamp)).toBe(false);
    expect(c.warning?.lock).toEqual(lamp);
    for (const level of sightLevels) {
      const room = new SightControl(new Sight(level), silent);
      room.game.predict(0);
      const eye = room.game.room.eye;
      expect(room.down(eye)).toBe(false);
      room.move({ x: eye.x + 100, y: eye.y });
      expect(room.warning?.lock).toEqual(eye);
      expect(room.game.room).toEqual(room.game.stage.start);
    }
  });
  it('can be replayed without a demonstration', () => {
    const c = new Control(new Trial(levels[1]), silent);
    step(c, 81);
    expect(c.demo).toBe(false);
    solve(c.game);
    step(c, 129);
    expect(c.game.index).toBe(1);
    expect(c.demo).toBe(false);
    expect(c.game.frame).toEqual(c.game.stage.start);
  });
  it('only accepts the first prediction and closes the question on the first actual move', () => {
    const p = new Trial(levels[0]);
    p.predict(-1);
    expect(p.asking).toBe(true);
    p.predict(1);
    p.predict(0);
    expect(p.picked).toBe(1);
    expect(p.guesses).toEqual([]);
    solve(p);
    expect(p.guesses).toEqual([true]);
    advance(p, 128);
    p.predict(1);
    solve(p);
    advance(p, 128);
    expect(p.begin()).toBe(false);
    p.predict(0);
    solve(p);
    advance(p, 108);
    expect(p.result?.stars).toEqual([true, false, false]);
    expect(p.predictions).toBe(1);
    expect(p.observed).toEqual([false, false]);
  });
  it('separates both grips and keeps both projections on screen at the limits', () => {
    const p = new Trial(levels[4]),
      c = new Control(p, silent);
    const [a, b] = project(p.frame);
    expect(match(expose([a]), expose([b]))).toBe(0);
    expect(distance(c.handle(), c.handle(1))).toBeGreaterThan(88);
    for (const i of [0, 1]) {
      expect(c.hit(c.handle(i))).toBe(i);
      for (const k of [0, 1]) {
        p.move(k, i);
        expect(p.shadows[i].shadow.every((v) => Math.abs(v.x) < 159 && v.y > 0 && v.y < 400)).toBe(true);
      }
    }
  });
  it('keeps the block and screen frame apart at their closest stops', () => {
    const p = new Trial(levels[2]);
    p.move(1);
    p.move(0, 1);
    expect(p.frame.screen - p.frame.pieces[0].d).toBeGreaterThanOrEqual(210);
  });
  it('keeps the grip under the finger through the match and marks actual travel limits', () => {
    for (const level of levels.slice(0, 5))
      for (const stage of level.stages) {
        const p = new Trial({ ...level, stages: [stage] }),
          c = new Control(p, silent);
        for (const i of stage.second ? [0, 1] : [0]) {
          p.predict(0);
          c.down(c.handle(i));
          for (const v of [0, 0.18, 0.33, 0.7, 0.82, 1]) {
            const q = c.handle(i, v);
            c.move(q);
            expect(distance(q, c.handle(i))).toBeLessThan(0.001);
          }
          c.up();
        }
      }
    const c = new SightControl(new Sight(sightLevels[1]), silent);
    const q = c.game.handle('shield');
    c.game.predict(0);
    c.down(q);
    c.move({ ...q, y: 240 });
    expect(c.warning?.edge).toBe(true);
    c.move({ ...q, y: 600 });
    expect(c.warning).toBeUndefined();
  });
  it('waits for the last finger, then leaves a beat before every advance and the final record', () => {
    const p = new Sight(sightLevels[0]),
      c = new SightControl(p, silent);
    for (const [i, [to]] of routes[0].entries()) {
      p.predict(1 - p.prediction.key);
      c.down(p.handle(p.stage.tools[0]));
      c.move(to);
      step(c, 151);
      const pose = structuredClone(p.room);
      c.move({ x: 104, y: 253 });
      step(c, 35);
      expect(p.room).not.toEqual(pose);
      expect(p.held).toBe(0);
      c.move(to);
      step(c, 75);
      c.up(true);
      advance(p, 120, true);
      step(c, 22);
      expect(p.index).toBe(i);
      expect(p.result).toBeUndefined();
      step(c, 9);
      if (!p.result) {
        expect(p.setup).toBeGreaterThan(0);
        expect(p.locked).toBe(true);
        advance(p, 36, true);
        expect(p.asking).toBe(true);
        expect(p.room).toEqual(p.stage.start);
      }
    }
    expect(p.result?.stars).toEqual([true, false, false]);
  });
});
describe.each([...levels, ...sightLevels])('independent stars at level $id', (level) => {
  it.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])('strict majority %s and comparison %s', (guess, extra) => {
    const p = 'sight' in level ? new Sight(level) : new Trial(level);
    const need = Math.floor(level.stages.length / 2) + 1;
    for (let i = 0; i < level.stages.length; i++) {
      expect(p.index).toBe(i);
      expect(p.asking).toBe(true);
      const q = p.prediction;
      expect(q.choices).toContain(q.choices[q.key]);
      p.predict(i < need - (guess ? 0 : 1) ? q.key : (q.key + 1) % q.choices.length);
      if (extra && (!i || p instanceof Sight)) compare(p);
      solve(p, extra);
      advance(p, 257);
    }
    expect(p.result?.stars).toEqual([true, guess, extra]);
  });
});
it('offers seven bilingual questions with four distinct choices, a nudge and a full explanation', () => {
  expect(questions).toHaveLength(7);
  expect(new Set(questions.flatMap((q) => q.objectives))).toEqual(new Set(['L01', 'L02', 'L03', 'L04', 'L05']));
  expect(new Set(questions.map((q) => q.id)).size).toBe(7);
  for (const [i, q] of questions.entries())
    for (const lang of ['zh', 'en'] as const) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => o[lang].trim())).size).toBe(4);
      for (const item of [q.ask, q.nudge, q.why, ...q.options]) expect(item?.[lang].trim()).toBeTruthy();
      expect(q.nudge?.[lang]).not.toContain(q.options[0][lang]);
      if ((i === 2 || i === 4) && lang === 'en') expect(q.why.en).toContain('lets no light through');
    }
});
