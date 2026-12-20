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
import { shortfall } from './badges';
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
  [[{ x: 488, y: 580 }], [{ x: 620, y: 132 }]],
  [
    [{ x: 746, y: 605 }],
    [{ x: 480, y: 540 }],
    [
      { x: 470, y: 576 },
      { x: 746, y: 570 },
    ],
  ],
];
function solve(p: Trial | Sight) {
  if (p instanceof Sight) {
    const route = routes[p.level.id - 7][p.index];
    p.stage.tools.forEach((tool, i) => {
      p.begin();
      p.move(tool, route[i]);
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
    if (p.level.id === 7) {
      p.move('gate', { x: 565, y: 132 });
      p.tick();
    } else {
      p.move('shield', { x: 746, y: 697 });
      advance(p, 28);
      p.move('shield', { x: 746, y: 520 });
      advance(p, 125);
    }
  } else if (p.material) {
    for (let i = 0; i < 3; i++) {
      p.cycle(0);
      advance(p, 12);
    }
  } else {
    if (p.level.id === 4) p.select(0);
    for (const t of [0, 1]) {
      p.move(t);
      if (p.stage.second) p.move(1 - t, 1);
      advance(p, 12);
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
        expect(c.warning?.edge).toBe(false);
        step(c, 90);
        expect(c.warning).toBeDefined();
        step(c, 137);
        expect(c.warning).toBeUndefined();
        expect(pose()).toEqual(stage.start);
        expect(p.index).toBe(index);
        expect(p.result).toBeUndefined();
        solve(p);
        advance(p, 220);
      }
    }
  });
  it('can be replayed without a demonstration', () => {
    const c = new Control(new Trial(levels[1]), silent, false);
    step(c, 81);
    expect(c.demo).toBe(false);
    solve(c.game);
    step(c, 96);
    expect(c.game.index).toBe(1);
    expect(c.demo).toBe(false);
    expect(c.game.frame).toEqual(c.game.stage.start);
  });
  it('only accepts the first prediction and closes the question on the first actual move', () => {
    const p = new Trial(levels[0]);
    p.predict(-1);
    expect(p.asking).toBe(true);
    p.predict(0);
    p.predict(1);
    expect(p.guesses).toEqual([false]);
    solve(p);
    advance(p, 108);
    p.predict(0);
    solve(p);
    advance(p, 108);
    p.begin();
    p.predict(1);
    solve(p);
    advance(p, 108);
    expect(p.result?.stars).toEqual([true, false, false]);
    expect(shortfall(p, 1)).toBe('1 / 2');
    expect(shortfall(p, 2)).toBe('0 / 2');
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
  it('keeps the grip under the finger through the match and marks actual travel limits', () => {
    for (const level of levels.slice(0, 5))
      for (const stage of level.stages) {
        const p = new Trial({ ...level, stages: [stage] }),
          c = new Control(p, silent);
        for (const i of stage.second ? [0, 1] : [0]) {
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
    c.down(q);
    c.move({ ...q, y: 270 });
    expect(c.warning?.edge).toBe(true);
    c.move({ ...q, y: 600 });
    expect(c.warning).toBeUndefined();
  });
  it('waits for the last finger, then leaves a beat before every advance and the final record', () => {
    const p = new Sight(sightLevels[0]),
      c = new SightControl(p, silent);
    for (const [i, [to]] of routes[0].entries()) {
      c.down(p.handle(p.stage.tools[0]));
      c.move(to);
      step(c, 151);
      const pose = structuredClone(p.room);
      c.move({ x: 104, y: 253 });
      step(c, 35);
      expect(p.room).toEqual(pose);
      c.up(true);
      advance(p, 120, true);
      step(c, 22);
      expect(p.index).toBe(i);
      expect(p.result).toBeUndefined();
      step(c, 9);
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
      if (i < need - (guess ? 0 : 1)) p.predict(q.key);
      if (extra && i === (level.id === 7 ? 1 : 0)) compare(p);
      solve(p);
      advance(p, 220);
    }
    expect(p.result?.stars).toEqual([true, guess, extra]);
  });
});
it('offers five bilingual questions with four distinct choices, a nudge and a full explanation', () => {
  expect(questions).toHaveLength(5);
  expect(new Set(questions.map((q) => q.id)).size).toBe(5);
  for (const [i, q] of questions.entries())
    for (const lang of ['zh', 'en'] as const) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => o[lang].trim())).size).toBe(4);
      for (const item of [q.ask, q.nudge, q.why, ...q.options]) expect(item?.[lang].trim()).toBeTruthy();
      expect(q.nudge?.[lang]).not.toContain(q.options[0][lang]);
      if (i === 2)
        for (const t of [q.options[0], q.why])
          expect(t[lang].toLowerCase()).toContain(lang === 'en' ? 'opaque' : '不透明');
    }
});
