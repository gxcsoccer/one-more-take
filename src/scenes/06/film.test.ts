import { describe, it, expect } from 'vitest';
import { type Direction, type Part, temperatures } from '../../sim/hat';
import { Trick } from './rules';
import { Show } from './show';
import { Storyboard, subjects, type Subject, type Mark } from './storyboard';
import { decode, restore, fresh } from './progress';
import { rounds, bank } from './questions';
import { Trial, readings } from './trial';

function tick(g: Trick, seconds: number, rate = 60) {
  for (let i = 0; i < Math.round(seconds * rate); i++) g.step(1 / rate, false);
}
function finger(g: Trick, i: Part, d: Direction, seconds: number) {
  g.contact(i, d);
  for (let k = 0; k < Math.round(seconds * 60); k++) {
    g.contact(i, d, true);
    g.step(1 / 60, true);
  }
}
function begin() {
  const g = new Trick();
  g.restart(2);
  tick(g, 3.24);
  expect(g.mode).toBe('return');
  expect(g.s.ice).toBe(1);
  expect(g.s.gas).toBeCloseTo(50);
  expect(g.s.ring).toBeGreaterThan(93);
  return g;
}
describe('A take without the rehearsal prompts', () => {
  it('shows the opposite direction and never points, even after an impact', () => {
    const events: string[] = [];
    const g = new Trick((event) => events.push(event)),
      a = new Show();
    g.restart(1);
    g.roll();
    finger(g, 4, 1, 0.81);
    expect(events).toContain('squeak');
    expect(g.s.ball).toBeGreaterThan(76);
    expect(g.s.fits).toBe(false);
    g.contact(2, 1);
    for (let i = 0; i < 6 * 40; i++) {
      g.step(0.025, false);
      const p = a.draw(g, 0.025, () => false);
      expect(p.point).toBe(0);
      expect(p.boardVisible).toBe(false);
      expect(p.timer).toBeGreaterThan(0);
    }
    expect(g.obstacle).toBe('lake');
    expect(g.showingNeed).toBe(false);
  });
  it('the return springs withdraw both latches when the cause goes away during the take', () => {
    const g = new Trick();
    g.restart(1);
    g.roll();
    finger(g, 4, -1, 0.95);
    finger(g, 1, 1, 0.96);
    tick(g, 5);
    expect(g.fall).toBe(1);
    expect(g.rang).toBeDefined();
    tick(g, 30);
    expect(g.running).toBe(true);
    expect(g.s.fits).toBe(false);
    expect(g.fall).toBe(0);
    expect(g.unlocked).toBeUndefined();
    expect(g.rang).toBeUndefined();
  });
  it('can reset even a fully boiled toy tray and both heated metals on the fan', () => {
    const g = new Trick();
    finger(g, 3, 1, 12);
    expect(g.s.steam).toBeCloseTo(0.56);
    for (const i of [4, 0] as const) g.contact(i, 1);
    g.lift();
    tick(g, 3.61);
    expect(g.mode).toBe('want');
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
    expect(g.s.steam).toBe(0);
  });
});
describe('Return trick', () => {
  it('does not drop the key on idle, grabs nothing if thawed first, and recovers the same key', () => {
    const g = begin();
    tick(g, 85);
    expect(g.journey.leg).toBe('grip');
    expect(g.s.ice).toBe(1);
    finger(g, 3, 1, 1.78);
    expect(g.journey.leg).toBe('slip');
    tick(g, 3);
    expect(g.s.ice).toBe(1);
    expect(g.journey.drop).toBe(0);
    expect(g.journey.leg).toBe('grip');
    finger(g, 0, -1, 1.72);
    expect(g.journey.leg).toBe('melt');
    finger(g, 0, 1, 1);
    expect(g.journey.leg).toBe('grip');
  });
  it('heats through the melting and boiling plateaus and contracts air after the flight', () => {
    const g = begin();
    finger(g, 0, -1, 1.7);
    tick(g, 63);
    expect(g.journey.leg).toBe('melt');
    finger(g, 3, 1, 0.81);
    expect(g.s.water).toBe(0);
    expect(g.s.thickness).toBeCloseTo(0.46, 1);
    finger(g, 3, 1, 1.11);
    expect(g.journey.leg).toBe('drop');
    finger(g, 3, 1, 3.66);
    expect(g.journey.leg).toBe('boil');
    expect(g.s.steam).toBe(0);
    finger(g, 3, 1, 4.01);
    expect(g.s.water).toBe(100);
    expect(g.s.steam).toBeGreaterThan(0.24);
    expect(g.journey.leg).toBe('sail');
    tick(g, 3.2);
    finger(g, 2, 1, 1.12);
    expect(g.journey.leg).toBe('lower');
    const before = g.s.lift;
    finger(g, 2, -1, 2.56);
    expect(g.s.lift).toBeLessThan(before - 6);
    expect(g.journey.leg).toBe('home');
    for (let i = 0; i < 250; i++) g.step(1 / 60, true);
    expect(g.mode).toBe('return');
    tick(g, 0.2);
    expect(g.mode).toBe('plan');
  });
});
function permutations(xs: Subject[]): Subject[][] {
  return xs.length ? xs.flatMap((x) => permutations(xs.filter((v) => v !== x)).map((rest) => [x, ...rest])) : [[]];
}
const tape: Mark[] = [
  { part: 4, dir: -1 },
  { part: 1, dir: 1 },
  { part: 3, dir: -1 },
  { part: 2, dir: 1 },
];
describe('The pencilled take', () => {
  it('edits polarity in place, reorders the ticket strip and requires every ticket', () => {
    const board = new Storyboard();
    board.mark(4, -1);
    board.mark(3, 1);
    board.mark(4, 1);
    expect(board.marks).toEqual([
      { part: 4, dir: 1 },
      { part: 3, dir: 1 },
    ]);
    board.move(0, 1);
    board.mark(4, 1);
    expect(board.marks).toEqual([{ part: 3, dir: 1 }]);
    const g = new Trick();
    g.restart(3);
    g.board.marks = board.marks;
    g.record();
    expect(g.mode).toBe('plan');
  });
  it('runs all 384 distinct scripts, including cues after an early launch. Exactly six physically work', () => {
    let scripts = 0,
      wins = 0;
    for (const order of permutations([...subjects])) {
      for (let bits = 0; bits < 16; bits++) {
        const g = new Trick();
        g.restart(3);
        const marks = order.map((part, i): Mark => ({ part, dir: bits & (1 << i) ? 1 : -1 }));
        g.board.marks = marks;
        g.record();
        // A stray finger must not fix a predicted action.
        g.contact(0, 1);
        const seen: number[] = [];
        for (let j = 0; j < 480; j++) {
          g.step(0.05, false);
          const current = g.playback?.mark;
          if (current && seen.at(-1) !== current.part) seen.push(current.part);
          if (g.mode === 'plan' || g.mode === 'press') break;
        }
        const ok = order.at(-1) === 2 && marks.every((m) => tape.some((k) => m.part === k.part && m.dir === k.dir));
        expect(seen).toEqual(order);
        expect(g.mode).toBe(ok ? 'press' : 'plan');
        expect(g.board.marks).toEqual(marks);
        scripts++;
        if (g.mode === 'press') wins++;
      }
    }
    expect([scripts, wins]).toEqual([384, 6]);
  });
  it('replays at different display rates with the same result', () => {
    for (const hz of [14, 30, 60, 120]) {
      const g = new Trick();
      g.restart(3);
      g.board.marks = tape.slice();
      g.record();
      tick(g, 23, hz);
      expect(g.mode).toBe('press');
    }
  });
});
describe('Only resumable reels enter the lot', () => {
  it('restores an editable board after a cut and keeps out-of-bounds saves off the lot', () => {
    const s = { ...fresh(56), reel: 'plan' as const, score: 9, takes: 1, plan: tape.slice() };
    expect(decode(s)).toEqual(s);
    const g = new Trick();
    restore(s, g);
    expect(g.mode).toBe('plan');
    g.board.mark(3, -1);
    expect(s.plan.length).toBe(4);
    for (const invalid of [
      { reel: 'bogus' },
      { score: 13 },
      { takes: -1 },
      { plan: [{ part: 3, dir: 0 }] },
      { plan: [...tape, tape[0]] },
      { reel: 'press', plan: [] },
      { stats: { ...s.stats, right: 4, asked: 4 } },
      { plan: [tape[0], tape[0]] },
    ])
      expect(decode({ ...s, ...invalid })).toBeNull();
  });
  it('rejects non-finite and inherited progress', () => {
    for (const raw of [
      null,
      undefined,
      {},
      { ...fresh(17), reel: 'constructor' },
      { ...fresh(14), stats: { time: Infinity } },
    ])
      expect(decode(raw)).toBeNull();
  });
});
describe('Reporter experiments use both readings, including after a retry', () => {
  it('runs each actual choice from the same start and recreates it in one frame on reload', () => {
    const t = new Trial(),
      resumed = new Trial();
    for (const [i, key] of rounds.entries()) {
      expect(bank[i].options).toHaveLength(4);
      for (const choice of [0, 1, 2, 3]) {
        t.begin(key, choice);
        while (!t.finished) t.step(1 / 19);
        resumed.begin(key, choice);
        resumed.step(10);
        expect(t.s).toEqual(resumed.s);
        expect(t.drop).toBe(resumed.drop);
        if (i === 0) expect(t.drop).toBe(choice === 0 ? 1 : 0);
        if (i === 1) {
          expect(t.s.water).toBeCloseTo(0);
          expect(t.s.ice).toBe(0);
        }
        if (i === 2) expect(t.volume).toBe(100);
      }
    }
    expect(readings()).toEqual([
      ['0 s', '100°C', '130 mL'],
      ['2 s', '100°C', '100 mL'],
    ]);
  });
});
