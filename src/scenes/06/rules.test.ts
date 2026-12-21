import { describe, expect, it } from 'vitest';
import { Trick, takeDuration } from './rules';
import { type Direction, type Part, temperatures, travel } from '../../sim/hat';
import { Show } from './show';
import { Hands, aim } from './hands';
import type { Soundtrack } from './sounds';

const q = {
  heat: { x: 289, y: 714 },
  cold: { x: 854, y: 714 },
  clap: { x: 570, y: 779 },
  parts: [
    { x: 120, y: 294 },
    { x: 259, y: 421 },
    { x: 500, y: 607 },
    { x: 817, y: 406 },
    { x: 120, y: 233 },
  ],
  pin: { x: 142, y: 383 },
  fork: { x: 191, y: 421 },
  duck: { x: 632, y: 322 },
  head: { x: 550, y: 294 },
  belly: { x: 488, y: 403 },
  hat: { x: 510, y: 485 },
  sign: { x: 822, y: 510 },
  clock: { x: 954, y: 198 },
  star: { x: 1019, y: 551 },
  globe: { x: 120, y: 182 },
  brim: { x: 510, y: 406 },
  vial: { x: 259, y: 440 },
  vent: { x: 259, y: 262 },
  duct: { x: 500, y: 626 },
  carpet: { x: 1000, y: 406 },
};
function input(g: Trick) {
  return new Hands(g, new Show(), { play() {}, pluck() {} } as unknown as Soundtrack);
}
function pass(g: Trick, seconds: number, h?: Hands) {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    h?.tick();
    g.step(1 / 60, !!h?.held);
  }
}
function finger(g: Trick, i: Part, dir: Direction, seconds: number) {
  g.contact(i, dir);
  for (let n = 0; n < Math.round(seconds * 60); n++) {
    g.contact(i, dir, true);
    g.step(1 / 60, true);
  }
}
function rehearse() {
  const g = new Trick();
  for (const i of [0, 1, 2] as const) {
    finger(g, i, 1, 0.79);
    finger(g, i, -1, 0.82);
  }
  pass(g, 9.1);
  expect(g.mode).toBe('live');
  return g;
}
function perform(g: Trick, ball: boolean) {
  finger(g, ball ? 4 : 0, ball ? -1 : 1, 1.7);
  expect(g.fall).toBe(1);
  finger(g, 1, -1, 1.2);
  expect(g.coupled).toBeDefined();
  finger(g, 2, 1, 1.52);
  expect(g.lifted).toBeDefined();
  finger(g, 3, -1, 1.28);
  expect(g.mode).toBe('cross');
  pass(g, 3.25);
  expect(g.landed).toBe(true);
  finger(g, 3, 1, 0.79);
}

describe('The magician’s rehearsal', () => {
  it('shows a single working gesture before touch, never counts the demo and never starts on its own', () => {
    const g = new Trick();
    pass(g, 2.92);
    expect(g.s.gas).toBeGreaterThan(35);
    expect(g.discoveries.every((n) => n === 0)).toBe(true);
    pass(g, 36);
    expect(g.mode).toBe('toy');
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
    const h = input(g);
    h.down(2, q.heat, q);
    h.move(2, q.parts[1], q);
    pass(g, 0.37, h);
    h.up(2);
    pass(g, 27);
    expect(g.discoveries).toEqual([0, 1, 0, 0, 0]);
    expect(g.mode).toBe('toy');
    expect(g.lamps).toBe(0);
  });
  it('requires both powers on three separate parts AND ten real play seconds before the slate', () => {
    const g = new Trick();
    for (const i of [0, 1, 2, 3, 4] as const) g.contact(i, 1);
    g.contact(0, -1);
    g.contact(1, -1);
    pass(g, 24);
    expect(g.mode).toBe('toy');
    g.contact(4, -1);
    pass(g, 1.6);
    expect(g.mode).toBe('wind');
    pass(g, 3.4);
    expect(g.mode).toBe('live');
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
    const quick = new Trick();
    for (const j of [0, 2, 3] as const) {
      finger(quick, j, 1, 0.3);
      finger(quick, j, -1, 0.3);
    }
    pass(quick, 8);
    expect(quick.mode).toBe('toy');
    const h = input(quick);
    h.down(4, q.cold, q);
    pass(quick, 2, h);
    expect(quick.mode).toBe('toy');
    h.up(4);
    pass(quick, 4.75);
    expect(quick.mode).toBe('live');
  });
  it('puts both powers in the fingers and tracks both without charging things crossed on the way', () => {
    const g = new Trick(),
      h = input(g);
    h.down(1, q.heat, q);
    h.down(2, q.cold, q);
    for (let y = 588; y >= 311; y -= 13) {
      h.move(1, { x: q.parts[1].x, y }, q);
      pass(g, 0.05, h);
    }
    h.move(1, q.parts[0], q);
    h.move(2, q.parts[4], q);
    pass(g, 0.32, h);
    expect(g.s.ring).toBeGreaterThan(20);
    expect(g.s.ball).toBeLessThan(20);
    expect(g.s.liquid).toBe(20);
    expect(g.discoveries).toEqual([1, 0, 0, 0, 2]);
    h.up(1);
    h.up(2);
    expect(h.held).toBe(false);
    expect(h.feedback).toHaveLength(0);
  });
  it('distinguishes the sphere and collar, and a duck or its box or slate never fires a latch', () => {
    for (const [i, p] of q.parts.entries()) expect(aim(p, q)).toBe(i);
    const g = rehearse(),
      h = input(g);
    for (const a of [q.belly, q.duck, q.head, q.clap, q.star, q.carpet]) {
      h.down(1, q.heat, q);
      h.move(1, a, q);
      pass(g, 0.54, h);
      h.up(1);
    }
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
    expect(g.cue).toBe(0);
  });
  it('latches while both contacts are still down, and does not eject a cooled ball on release', () => {
    const g = rehearse(),
      h = input(g);
    h.down(1, q.cold, q);
    h.move(1, q.parts[4], q);
    h.down(2, q.heat, q);
    pass(g, 2.3, h);
    expect(g.fall).toBe(1);
    expect(h.active.size).toBe(2);
    h.up(1);
    h.up(2);
    pass(g, 40);
    expect(g.fall).toBe(1);
    expect(g.s.ball).toBe(20);
    const pose = h.show.draw(g, 0.016, () => false);
    expect(pose.fall).toBeCloseTo(travel, 6);
  });
  it('allows the fork to reach its mechanical stop before the ball, without requiring a timing window', () => {
    const g = rehearse();
    finger(g, 1, -1, 1.2);
    pass(g, 21);
    expect(g.forkSet).toBe(true);
    expect(g.s.liquid).toBe(20);
    expect(g.coupled).toBeUndefined();
    finger(g, 0, 1, 5);
    expect(g.s.ring).toBeGreaterThan(50);
    expect(g.coupled).toBeDefined();
    expect(g.mode).toBe('live');
    expect(g.misses).toBe(0);
  });
  it('reacts to a pinched ball, overflowing column and vent without losing a seated pin', () => {
    const g = rehearse();
    finger(g, 0, -1, 0.8);
    expect(g.jam).toBeGreaterThan(0);
    expect(g.dropped).toBeUndefined();
    finger(g, 0, 1, 2.1);
    expect(g.fall).toBe(1);
    finger(g, 1, 1, 0.93);
    expect(g.spray).toBeGreaterThan(0);
    pass(g, 3);
    expect(g.fall).toBe(1);
    expect(g.coupled).toBeUndefined();
    finger(g, 2, 1, 2.75);
    expect(g.pop).toBeLessThan(0);
    finger(g, 2, 1, 0.83);
    expect(g.pop).toBeGreaterThan(0);
    pass(g, 4);
    expect(g.fall).toBe(1);
    expect(g.mode).toBe('live');
    expect(g.misses).toBe(0);
  });
  it('requires the child to run a complete second chain with no timed releases or auto-refreeze', () => {
    const g = rehearse();
    perform(g, true);
    expect(g.mode).toBe('retake');
    let last = 0;
    for (let i = 0; i < 60 * 5; i++) {
      g.step(1 / 60, false);
      expect(g.s.ice).toBe(0);
      expect(g.s.water).toBeGreaterThanOrEqual(last);
      last = g.s.water;
    }
    expect(g.mode).toBe('take');
    expect(g.lamps).toBe(12);
    pass(g, 72);
    expect(g.remaining).toBe(takeDuration);
    perform(g, false);
    expect(g.mode).toBe('bow');
    expect(g.remaining).toBeLessThan(takeDuration);
    pass(g, 4);
    expect(g.mode).toBe('wrap');
    expect(g.s.ice).toBe(0);
    g.reshoot();
    pass(g, 3.4);
    expect(g.mode).toBe('take');
    expect(g.running).toBe(false);
    expect(g.remaining).toBe(takeDuration);
  });
  it('clears the box for the whiskers even if the clock runs out after the duck has landed', () => {
    const g = rehearse();
    perform(g, false);
    pass(g, 4);
    finger(g, 4, -1, 1.1);
    finger(g, 1, -1, 1.1);
    finger(g, 2, 1, 1.3);
    finger(g, 3, -1, 1.3);
    pass(g, 3.27);
    expect(g.landed).toBe(true);
    pass(g, g.remaining + 1.35);
    const pose = new Show().draw(g, 1 / 60, () => false);
    expect(g.mode).toBe('miss');
    expect(pose.stride).toBe(0);
    expect(pose.flight).toBe(1);
    expect(pose.curtain).toBe(1);
    pass(g, 6);
    expect(g.landed).toBe(false);
    expect(g.mode).toBe('take');
  });
  it('shows two hands at the same target without letting one silently change the other', () => {
    const g = new Trick(),
      h = input(g);
    h.down(2, q.heat, q);
    h.down(3, q.cold, q);
    h.move(2, q.parts[2], q);
    h.move(3, q.parts[2], q);
    pass(g, 0.37, h);
    expect(h.has(1) && h.has(-1)).toBe(true);
    expect(h.feedback[0].why).toBe('taken');
    expect(g.s.gas).toBeGreaterThan(20);
    h.move(3, q.parts[0], q);
    pass(g, 0.29, h);
    expect(h.feedback).toHaveLength(0);
    expect(g.s.ring).toBeLessThan(20);
    h.clear();
    const before = g.s.gas;
    pass(g, 0.91, h);
    expect(g.s.gas).toBe(before);
    expect(h.held).toBe(false);
  });
  it('saves the moustache curtain call for the real take, allowing another take after timeout', () => {
    const g = rehearse();
    perform(g, false);
    pass(g, 4);
    g.contact(0, 1);
    pass(g, 5.1);
    expect(g.lamps).toBe(11);
    pass(g, 56.3);
    expect(g.mode).toBe('miss');
    const p = new Show().draw(g, 0.016, () => false);
    expect(p.curtain).toBe(1);
    expect(p.flight).toBe(1);
    pass(g, 6);
    expect(g.mode).toBe('take');
    expect(g.remaining).toBe(takeDuration);
    expect(g.misses).toBe(1);
    perform(g, true);
    pass(g, 4);
    expect(g.mode).toBe('wrap');
  });
});
