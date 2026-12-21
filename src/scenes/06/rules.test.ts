import { guidanceClock } from '../../kit/guidance';
import { describe, expect, it } from 'vitest';
import { Trick, takeDuration, showReason, leapTime } from './rules';
import { type Direction, type Part, pourStart, pourEnd, temperatures } from '../../sim/hat';
import { Show } from './show';
import { Hands, aim } from './hands';
import type { Soundtrack } from './sounds';

const q = {
  heat: { x: 289, y: 714 },
  cold: { x: 854, y: 714 },
  clap: { x: 570, y: 779 },
  reverse: null,
  level: { x: 817, y: 583 },
  bulbs: [],
  raised: false,
  slate: true,
  mark: { x: 570, y: 542 },
  surface: { x: 817, y: 408 },
  edge: { x: 903, y: 406 },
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
  expect(g.offered).toBe(true);
  g.next();
  expect(g.mode).toBe('clear');
  pass(g, 3.26);
  expect(g.mode).toBe('want');
  pass(g, 5);
  expect(g.mode).toBe('live');
  return g;
}
function perform(g: Trick, ring = false) {
  finger(g, ring ? 0 : 4, ring ? 1 : -1, 1.64);
  finger(g, 1, 1, 1.06);
  finger(g, 3, -1, 4.7);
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
  pass(g, 12);
  expect(g.mode).toBe('bow');
  g.next();
  pass(g, 3.41);
  expect(g.mode).toBe('ready');
  return g;
}
describe('Free play and fingers', () => {
  it('shows a working gesture exactly once without counting it or advancing on idle', () => {
    const g = new Trick();
    pass(g, 2.91);
    expect(g.s.gas).toBe(20);
    pass(g, 0.7);
    expect(g.s.gas).toBeGreaterThan(35);
    pass(g, 53);
    expect(g.mode).toBe('toy');
    expect(g.playCount).toBe(0);
    expect(g.lamps).toBe(0);
    for (const t of temperatures(g.s)) expect(t).toBeCloseTo(20);
    g.touch();
    expect(g.demo).toBe(-1);
  });
  it('keeps the hand visible and asks again by active wall time on a slow screen, even through unhelpful touches', () => {
    const page = Object.assign(new EventTarget(), { hidden: false });
    let ms = 0;
    const guide = guidanceClock(() => ms, page);
    const g = new Trick(undefined, guide);
    const beat = (seconds: number) => {
      ms += seconds * 1000;
      g.step(0.075, true);
    };
    g.touch();
    beat(1.4);
    expect(g.demo).toBeGreaterThan(0);
    beat(3.5);
    expect(g.demo).toBeGreaterThan(3);
    expect(g.s.gas).toBe(20);
    beat(7.2);
    expect(g.lookAgain).toBeCloseTo(0.1);
    expect(g.time).toBeCloseTo(0.225);
    page.hidden = true;
    page.dispatchEvent(new Event('visibilitychange'));
    ms += 30000;
    page.hidden = false;
    page.dispatchEvent(new Event('visibilitychange'));
    expect(g.lookAgain).toBeCloseTo(0.1);
    g.contact(1, 1);
    beat(6);
    g.contact(1, 1);
    beat(6.1);
    expect(g.lookAgain).toBeCloseTo(0.1);
    g.rehearse();
    pass(g, 4.8);
    const before = g.askAt;
    beat(7.8);
    g.touch();
    expect(g.askAt).toBe(before);
    beat(0.32);
    expect(g.askAt - before).toBeCloseTo(8.12);
    guide.pause(true);
    ms += 39000;
    guide.pause(false);
    expect(g.now - g.askAt).toBeCloseTo(0);
    beat(12.15);
    expect(g.now - g.askAt).toBeCloseTo(0);
    g.restart(1);
    g.roll();
    beat(29);
    expect(g.remaining).toBeCloseTo(59.925);
    expect(g.showingNeed).toBe(false);
    guide.dispose();
  });
  it('looks down again after twelve quiet seconds but gives no free heat or timed hints', () => {
    const g = new Trick(),
      h = input(g);
    pass(g, 13.18, h);
    expect(h.show.draw(g, 1 / 60, () => false).point).toBeGreaterThan(0.98);
    expect(g.playCount).toBe(0);
    expect(g.s.gas).toBeLessThan(21);
    pass(g, 12, h);
    expect(h.show.draw(g, 1 / 60, () => false).point).toBeGreaterThan(0.98);
    expect(g.s.gas).toBeCloseTo(20);
    g.restart(1);
    h.down(1, q.heat, q);
    h.move(1, q.parts[0], q);
    pass(g, 0.37, h);
    expect(h.show.draw(g, 1 / 60, () => false).slateTap).toBeGreaterThan(0.9);
    h.up(1);
    expect(g.remaining).toBe(60);
    expect(g.s.ring).toBe(20);
    g.roll();
    pass(g, 13.18, h);
    expect(g.lookAgain).toBe(-1);
    expect(h.show.draw(g, 1 / 60, () => false).point).toBe(0);
  });
  it('tops up an empty pool from the jug once, without reheating under a resting finger', () => {
    const sounds: string[] = [];
    const g = new Trick((beat) => sounds.push(beat)),
      h = input(g);
    h.down(1, q.heat, q);
    h.up(1);
    h.down(2, q.parts[3], q);
    pass(g, 69, h);
    expect(g.s.boiling).toBe(true);
    expect(g.s.fill).toBeGreaterThan(0);
    expect(g.s.jug).toBe(-1);
    pass(g, 0.81, h);
    expect(g.s.fill).toBe(0);
    expect(g.s.boiling || g.s.condensing).toBe(false);
    expect(g.s.jug).toBeGreaterThan(0);
    pass(g, (pourStart + pourEnd) / 2 - g.s.jug, h);
    expect(g.s.fill).toBeCloseTo(0.5, 1);
    expect(h.show.draw(g, 1 / 60, () => false).point).toBe(1);
    expect(g.s.water).toBe(20);
    pass(g, 6, h);
    expect(g.s.fill).toBe(1);
    expect(g.s.steam).toBe(0);
    expect(g.s.water).toBe(20);
    expect(g.s.jug).toBe(-1);
    expect(g.playCount).toBe(1);
    expect(sounds.filter((s) => s === 'splash')).toHaveLength(1);
    h.up(2);
    finger(g, 3, -1, 0.5);
    expect(g.s.water).toBeLessThan(20);
  });
  it('counts distinct parts and offers the clap only after a real last lift and waits for a new tap', () => {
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
    expect(g.mode).toBe('toy');
    expect(g.s.gas).toBe(gas);
    expect(g.offered).toBe(true);
    h.down(4, q.clap, q);
    h.move(4, q.parts[0], q);
    h.up(4);
    pass(g, 36, h);
    expect(g.mode).toBe('toy');
    h.down(5, q.duck, q);
    h.up(5);
    expect(g.mode).toBe('clear');
    pass(g, 3.25);
    expect(g.mode).toBe('want');
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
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
    pass(g, 0.29, h);
    expect(g.s.ring).toBe(20);
    pass(g, 0.12, h);
    expect(g.s.ring).toBeLessThan(20);
    expect(g.s.gas).toBe(20);
    h.up(1);
    // An early lift must never convert a drag into a direct tap.
    h.down(2, q.heat, q);
    h.move(2, q.parts[2], q);
    h.move(2, q.vial, q);
    h.up(2);
    pass(g, 0.6);
    expect(g.s.liquid).toBe(20);
    expect(g.s.gas).toBe(20);
    h.down(3, q.vial, q);
    h.up(3);
    pass(g, 0.65);
    expect(g.s.liquid).toBeGreaterThan(20);
  });
  it.each([0.4, 1.5, 4])('keeps the air at room temperature on a %s s pass to the pool', (length) => {
    const g = new Trick(),
      h = input(g);
    const [start, air, pool] = [q.heat, q.parts[2], q.parts[3]];
    h.down(3, start, q);
    const steps = Math.round(length * 30);
    for (const [from, to] of [
      [start, air],
      [air, pool],
    ]) {
      for (let n = 1; n <= steps; n++) {
        h.move(3, { x: from.x + ((to.x - from.x) * n) / steps, y: from.y + ((to.y - from.y) * n) / steps }, q);
        pass(g, 1 / 60, h);
        expect(g.s.gas).toBe(20);
        expect(g.sign[2]).toBe(0);
      }
    }
    pass(g, 0.78, h);
    expect(g.s.water).toBeGreaterThan(20);
    h.up(3);
  });
  it('needs a second sample after a gap in the middle of a carried stroke', () => {
    const g = new Trick(),
      h = input(g);
    h.down(1, q.heat, q);
    for (const dx of [-54, 1, 43]) {
      h.move(1, { x: q.parts[2].x + dx, y: q.parts[2].y }, q);
      pass(g, 0.42, h);
      expect(g.sign[2]).toBe(0);
      expect(g.s.gas).toBe(20);
      expect(h.dwell(h.active.get(1)!)).toBeLessThan(1);
    }
    h.up(1);
    expect(g.playCount).toBe(0);
    h.down(2, q.heat, q);
    h.move(2, q.parts[2], q);
    pass(g, 0.81, h);
    expect(h.dwell(h.active.get(2)!)).toBe(1);
    expect(g.s.gas).toBeGreaterThan(20);
    expect(g.sign[2]).toBe(1);
  });
  it('requires actual rest even during a slow glide across the air cylinder', () => {
    const g = new Trick(),
      h = input(g);
    h.down(9, q.heat, q);
    h.move(9, q.parts[2], q);
    // Tiny moves used to accumulate as a hold, then an entire pulse.
    for (let i = 1; i <= 9; i++) {
      pass(g, 0.19, h);
      h.move(9, { x: q.parts[2].x + i, y: q.parts[2].y }, q);
    }
    h.move(9, q.parts[3], q);
    pass(g, 0.82, h);
    h.up(9);
    expect(g.s.gas).toBe(20);
    expect(g.s.water).toBeGreaterThan(20);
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
  it('drops the weight permanently but lowers the gate on the cooling float', () => {
    const g = new Trick(),
      h = input(g);
    h.down(1, q.heat, q);
    h.down(2, q.cold, q);
    h.move(1, q.vial, q);
    h.move(2, q.parts[4], q);
    pass(g, 2.46, h);
    expect(g.fall).toBe(1);
    expect(g.rang).toBeDefined();
    expect(g.s.liquid).toBeGreaterThan(70);
    expect(g.s.ball).toBeLessThan(5);
    expect(g.discoveries).toEqual([0, 1, 0, 0, 2]);
    h.up(2);
    h.up(1);
    pass(g, 105);
    expect(g.fall).toBe(1);
    expect(g.unlocked).toBeDefined();
    expect(g.rang).toBeUndefined();
    expect(g.mode).toBe('toy');
  });
  it('keeps the explanation for a missed token until the child tries another move', () => {
    const g = new Trick(),
      h = input(g);
    h.down(1, q.cold, q);
    h.move(1, { x: 14, y: 26 }, q);
    h.up(1);
    pass(g, 3.09, h);
    expect(h.feedback[0].why).toBe('empty');
    h.down(2, q.heat, q);
    expect(h.feedback).toHaveLength(0);
  });
  it('shows a conflict and allows the blocked hand to move elsewhere', () => {
    const g = new Trick(),
      h = input(g);
    h.down(2, q.heat, q);
    h.down(3, q.cold, q);
    h.move(2, q.parts[2], q);
    h.move(3, q.parts[2], q);
    pass(g, 0.78, h);
    expect(h.has(1) && h.has(-1)).toBe(true);
    expect(h.feedback[0].why).toBe('taken');
    expect(g.s.gas).toBeGreaterThan(20);
    h.move(3, q.parts[0], q);
    pass(g, 0.82, h);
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
    g.next();
    pass(g, 3.24 + 0.92);
    expect(show.draw(g, 1 / 60, () => false).point).toBe(1);
    pass(g, 1.98);
    expect(g.obstacle).toBe('lake');
    expect(show.draw(g, 1 / 60, () => false).excursion).toBeGreaterThan(17);
    pass(g, 2);
    expect(g.cue).toBe('lake');
    finger(g, 2, 1, 1.53);
    expect(g.mode).toBe('attempt');
    expect(g.obstacle).toBe('lake');
    expect(g.s.gas).toBeCloseTo(50);
    pass(g, 1.99);
    finger(g, 3, -1, 4.7);
    expect(g.cue).toBe('lock');
    finger(g, 2, 1, 1.43);
    expect(g.obstacle).toBe('lock');
    expect(g.showingNeed).toBe(true);
    pass(g, 2.1);
    finger(g, 4, -1, 1.91);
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
  it('the fan removes free play heat, ice and both open catches before rehearsal', () => {
    const g = new Trick();
    finger(g, 1, 1, 1.31);
    const rang = g.rang;
    expect(rang).toBeDefined();
    expect(g.spray).toBeGreaterThan(0);
    expect(g.s.liquid).toBeGreaterThan(70);
    finger(g, 4, -1, 1.36);
    finger(g, 3, -1, 4.7);
    g.lift();
    g.next();
    expect(g.mode).toBe('clear');
    pass(g, 8.4);
    expect(g.mode).toBe('live');
    expect(g.rang).toBeUndefined();
    expect(g.unlocked).toBeUndefined();
    expect(g.fall).toBe(0);
    expect(g.cue).toBe('lake');
    expect(temperatures(g.s)).toEqual([20, 20, 20, 20, 20]);
  });
  it('lets the liquid ring again after cooling after lowering the barrier', () => {
    const g = rehearse();
    finger(g, 1, 1, 1.71);
    const once = g.rang;
    expect(g.chime).toBe(once);
    finger(g, 1, -1, 1.44);
    expect(g.rang).toBeUndefined();
    finger(g, 1, 1, 1.41);
    expect(g.rang).toBeGreaterThan(once!);
    expect(g.chime).toBeGreaterThan(once!);
  });
  it('allows a second contact to ring the bell mid-jump', () => {
    const g = rehearse();
    finger(g, 4, -1, 1.72);
    finger(g, 3, -1, 4.7);
    finger(g, 2, 1, 0.63);
    expect(g.mode).toBe('attempt');
    finger(g, 1, 1, 0.85);
    expect(g.mode).toBe('cross');
    const show = new Show();
    expect(show.draw(g, 0.016, () => false).stride).toBeGreaterThan(0.5);
    pass(g, 3.06);
    expect(g.mode).toBe('bow');
  });
  it('launches at the engraved 50 degree mark even with prolonged contact', () => {
    const g = rehearse(),
      h = input(g);
    finger(g, 0, 1, 1.2);
    finger(g, 1, 1, 1.3);
    finger(g, 3, -1, 4.7);
    h.down(1, q.parts[2], q);
    pass(g, 1.31, h);
    expect(g.mode).toBe('cross');
    const pose = h.show.draw(g, 1 / 60, () => false);
    expect(pose.vent).toBeGreaterThan(0.75);
    const hot = g.s.gas;
    pass(g, 0.47, h);
    expect(hot).toBeCloseTo(50);
    expect(g.s.gas).toBeCloseTo(hot);
    h.up(1);
    pass(g, 0.93, h);
    expect(g.s.gas).toBeGreaterThan(36);
  });
  it('rewinds the pin under an actual jack and changes temperatures continuously', () => {
    const g = rehearse(),
      show = new Show();
    perform(g, true);
    pass(g, 4.5);
    g.next();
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
    expect(g.mode).toBe('take');
    expect(g.running).toBe(true);
    expect(g.fall).toBe(0);
    expect(g.unlocked).toBeUndefined();
    expect(g.rang).toBeUndefined();
  });
});
describe('The clapper and the take', () => {
  it('accepts a sustained cold drag on the ring even while the claw fetches a bare key', () => {
    const g = new Trick();
    g.restart(2);
    pass(g, 3.3);
    const h = input(g);
    g.contact('key', 1);
    for (let k = 0; k < 278; k++) {
      g.contact('key', 1, true);
      g.step(1 / 60, true);
    }
    expect(g.journey.leg).toBe('slip');
    h.down(15, q.cold, q);
    h.move(15, q.parts[0], q);
    pass(g, 2.24, h);
    expect(g.s.ring).toBeLessThan(14);
    expect(g.journey.ice).toBe(0);
    h.up(15);
    pass(g, 0.62);
    expect(g.journey.leg).toBe('slip');
    pass(g, 4);
    expect(g.journey.leg).toBe('release');
    g.contact('key', -1);
    expect(g.journey.leg).toBe('drop');
  });
  it('turns to the thawed edge before crossing it and keeps the gate reading live', () => {
    const g = rehearse(),
      show = new Show();
    finger(g, 1, 1, 1.6);
    finger(g, 0, 1, 1.5);
    finger(g, 3, -1, 4.76);
    pass(g, 76);
    expect(g.s.ice).toBe(1);
    finger(g, 3, 1, 0.87);
    expect(g.s.ice).toBeGreaterThan(0);
    expect(g.s.ice).toBeLessThan(1);
    g.contact(2, 1);
    pass(g, 1.03);
    expect(g.mode).toBe('attempt');
    const p = show.draw(g, 1 / 60, () => false);
    expect(g.jumpAge).toBeLessThan(0);
    expect(p.excursion).toBe(0);
    expect(p.peck).toBeGreaterThan(0.75);
    pass(g, 1.63);
    expect(g.obstacle).toBe('lake');
  });
  it.each([false, true])('holds the broken edge and reaction on a partial sheet (filming %s)', (filming) => {
    const g = filming ? ready() : rehearse();
    if (filming) g.roll();
    finger(g, 3, -1, 2.6);
    expect(g.s.water).toBe(0);
    expect(g.s.ice).toBeGreaterThan(0);
    expect(g.s.ice).toBeLessThan(1);
    finger(g, 2, 1, 1.4);
    expect(g.jumpAge).toBeLessThan(0);
    pass(g, leapTime + 0.21 - g.jumpAge);
    const show = new Show();
    expect(g.thinIce).toBe(true);
    expect(show.draw(g, 0.02, () => false).fracture).toBe(1);
    pass(g, 3.22);
    const after = show.draw(g, 0.02, () => false);
    expect(after.shiver).toBe(1);
    expect(after.fracture).toBe(1);
    if (filming) expect(after.point).toBe(0);
  });
  it('waits for a clap on a restored take, with no timer before the tap', () => {
    const g = new Trick();
    g.restart(1);
    const h = input(g);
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
    const score = g.lamps;
    pass(g, 2);
    expect(new Show().draw(g, 0, () => false).lights).toBe(score);
    pass(g, 20);
    expect(g.mode).toBe('bow');
    expect(g.arrow).toBe(true);
    h.down(22, q.clap, q);
    h.up(22);
    expect(g.mode).toBe('change');
    expect(g.score).toBe(score);
  });
  it('counts a lamp at the bow only for each full five seconds saved', () => {
    const g = ready();
    g.roll();
    g.remaining = 34.99;
    expect(g.lamps).toBe(7);
    g.mode = 'bow';
    expect(g.lamps).toBe(6);
    g.remaining = 35;
    expect(g.lamps).toBe(7);
    g.remaining = 4.999;
    expect(g.lamps).toBe(0);
  });
  it.each(['lake', 'lock', 'bell', 'air'] as const)(
    'holds the correct timeout cause on %s before resetting',
    (cue) => {
      const g = ready();
      g.roll();
      if (cue !== 'lake') finger(g, 3, -1, 4.74);
      if (cue === 'bell' || cue === 'air') finger(g, 4, -1, 1.93);
      if (cue === 'air') finger(g, 1, 1, 1.19);
      g.remaining = 0.08;
      pass(g, 3.36);
      expect(g.stoppedAt).toBe(cue);
      expect(g.running).toBe(false);
      const p = new Show().draw(g, 0.01, () => false);
      expect(p.point).toBe(1);
      expect(p.curtain).toBe(0);
      expect(p.expired).toBe(true);
      pass(g, 8.17);
      expect(g.mode).toBe('ready');
      expect(g.remaining).toBe(60);
    }
  );
  it('lets the weight finish falling even when the last lamp goes out mid-drop', () => {
    const g = ready();
    g.roll();
    pass(g, 58.46);
    finger(g, 4, -1, 1.4);
    expect(g.mode).toBe('take');
    expect(g.fall).toBeGreaterThan(0);
    expect(g.fall).toBeLessThan(1);
    pass(g, 0.66);
    expect(g.mode).toBe('miss');
    expect(g.unlocked).toBeDefined();
    expect(g.stoppedAt).toBe('lake');
    pass(g, showReason + 3.6);
    expect(g.mode).toBe('reset');
    expect(new Show().draw(g, 1 / 60, () => false).fan).toBeGreaterThan(0);
    pass(g, 3.5);
    expect(g.mode).toBe('ready');
    expect(g.unlocked).toBeUndefined();
  });
  it('runs the fan, resets the catch and waits for a fresh tap', () => {
    const g = ready();
    g.roll();
    finger(g, 4, -1, 1.7);
    pass(g, 3.42);
    expect(g.lamps).toBe(11);
    pass(g, 56.46);
    const show = new Show();
    const reason = show.draw(g, 1 / 60, () => false);
    expect(reason.expired).toBe(true);
    expect(reason.curtain).toBe(0);
    expect(reason.point).toBe(1);
    expect(g.stoppedAt).toBe('lake');
    pass(g, showReason);
    const p = show.draw(g, 1 / 60, () => false);
    expect(g.mode).toBe('miss');
    expect(p.curtain).toBe(1);
    expect(p.flight).toBe(1);
    pass(g, 65);
    expect(g.mode).toBe('ready');
    expect(g.remaining).toBe(takeDuration);
    expect(g.misses).toBe(1);
    expect(g.unlocked).toBeUndefined();
    expect(g.rang).toBeUndefined();
    expect(g.s.ice).toBe(0);
    expect(g.s.ring).toBeCloseTo(20);
    g.roll();
    finger(g, 4, -1, 1.58);
    finger(g, 3, -1, 4.7);
    finger(g, 1, 1, 1.09);
    finger(g, 2, 1, 0.83);
    pass(g, 10);
    g.next();
    expect(g.mode).toBe('change');
  });
});
