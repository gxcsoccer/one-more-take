import { describe, it, expect } from 'vitest';
import { type Direction, type Part, temperatures } from '../../sim/hat';
import { Trick } from './rules';
import { Show } from './show';
import { footClearance, supportHeight } from './pose';
import { Storyboard, outward, homeward, type Subject, type Mark } from './storyboard';
import { decode, restore, fresh } from './progress';
import { rounds, bank } from './questions';
import { Trial, readings } from './trial';

function tick(g: Trick, seconds: number, rate = 60) {
  for (let i = 0; i < Math.round(seconds * rate); i++) g.step(1 / rate, false);
}
function finger(g: Trick, i: Part | 'key', d: Direction, seconds: number) {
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
  expect(g.s.gas).toBeCloseTo(20);
  expect(g.s.ring).toBeCloseTo(59);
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
    expect(g.s.ball).toBeGreaterThan(64);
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
  it('gravity keeps the weight down even after reheating while the float follows the liquid', () => {
    const g = new Trick();
    g.restart(1);
    g.roll();
    finger(g, 4, -1, 1.8);
    finger(g, 1, 1, 0.96);
    tick(g, 5);
    expect(g.fall).toBe(1);
    expect(g.rang).toBeDefined();
    finger(g, 4, 1, 1);
    tick(g, 30);
    expect(g.running).toBe(true);
    expect(g.s.fits).toBe(false);
    expect(g.fall).toBe(1);
    expect(g.unlocked).toBeDefined();
    expect(g.rang).toBeUndefined();
  });
  it('can reset mid-pour with both metals heated and leaves the rehearsal pool full', () => {
    const g = new Trick();
    finger(g, 3, 1, 71);
    expect(g.s.jug).toBeGreaterThan(0);
    expect(g.s.fill).toBeGreaterThan(0);
    expect(g.s.fill).toBeLessThan(1);
    for (const i of [4, 0] as const) g.contact(i, 1);
    g.lift();
    g.next();
    tick(g, 3.61);
    expect(g.mode).toBe('want');
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
    expect(g.s.steam).toBe(0);
    expect(g.s.fill).toBe(1);
    expect(g.s.jug).toBe(-1);
  });
});
describe('Return trick', () => {
  it('does not drop the key on idle, grabs nothing if thawed first, and recovers the same key', () => {
    const g = begin();
    tick(g, 85);
    expect(g.journey.leg).toBe('grip');
    expect(g.s.ice).toBe(1);
    finger(g, 'key', 1, 4.71);
    expect(g.journey.leg).toBe('slip');
    tick(g, 4.3);
    expect(g.journey.ice).toBe(0);
    expect(g.journey.drop).toBe(0);
    expect(g.journey.leg).toBe('grip');
    finger(g, 0, -1, 1.72);
    tick(g, 5);
    expect(g.journey.leg).toBe('release');
    expect(g.journey.seated).toBe(false);
    g.contact('key', 1);
    expect(g.journey.leg).toBe('drop');
    tick(g, 3.48);
    expect(g.journey.leg).toBe('boil');
  });
  it('holds at 0 °C through the 4.5 second melt, including a pause without a cold source', () => {
    const g = begin();
    finger(g, 'key', 1, 2.25);
    g.journey.stop();
    expect(g.journey.ice).toBeCloseTo(0.5, 2);
    tick(g, 29);
    expect(g.journey.ice).toBeCloseTo(0.5, 2);
    for (let i = 0; i < 134; i++) {
      g.contact('key', 1, true);
      g.step(1 / 60, true);
      expect(g.journey.temperature).toBe(0);
      expect(g.journey.ice).toBeGreaterThan(0);
    }
    tick(g, 0.1);
    expect(g.journey.ice).toBe(0);
    expect(g.journey.leg).toBe('slip');
    finger(g, 0, -1, 2.7);
    expect(g.journey.leg).toBe('slip');
    tick(g, 2);
    expect(g.journey.leg).toBe('release');
    g.contact('key', 1);
    expect(g.journey.leg).toBe('drop');
    expect(g.journey.ice).toBe(0);
    expect(g.s.ring).toBeLessThan(14);
  });
  it('keeps evaporating at the same rate when the horn opens', () => {
    const a = begin(),
      b = begin();
    finger(a, 0, -1, 1.79);
    finger(a, 'key', 1, 9.45);
    for (const g of [a, b]) finger(g, 3, 1, 12.86);
    expect(a.journey.leg).toBe('sail');
    expect(b.journey.leg).toBe('grip');
    expect(a.s.steam).toBeCloseTo(b.s.steam, 4);
    expect(130 * (1 - a.s.steam)).toBeCloseTo(124.3, 0);
    for (const g of [a, b]) {
      tick(g, 0.94);
      expect(g.s.water).toBeLessThan(99);
    }
  });
  function launch(g: Trick) {
    finger(g, 0, -1, 1.79);
    expect(g.journey.leg).toBe('melt');
    finger(g, 'key', 1, 1.57);
    expect(g.journey.ice).toBeCloseTo(0.65, 1);
    expect(g.s.water).toBe(0);
    finger(g, 'key', 1, 9.45);
    expect(g.journey.leg).toBe('boil');
    expect(g.s.ice).toBe(1);
    expect(g.s.water).toBe(0);
    finger(g, 3, 1, 5.31);
    expect(g.s.steam).toBe(0);
    finger(g, 3, 1, 7.14);
    expect(g.s.water).toBe(100);
    expect(g.s.steam * 130).toBeGreaterThanOrEqual(4);
    expect(g.journey.leg).toBe('sail');
  }
  it('leans into the jet and glides down to the low platform without a last-frame drop', () => {
    const g = begin();
    launch(g);
    const show = new Show();
    let prev: number | undefined,
      jump = 0,
      dip = 0,
      gap = 0;
    for (let i = 0; i < 180; i++) {
      const p = show.draw(g, 1 / 60, () => false);
      expect(p.hoist).toBeGreaterThan(1);
      const h = supportHeight(p) + p.jump + footClearance(p.pitch);
      if (prev !== undefined) gap = Math.max(gap, Math.abs(h - prev));
      jump = Math.max(jump, p.jump);
      dip = Math.min(dip, p.pitch);
      prev = h;
      g.step(1 / 60, false);
    }
    expect(jump).toBeGreaterThan(3);
    expect(dip).toBeLessThan(-0.4);
    expect(gap).toBeLessThan(0.75);
    expect(g.journey.leg).toBe('lower');
    expect(prev).toBeCloseTo(g.s.lift + footClearance(0));
  });
  function sail(g: Trick) {
    launch(g);
    g.machine.stop(3);
    const level = g.s.steam;
    tick(g, 3.2);
    expect(g.s.steam).toBeCloseTo(level);
    expect(g.s.water).toBeLessThan(100);
    finger(g, 2, 1, 1.12);
    expect(g.journey.leg).toBe('lower');
    const before = g.s.lift;
    finger(g, 2, -1, 3.12);
    expect(g.s.lift).toBeLessThan(before - 6);
    expect(g.journey.leg).toBe('home');
  }
  it('leaves the basin frozen under a finger that melted the separate jacket and waits at both bows', () => {
    const g = begin();
    sail(g);
    tick(g, 70);
    expect(g.mode).toBe('return');
    const show = new Show();
    const p = show.draw(g, 0, () => false);
    expect(p.bow).toBe(1);
    expect(p.hoist).toBe(0);
    expect(p.arrow).toBe(true);
    expect(p.hidden).toBe(0);
    g.next();
    tick(g, 3.34);
    expect(g.mode).toBe('ready');
    expect(g.remaining).toBe(60);
    tick(g, 1.24);
    expect(g.running).toBe(true);
    tick(g, 1.1);
    expect(show.draw(g, 0, () => false).point).toBe(0);
    sail(g);
    const bulbs = g.lamps;
    expect(bulbs).toBeGreaterThan(0);
    tick(g, 83);
    expect(g.lamps).toBe(bulbs);
    expect(g.mode).toBe('return');
    g.next();
    expect(g.mode).toBe('plan');
    expect(g.homeScore).toBe(bulbs);
  });
  it('plays the opposite changes and resets the return set on timeout', () => {
    const g = begin();
    g.homeSet(true);
    tick(g, 4);
    g.roll();
    finger(g, 0, 1, 1);
    finger(g, 1, -1, 1);
    finger(g, 2, 1, 1);
    finger(g, 3, 1, 2);
    expect(g.s.ring).toBeGreaterThan(59);
    expect(g.s.liquid).toBeLessThan(20);
    expect(g.s.gas).toBeGreaterThan(21);
    expect(g.s.water).toBe(0);
    expect(g.s.ice).toBeGreaterThan(0);
    expect(g.s.ice).toBeLessThan(1);
    expect(g.journey.ice).toBe(1);
    tick(g, 55.5);
    expect(g.mode).toBe('miss');
    expect(g.stoppedAt).toBe('lock');
    expect(new Show().draw(g, 0, () => false).point).toBeGreaterThan(0.6);
    tick(g, 11.3);
    expect(g.mode).toBe('ready');
    expect(g.s.ice).toBe(1);
    expect(g.journey.leg).toBe('grip');
    expect(g.remaining).toBe(60);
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
  { part: 5, dir: -1 },
  { part: 6, dir: 1 },
  { part: 7, dir: 1 },
  { part: 8, dir: -1 },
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
    expect(board.marks).toEqual([
      { part: 3, dir: 1 },
      { part: 4, dir: 1 },
    ]);
    board.mark(0, 1);
    board.mark(0, 1);
    expect(board.marks).toEqual([
      { part: 3, dir: 1 },
      { part: 0, dir: 1 },
    ]);
    board.remove(1);
    expect(board.marks).toEqual([{ part: 3, dir: 1 }]);
    const g = new Trick();
    g.restart(3);
    g.board.marks = board.marks;
    g.record();
    expect(g.mode).toBe('plan');
  });
  it('runs 768 outbound scripts, stops at the first failure and accepts both physical releases', () => {
    let scripts = 0,
      wins = 0;
    for (const release of [0, 4] as const)
      for (const order of permutations(outward.map((part) => (part === 4 ? release : part)))) {
        for (let bits = 0; bits < 16; bits++) {
          const g = new Trick();
          g.restart(3);
          const marks = order.map((part, i): Mark => ({ part, dir: bits & (1 << i) ? 1 : -1 }));
          g.board.marks = [...marks, ...tape.slice(4)];
          g.record();
          // A stray finger must not fix a predicted action.
          g.contact(0, 1);
          const seen: number[] = [];
          for (let j = 0; j < 1380; j++) {
            g.step(0.05, false);
            const current = g.playback?.mark;
            if (g.arrow) g.next();
            if (current && current.part <= 4 && seen.at(-1) !== current.part) seen.push(current.part);
            if (g.mode === 'plan' || g.mode === 'press') break;
          }
          const fail = marks.findIndex((m, i) =>
            m.part === 0
              ? m.dir !== 1
              : (m.part === 2 && i !== 3) || !tape.some((k) => m.part === k.part && m.dir === k.dir)
          );
          const ok = fail === -1;
          expect(seen).toEqual(ok ? order : order.slice(0, fail + 1));
          expect(g.board.failed).toBe(ok ? undefined : order[fail]);
          expect(g.mode).toBe(ok ? 'press' : 'plan');
          expect(g.board.marks).toEqual([...marks, ...tape.slice(4)]);
          scripts++;
          if (g.mode === 'press') wins++;
        }
      }
    expect([scripts, wins]).toEqual([768, 12]);
  });
  it('runs all 384 return scripts with a valid crossing, including heating the basin before the valve opens', () => {
    let scripts = 0,
      wins = 0;
    for (const order of permutations([...homeward])) {
      for (let bits = 0; bits < 16; bits++) {
        const g = new Trick();
        g.restart(3);
        const marks = order.map((part, i): Mark => ({ part, dir: bits & (1 << i) ? 1 : -1 }));
        const original = [...tape.slice(0, 4), ...marks];
        g.board.marks = original.slice();
        g.record();
        for (let frame = 0; frame < 1600 && g.mode !== 'plan' && !g.arrow; frame++) {
          g.step([0.075, 0.039, 0.017, 0.067, 0.024][frame % 5], false);
        }
        // The clamp must close before melting the jacket. The steam
        // can wait behind the valve. Cool the lift once he has landed.
        const works =
          order.indexOf(5) < order.indexOf(6) &&
          order.at(-1) === 8 &&
          marks.every((m) => tape.some((k) => m.part === k.part && m.dir === k.dir));
        if (g.arrow) g.next();
        expect(g.mode).toBe(works ? 'press' : 'plan');
        expect(g.board.marks).toEqual(original);
        scripts++;
        if (g.mode === 'press') wins++;
      }
    }
    expect([scripts, wins]).toEqual([384, 3]);
  });
  it('keeps the prediction when the ice is melted before the jaws close, then fixes one move', () => {
    const g = new Trick();
    g.restart(3);
    g.board.marks = tape.slice();
    g.board.move(5, 4);
    const plan = g.board.marks.slice();
    g.record();
    let slipped = false;
    for (let i = 0; i < 1200 && g.mode !== 'plan'; i++) {
      g.step(1 / 16, false);
      slipped ||= g.journey.leg === 'slip';
    }
    expect(slipped).toBe(true);
    expect(g.board.failed).toBe(6);
    expect(g.mode).toBe('plan');
    expect(g.board.marks).toEqual(plan);
    g.board.move(5, 4);
    g.record();
    tick(g, 62, 16);
    expect(g.journey.leg).toBe('home');
    expect(g.arrow).toBe(true);
    g.next();
    expect(g.mode).toBe('press');
    expect(g.takes).toBe(2);
  });
  it('replays at different display rates with the same result', () => {
    for (const hz of [14, 30, 60, 120]) {
      const g = new Trick();
      g.restart(3);
      g.board.marks = tape.slice();
      g.record();
      tick(g, 60, hz);
      expect(g.arrow).toBe(true);
      expect(g.journey.leg).toBe('home');
      g.next();
      expect(g.mode).toBe('press');
    }
  });
});
describe('Only resumable reels enter the lot', () => {
  it('restores an editable board after a cut and keeps out-of-bounds saves off the lot', () => {
    const s = { ...fresh(56), reel: 'plan' as const, score: 9, homeScore: 8, takes: 1, plan: tape.slice() };
    expect(decode(s)).toEqual(s);
    const g = new Trick();
    restore(s, g);
    expect(g.mode).toBe('plan');
    g.board.mark(3, -1);
    expect(s.plan.length).toBe(8);
    for (const invalid of [
      { reel: 'bogus' },
      { score: 13 },
      { reel: 'return', plan: [], takes: 0, homeScore: 1 },
      { homeScore: undefined },
      { homeScore: 13 },
      { reel: 'press', plan: tape.slice(0, 4) },
      { takes: -1 },
      { plan: [{ part: 3, dir: 0 }] },
      { plan: [...tape, tape[0]] },
      { reel: 'press', plan: [] },
      { stats: { ...s.stats, right: 4, asked: 4 } },
      { plan: [tape[0], tape[0]] },
      {
        plan: [
          { part: 4, dir: -1 },
          { part: 0, dir: 1 },
        ],
      },
    ])
      expect(decode({ ...s, ...invalid })).toBeNull();
  });
  it('keeps a completed take resumable with under five seconds saved', () => {
    const late = { ...fresh(17), reel: 'plan' as const, score: 0, homeScore: 0 };
    expect(decode(late)).toEqual(late);
    const g = new Trick();
    restore(late, g);
    expect(g.mode).toBe('plan');
    expect(decode({ ...fresh(18), score: 1 })).toBeNull();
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
      ['60 s', '100°C', '100 mL'],
    ]);
  });
});
