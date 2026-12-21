import { describe, expect, it } from 'vitest';
import { Trick, takeDuration } from './rules';
import { type Direction, type Part, temperatures } from '../../sim/hat';
import { Show } from './show';
import { Hands, aim } from './hands';
import type { Soundtrack } from './sounds';

const q = {
  heat: { x: 289, y: 714 },
  cold: { x: 854, y: 714 },
  clap: { x: 570, y: 779 },
  raised: false,
  tip: { x: 513, y: 425 },
  lock: { x: 949, y: 442 },
  gate: { x: 1106, y: 440 },
  bell: { x: 259, y: 216 },
  plate: { x: 117, y: 552 },
  parts: [
    { x: 120, y: 294 },
    { x: 259, y: 444 },
    { x: 500, y: 607 },
    { x: 817, y: 406 },
    { x: 120, y: 233 },
  ],
  pin: { x: 142, y: 383 },
  duck: { x: 632, y: 322 },
  head: { x: 550, y: 293 },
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
  fan: { x: 1000, y: 241 },
  red: [],
  gold: [],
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

// Three cold touches leave both latches closed and the water liquid.
function rehearse() {
  const g = new Trick();
  for (const i of [0, 1, 2] as const) {
    finger(g, i, -1, 0.22);
    g.lift();
  }
  expect(g.mode).toBe('want');
  pass(g, 5);
  expect(g.mode).toBe('live');
  return g;
}
function perform(g: Trick, ring = false) {
  finger(g, ring ? 0 : 4, ring ? 1 : -1, 1.64);
  finger(g, 1, 1, 1.06);
  finger(g, 3, -1, 1.76);
  expect(g.cue).toBe('air');
  finger(g, 2, 1, 0.85);
  expect(g.mode).toBe('cross');
  pass(g, 3.32);
  expect(g.mode).toBe('bow');
  expect(g.landed).toBe(true);
  expect(g.s.ice).toBe(1);
}
function ready() {
  const g = rehearse();
  perform(g);
  pass(g, 6.1);
  expect(g.mode).toBe('ready');
  return g;
}
describe('Free play and fingers', () => {
  it('shows a working gesture exactly once without counting it or advancing on idle', () => {
    const g = new Trick();
    pass(g, 2.91);
    expect(g.s.gas).toBeGreaterThan(35);
    pass(g, 53);
    expect(g.mode).toBe('toy');
    expect(g.playCount).toBe(0);
    expect(g.lamps).toBe(0);
    for (const t of temperatures(g.s)) expect(t).toBeCloseTo(20);
    g.touch();
    expect(g.demo).toBe(-1);
  });
  it('counts distinct parts and changes only on a real last lift', () => {
    const g = new Trick(),
      h = input(g);
    finger(g, 0, 1, 0.7);
    finger(g, 0, -1, 0.65);
    finger(g, 1, 1, 0.9);
    g.lift();
    pass(g, 60);
    expect(g.mode).toBe('toy');
    h.down(1, q.parts[2], q);
    h.down(2, q.cold, q);
    pass(g, 3, h);
    expect(g.playCount).toBe(3);
    h.up(1);
    expect(g.mode).toBe('toy');
    h.clear();
    pass(g, 5, h);
    expect(g.mode).toBe('toy');
    h.down(3, q.parts[2], q);
    pass(g, 0.1, h);
    const gas = g.s.gas;
    h.up(3);
    expect(g.mode).toBe('want');
    expect(g.s.gas).toBe(gas);
    expect(g.unlocked).toBeDefined();
    expect(g.rang).toBeDefined();
  });
  it('a token can cross the bellows for 300 ms or move across them slowly without heating them', () => {
    const g = new Trick(),
      h = input(g);
    h.down(1, q.cold, q);
    h.move(1, q.parts[2], q);
    pass(g, 0.3, h);
    h.move(1, { x: 462, y: 612 }, q);
    pass(g, 0.28, h);
    h.move(1, q.parts[0], q);
    pass(g, 0.32, h);
    expect(g.playCount).toBe(0);
    pass(g, 0.08, h);
    expect(g.s.ring).toBeLessThan(20);
    expect(g.s.gas).toBe(20);
    h.up(1);
    // A fast drag ending on the vial still charges only the endpoint.
    h.down(2, q.heat, q);
    h.move(2, q.parts[2], q);
    h.move(2, q.vial, q);
    h.up(2);
    pass(g, 0.6);
    expect(g.s.liquid).toBeGreaterThan(20);
    expect(g.s.gas).toBe(20);
  });
  it('separates ball, ring, air and props even with a power selected', () => {
    for (const i of [0, 1, 2, 3, 4]) expect(aim(q.parts[i], q)).toBe(i);
    const g = new Trick(),
      h = input(g);
    for (const point of [q.duck, q.head, q.belly, q.star, q.lock, q.clap]) {
      h.down(1, point, q);
      pass(g, 0.6, h);
      h.up(1);
    }
    expect(g.playCount).toBe(0);
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
    expect(g.running).toBe(false);
  });
  it('holds two contacts through the drop and the chime and keeps them after release', () => {
    const g = new Trick(),
      h = input(g);
    h.down(1, q.heat, q);
    h.down(2, q.cold, q);
    h.move(1, q.vial, q);
    h.move(2, q.parts[4], q);
    pass(g, 1.76, h);
    expect(g.fall).toBe(1);
    expect(g.rang).toBeDefined();
    expect(g.s.liquid).toBeGreaterThan(70);
    expect(g.s.ball).toBeLessThan(5);
    expect(g.discoveries).toEqual([0, 1, 0, 0, 2]);
    h.up(2);
    h.up(1);
    pass(g, 10);
    expect(g.fall).toBe(1);
    expect(g.unlocked).toBeDefined();
    expect(g.rang).toBeDefined();
    expect(g.mode).toBe('toy');
  });
  it('shows a conflict and allows the blocked hand to move elsewhere', () => {
    const g = new Trick(),
      h = input(g);
    h.down(2, q.heat, q);
    h.down(3, q.cold, q);
    h.move(2, q.parts[2], q);
    h.move(3, q.parts[2], q);
    pass(g, 0.39, h);
    expect(h.has(1) && h.has(-1)).toBe(true);
    expect(h.feedback[0].why).toBe('taken');
    expect(g.s.gas).toBeGreaterThan(20);
    h.move(3, q.parts[0], q);
    pass(g, 0.44, h);
    expect(h.feedback).toHaveLength(0);
    expect(g.s.ring).toBeLessThan(20);
    h.clear();
    const before = g.s.gas;
    pass(g, 0.1, h);
    expect(g.s.gas).toBeLessThan(before);
    expect(h.held).toBe(false);
  });
});

describe('The walk to the star box', () => {
  it('points, splashes, then identifies the obstacle in the order the duck meets it', () => {
    const g = new Trick(),
      show = new Show();
    for (const i of [0, 1, 2] as const) finger(g, i, -1, 0.1);
    g.lift();
    pass(g, 0.92);
    expect(show.draw(g, 1 / 60, () => false).point).toBe(1);
    pass(g, 1.98);
    expect(g.obstacle).toBe('lake');
    expect(show.draw(g, 1 / 60, () => false).excursion).toBeGreaterThan(17);
    pass(g, 2);
    expect(g.cue).toBe('lake');
    finger(g, 2, 1, 1.53);
    expect(g.mode).toBe('attempt');
    expect(g.obstacle).toBe('lake');
    expect(g.s.gas).toBeGreaterThan(74);
    pass(g, 1.99);
    finger(g, 3, -1, 1.9);
    expect(g.cue).toBe('lock');
    finger(g, 2, 1, 1.43);
    expect(g.obstacle).toBe('lock');
    expect(g.showingNeed).toBe(true);
    pass(g, 2.1);
    finger(g, 4, -1, 1.6);
    expect(g.cue).toBe('bell');
    expect(g.unlocked).toBeDefined();
    finger(g, 2, 1, 1.43);
    expect(g.obstacle).toBe('bell');
    pass(g, 2.1);
    finger(g, 1, 1, 1.22);
    expect(g.cue).toBe('air');
    expect(g.misses).toBe(0);
    finger(g, 2, 1, 0.9);
    expect(g.mode).toBe('cross');
    pass(g, 3.41);
    expect(g.mode).toBe('bow');
    expect(g.s.ice).toBe(1);
  });
  it('lets the bell ring first, even while a player is still exploring', () => {
    const g = new Trick();
    finger(g, 1, 1, 1.31);
    const rang = g.rang;
    expect(rang).toBeDefined();
    expect(g.spray).toBeGreaterThan(0);
    expect(g.s.liquid).toBeGreaterThan(70);
    finger(g, 4, -1, 1.36);
    finger(g, 3, -1, 1.6);
    const time = g.dropped;
    g.lift();
    pass(g, 5.1);
    expect(g.mode).toBe('live');
    expect(g.rang).toBe(rang);
    expect(g.dropped).toBe(time);
    expect(g.cue).toBe('air');
    pass(g, 56);
    expect(g.cue).toBe('lake');
    expect(g.fall).toBe(1);
    expect(g.rang).toBe(rang);
  });
  it('lets the liquid ring again after cooling without lowering the barrier', () => {
    const g = rehearse();
    finger(g, 1, 1, 1.71);
    const once = g.rang;
    expect(g.chime).toBe(once);
    finger(g, 1, -1, 1.44);
    finger(g, 1, 1, 1.41);
    expect(g.rang).toBe(once);
    expect(g.chime).toBeGreaterThan(once!);
  });
  it('allows a second contact to ring the bell mid-jump', () => {
    const g = rehearse();
    finger(g, 4, -1, 1.72);
    finger(g, 3, -1, 1.68);
    finger(g, 2, 1, 0.63);
    expect(g.mode).toBe('attempt');
    finger(g, 1, 1, 0.85);
    expect(g.mode).toBe('cross');
    const show = new Show();
    expect(show.draw(g, 0.016, () => false).stride).toBeGreaterThan(0.5);
    pass(g, 3.06);
    expect(g.mode).toBe('bow');
  });
  it('keeps warming under a held finger while the concertina visibly vents', () => {
    const g = rehearse(),
      h = input(g);
    finger(g, 0, 1, 1.2);
    finger(g, 1, 1, 1.3);
    finger(g, 3, -1, 1.91);
    h.down(1, q.parts[2], q);
    pass(g, 0.97, h);
    expect(g.mode).toBe('cross');
    const pose = h.show.draw(g, 1 / 60, () => false);
    expect(pose.vent).toBeGreaterThan(0.75);
    const hot = g.s.gas;
    pass(g, 0.47, h);
    expect(g.s.gas).toBeGreaterThan(hot);
    h.up(1);
    pass(g, 0.93, h);
    expect(g.s.gas).toBeGreaterThan(40);
  });
  it('rewinds the pin under an actual jack and changes temperatures continuously', () => {
    const g = rehearse(),
      show = new Show();
    perform(g, true);
    let intermediate = false;
    for (let frame = 0; frame < 60 * 8; frame++) {
      const temperaturesBefore = temperatures(g.s);
      const fall = g.fall;
      g.step(1 / 60, false);
      for (const [i, t] of temperatures(g.s).entries()) expect(Math.abs(t - temperaturesBefore[i])).toBeLessThan(1.5);
      expect(Math.abs(g.fall - fall)).toBeLessThan(0.04);
      if (g.fall > 0.1 && g.fall < 0.9) {
        const pose = show.draw(g, 1 / 60, () => false);
        expect(pose.jack).toBeGreaterThan(0.9);
        expect(pose.fan).toBeGreaterThan(0);
        intermediate = true;
      }
    }
    expect(intermediate).toBe(true);
    expect(g.mode).toBe('ready');
    expect(g.fall).toBe(0);
    expect(g.unlocked).toBeUndefined();
    expect(g.rang).toBeUndefined();
  });
});
describe('The clapper and the take', () => {
  it('waits indefinitely and starts the clock on the clap alone', () => {
    const g = ready(),
      h = input(g);
    pass(g, 105, h);
    expect(g.remaining).toBe(takeDuration);
    expect(g.running).toBe(false);
    h.down(1, q.star, q);
    h.up(1);
    h.down(2, q.parts[1], q);
    h.up(2);
    pass(g, 7, h);
    expect(g.mode).toBe('ready');
    expect(g.s.liquid).toBeCloseTo(20);
    h.down(3, q.clap, q);
    expect(g.mode).toBe('take');
    expect(g.running).toBe(true);
    pass(g, 1.56, h);
    expect(g.remaining).toBeCloseTo(58.43, 1);
    h.up(3);
    perform(g, true);
    pass(g, 3.5);
    expect(g.mode).toBe('wrap');
    g.reshoot();
    expect(g.mode).toBe('reset');
    pass(g, 4);
    expect(g.mode).toBe('ready');
  });
  it('lets the weight finish falling even when the last lamp goes out mid-drop', () => {
    const g = ready();
    g.roll();
    pass(g, 59.21);
    finger(g, 4, -1, 0.73);
    expect(g.mode).toBe('take');
    expect(g.fall).toBeGreaterThan(0);
    expect(g.fall).toBeLessThan(1);
    pass(g, 0.66);
    expect(g.mode).toBe('miss');
    expect(g.unlocked).toBeDefined();
    pass(g, 3);
    expect(g.mode).toBe('ready');
    expect(g.unlocked).toBeDefined();
  });
  it('keeps progress after timeout, pulls the curtain and waits for a fresh tap', () => {
    const g = ready();
    g.roll();
    finger(g, 4, -1, 1.7);
    pass(g, 3.42);
    expect(g.lamps).toBe(11);
    pass(g, 56.46);
    const p = new Show().draw(g, 1 / 60, () => false);
    expect(g.mode).toBe('miss');
    expect(p.curtain).toBe(1);
    expect(p.flight).toBe(1);
    pass(g, 65);
    expect(g.mode).toBe('ready');
    expect(g.remaining).toBe(takeDuration);
    expect(g.misses).toBe(1);
    expect(g.unlocked).toBeDefined();
    g.roll();
    finger(g, 3, -1, 1.58);
    finger(g, 1, 1, 1.09);
    finger(g, 2, 1, 0.83);
    pass(g, 7);
    expect(g.mode).toBe('wrap');
  });
});
