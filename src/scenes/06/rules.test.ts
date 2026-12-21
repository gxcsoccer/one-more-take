import { describe, expect, it } from 'vitest';
import { Trick, repeat, type Part } from './rules';
import type { Direction } from '../../sim/hat';
import { Show } from './show';
import { Hands } from './hands';
import type { Soundtrack } from './sounds';

function pass(game: Trick, t: number, held = false) {
  for (let i = 0; i < Math.round(t * 60); i++) game.step(1 / 60, held);
}
function take() {
  const g = new Trick();
  g.touch();
  pass(g, 11.39);
  expect(g.mode).toBe('live');
  return g;
}
function act(g: Trick, i: Part, n: number) {
  for (let j = 0; j < Math.abs(n); j++) {
    expect(g.impulse(i, Math.sign(n) as Direction)).toBeUndefined();
    pass(g, 0.25, true);
  }
  g.lift();
  pass(g, 0.5);
}
const q = {
  heat: { x: 361, y: 905 },
  cold: { x: 1066, y: 905 },
  icons: [500, 603, 705, 807, 910].map((x) => ({ x, y: 919 })),
  parts: [
    { x: 151, y: 367 },
    { x: 323, y: 451 },
    { x: 625, y: 758 },
    { x: 1020, y: 558 },
  ],
  pin: { x: 177, y: 478 },
  fork: { x: 206, y: 451 },
  duck: { x: 788, y: 356 },
  head: { x: 687, y: 324 },
  belly: { x: 605, y: 417 },
  hat: { x: 636, y: 560 },
  sign: { x: 1026, y: 637 },
  clock: { x: 1190, y: 247 },
  star: { x: 1272, y: 688 },
  globe: { x: 149, y: 226 },
  chain: { x: 705, y: 972 },
};
function input(g: Trick) {
  return new Hands(g, new Show(), { play() {}, pluck() {} } as unknown as Soundtrack);
}
function hold(h: Hands, t: number) {
  for (let i = 0; i < Math.round(t * 60); i++) {
    h.tick();
    h.game.step(1 / 60, h.held);
  }
}

describe('The magician’s rehearsal', () => {
  it('keeps a live untimed toy until a full ten seconds after the first touch', () => {
    const g = new Trick();
    const s = g.readings();
    pass(g, 30);
    expect(g.readings().lift).not.toBe(s.lift);
    expect(g.mode).toBe('toy');
    g.impulse(0, 1);
    g.impulse(2, -1);
    pass(g, 9.95);
    expect(g.track).toEqual([1, 0, -1, 0, 0]);
    expect(g.lamps).toBe(12);
    expect(g.mode).toBe('toy');
    pass(g, 6, true);
    expect(g.mode).toBe('toy');
    pass(g, 2);
    expect(g.mode).toBe('live');
    expect(g.cue).toBe(0);
    expect(g.lamps).toBe(12);
    expect(g.track.every((n) => n === 0)).toBe(true);
  });
  it('gives two fingers independent effects, even when their paths cross', () => {
    const g = new Trick(),
      h = input(g);
    h.down(3, q.heat, q);
    h.down(5, q.cold, q);
    h.move(3, q.parts[2], q);
    h.move(5, q.parts[2], q);
    hold(h, 0.04);
    h.move(3, q.parts[3], q);
    h.move(5, q.parts[0], q);
    hold(h, 0.24);
    expect(g.track).toEqual([-1, 0, 0, 1, 0]);
    h.up(5);
    hold(h, 1.65);
    h.up(3);
    expect(g.track).toEqual([-1, 0, 0, 2, 0]);
  });
  it('waits for a moving hand, applies on release and clears a refusal as the finger leaves', () => {
    const g = take(),
      h = input(g);
    h.down(4, q.heat, q);
    for (let y = 610; y >= 420; y -= 18) {
      h.move(4, { x: q.parts[1].x, y }, q);
      hold(h, 0.06);
      expect(h.feedback).toEqual([]);
    }
    hold(h, 0.16);
    expect(h.feedback.at(-1)?.why).toBe('other');
    h.move(4, q.parts[0], q);
    expect(h.feedback).toEqual([]);
    h.up(4);
    expect(g.track).toEqual([1, 0, 0, 0, 0]);
    expect(g.misses).toBe(0);
  });
  it('does not charge a part on a slow path across the toy', () => {
    const g = new Trick(),
      h = input(g);
    h.down(7, q.cold, q);
    for (let x = 711; x >= 530; x -= 12) {
      h.move(7, { x, y: q.parts[2].y }, q);
      hold(h, 0.05);
    }
    h.move(7, q.parts[1], q);
    hold(h, 0.17);
    h.up(7);
    expect(g.track).toEqual([0, -1, 0, 0, 0]);
  });
  it('a pad or icon cannot unlock a joint, and cancellation cannot consume a step', () => {
    const g = take(),
      h = input(g);
    h.down(3, q.heat, q);
    h.up(3);
    h.down(4, q.icons[0], q);
    expect(h.feedback.at(-1)?.why).toBe('other');
    h.up(4);
    h.down(6, q.parts[1], q);
    expect(h.feedback.at(-1)?.part).toBe(0);
    h.up(6);
    h.down(8, q.parts[0], q);
    hold(h, 0.21);
    expect(g.track[0]).toBe(1);
    h.clear();
    hold(h, 3);
    expect(g.track[0]).toBe(0);
    expect(g.lamps).toBe(12);
  });
  it('does not hand over while another thumb or a refused contact remains down', () => {
    const g = take(),
      h = input(g);
    h.down(5, q.parts[0], q);
    hold(h, repeat + 2 / 60);
    expect(g.fits).toBe(true);
    h.down(18, q.sign, q);
    expect(h.feedback[0]?.why).toBe('other');
    hold(h, 1.19);
    expect(g.fits).toBe(true);
    h.up(5);
    hold(h, 2.5);
    expect(g.mode).toBe('live');
    expect(g.cue).toBe(0);
    h.up(18);
    hold(h, 1);
    expect(g.cue).toBe(1);
  });
  it('can miss after the crossing without losing the duck, the bridge or the preceding cues', () => {
    const g = take();
    for (const [i, step] of [
      [0, 2],
      [1, -2],
      [2, 3],
      [3, -3],
    ] as const) {
      act(g, i, step);
      pass(g, 3.2);
    }
    act(g, 3, 3);
    expect(g.mode).toBe('miss');
    expect(g.lamps).toBe(0);
    expect(g.current.lamps).toBe(0);
    pass(g, 1.55);
    expect(g.track).toEqual([2, -2, 3, -3, 0]);
    expect(g.current.ice).toBe(1);
    expect(g.cue).toBe(4);
    act(g, 3, 2);
    pass(g, 2);
    expect(g.mode).toBe('wrap');
  });

  it('charges each detent once, keeps the working joints, and walks before thawing', () => {
    const g = take();
    act(g, 0, 3);
    expect(g.current.shoulder).toBe(2);
    expect(g.mode).toBe('miss');
    pass(g, 3);
    expect(g.lamps).toBe(12);
    act(g, 0, 2);
    pass(g, 0.87);
    act(g, 1, 1);
    expect(g.mode).toBe('miss');
    pass(g, 3);
    expect(g.track).toEqual([2, 0, 0, 0, 0]);
    expect(g.lamps).toBe(10);
    act(g, 1, -2);
    pass(g, 0.9);
    act(g, 2, 3);
    pass(g, 0.95);
    act(g, 3, -3);
    expect(g.mode).toBe('cross');
    expect(g.impulse(3, 1)).toBe('moving');
    pass(g, 3, true);
    expect(g.mode).toBe('cross');
    pass(g, 3);
    expect(g.cue).toBe(4);
    expect(g.current.ice).toBe(1);
    act(g, 3, 2);
    expect(g.current.ice).toBe(0);
    expect(g.lamps).toBe(0);
    expect(g.mode).toBe('bow');
    pass(g, 2);
    expect(g.mode).toBe('wrap');
  });
});
