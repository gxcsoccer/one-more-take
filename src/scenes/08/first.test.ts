import { describe, expect, it } from 'vitest';
import { Loading, type Role } from './load';

const origin = { x: 25, y: 24 };

function crew(fps = 60) {
  const guide = { time: 0, idle: 0, progress: () => {} };
  const c = new Loading(undefined, 1, 0, guide);
  function wait(t: number) {
    const frames = Math.max(1, Math.round(t * fps));
    for (let i = 0; i < frames; i++) {
      guide.time += t / frames;
      guide.idle += t / frames;
      c.update(Math.min(0.1, t / frames));
    }
  }
  function tap(role: Role) {
    c.down(role, origin);
    c.up();
  }
  function pull(role: Role, to?: Role, y = -112, cancel = false) {
    c.down(role, origin);
    c.move({ x: 25, y: origin.y + y }, 768, to);
    c.up(cancel);
  }
  function until(predicate: () => boolean, limit = 18) {
    for (let i = 0; i < limit * fps && !predicate(); i++) wait(1 / fps);
    expect(predicate()).toBe(true);
  }
  function fit() {
    wait(4.74);
    pull('turn', undefined, 141);
    pull('red', 'slot');
    until(() => c.reading && c.eye === 1);
  }
  function read() {
    fit();
    pull('mark', undefined, 90);
    until(() => !c.moving);
  }
  function load() {
    read();
    pull('jug', 'low');
    until(() => c.wet && !c.moving);
    pull('bag', 'shelf');
  }
  return { c, guide, tap, pull, wait, until, load, fit, read };
}

describe('First van, exactly one prop at a time', () => {
  it('allows no work through a dust sheet or an invisible clapper', () => {
    const { c, tap, pull, wait } = crew();
    const others: Role[] = [
      'tare',
      'slate',
      'copper',
      'jug',
      'valve',
      'door',
      'bag',
      'press',
      'tall',
      'low',
      'shelf',
      'pan',
      'duck',
      'cab',
      'sign',
      'clock',
    ];
    for (const role of [...others, 'red', 'turn'] as Role[]) {
      tap(role);
      pull(role, 'slot');
    }
    expect(c.zero).toBe(false);
    expect(c.grams).toBe(760);
    wait(4.67);
    for (const role of others) {
      tap(role);
      pull(role, 'shelf');
    }
    expect(c.feedback).toBeUndefined();
    expect(c.wind.volume).toBe(400);
    expect(c.air).toBe('table');
    expect(c.loaded).toBe(false);
    expect(c.reading).toBe(false);
    expect(c.turns.red).toBe(-1);
    expect(c.gate).toBe(0);
    expect(c.zero).toBe(true);
    expect(c.clapped).toBeLessThan(0);
    expect(c.takes).toEqual([]);
  });
  it('shows both outlines for three seconds and bounces out at zero mass', () => {
    const { c, pull, wait } = crew();
    wait(5);
    pull('red', 'slot');
    expect(c.boot).toBeUndefined();
    expect(c.feedback?.part).toBe('slot');
    expect(c.grams).toBe(0);
    expect(c.lesson!.recoil).toBe(1);
    wait(3.31);
    expect(c.lesson!.mismatch).toBe(true);
    expect(c.lesson!.recoil).toBe(0);
    wait(0.5);
    expect(c.lesson!.mismatch).toBe(false);
    expect(c.goal).toBe('turn');
  });
  it('follows the turn handle without accepting a cancelled turn or a partial stroke', () => {
    const { c, pull, wait } = crew();
    wait(5);
    pull('turn', undefined, 23);
    pull('turn', undefined, 141, true);
    expect(c.turns.red).toBe(-1);
    pull('turn', undefined, 145);
    expect(c.goal).toBe('red');
    pull('red', 'slot');
    expect(c.seated).toBe(true);
    expect(c.grams).toBe(160);
    expect(c.lesson!.mass).toBe(0);
    wait(0.33);
    expect(c.lesson!.mass).toBeGreaterThan(0);
    expect(c.lesson!.mass).toBeLessThan(160);
    wait(0.4);
    expect(c.lesson!.mass).toBe(160);
  });
  it('keeps the same red boot even after a long wait, and the driver blocks a loaded tare', () => {
    const { c, tap, pull, wait } = crew();
    wait(5);
    tap('red');
    pull('red', 'slot');
    wait(1);
    tap('tare');
    expect(c.refusing).toBe(true);
    wait(3.33);
    expect(c.refusing).toBe(true);
    expect(c.grams).toBe(160);
    expect(c.zero).toBe(true);
    wait(70);
    expect(c.refusing).toBe(false);
    expect(c.other).toBe(false);
    expect(c.boot).toBe('red');
    expect(c.seated).toBe(true);
    expect(c.reading).toBe(true);
    expect(c.goal).toBe('mark');
  });
  it('reads at eye level in one gesture, including after leaving the close-up', () => {
    const { c, fit, pull, tap, until } = crew();
    fit();
    tap('mark');
    expect(c.read).toBeUndefined();
    pull('mark', undefined, 120, true);
    expect(c.level).toBe(0);
    c.down('mark', origin, origin, 'outside');
    c.up();
    until(() => !c.moving);
    expect(c.goal).toBe('jug');
    tap('jug');
    until(() => c.eye === 1);
    pull('mark', undefined, 90);
    expect(c.firstRead).toBe(250);
    expect(c.read).toBe(250);
    expect(c.reading).toBe(false);
    expect(c.pouring).toBeUndefined();
  });
  it('keeps 200 mL in the tank and 50 in the hat before the crew refills, with no second reading', () => {
    const { c, read, pull, tap, until, wait } = crew();
    read();
    pull('jug', 'tall');
    until(() => !!c.pouring?.finished);
    expect(c.water).toBeCloseTo(200);
    expect(c.pouring?.spilled).toBeCloseTo(50);
    expect(c.grams).toBe(368);
    tap('jug');
    tap('tall');
    tap('slate');
    wait(3.37);
    expect(c.returning).toBe(false);
    expect(c.pouring?.total).toBeCloseTo(250);
    expect(c.ready).toBe(false);
    until(() => c.returning);
    wait(1.55);
    expect(c.cylinder).toBeCloseTo(200);
    until(() => !c.moving);
    expect(c.grams).toBe(160);
    expect(c.cylinder).toBe(250);
    expect(c.read).toBe(250);
    pull('jug', 'low');
    wait(2.1);
    expect(c.grams).toBeGreaterThan(160);
    expect(c.grams).toBeLessThan(420);
    until(() => c.wet && !c.moving);
    expect(c.grams).toBe(420);
    expect(c.goal).toBe('bag');
  });
  it('never removes an installed prop by repeating the previous gesture', () => {
    const { c, load, tap, pull, wait } = crew();
    load();
    tap('red');
    tap('jug');
    tap('bag');
    tap('valve');
    tap('low');
    tap('door');
    tap('slate');
    expect(c.goal).toBe('press');
    expect(c.grams).toBe(450);
    expect(c.wind.volume).toBe(400);
    expect(c.air).toBe('out');
    pull('press', 'table', 22);
    wait(1);
    expect(c.air).toBe('out');
    expect(c.wind.volume).toBe(400);
    expect(c.locked).toBe(false);
    pull('press', 'table', 120, true);
    wait(0.96);
    expect(c.locked).toBe(false);
    expect(c.wind.volume).toBe(400);
    expect(c.takes).toEqual([]);
  });
  it('locks at the bottom even when the hand passes it, turns back and lifts immediately', () => {
    const { c, load, wait, tap } = crew();
    load();
    c.down('press', origin);
    for (let i = 0; i <= 8; i++) {
      c.move({ x: 25, y: origin.y + 6.528 * i }, 768);
      expect(c.wind.volume).toBe(400 - 20 * i);
      expect(c.bagGrams).toBe(30);
      expect(c.grams).toBe(450);
    }
    c.move({ x: 25, y: 450 }, 768, 'table');
    c.move({ x: 25, y: 35 }, 768);
    c.up();
    expect(c.locked).toBe(true);
    expect(c.firstPair).toEqual([
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ]);
    expect(c.ready).toBe(false);
    wait(1.42);
    tap('press');
    tap('valve');
    tap('bag');
    tap('low');
    expect(c.wind.volume).toBe(240);
    expect(c.air).toBe('in');
    expect(c.ready).toBe(true);
    tap('tare');
    tap('slate');
    expect(c.grams).toBe(450);
    expect(c.ready).toBe(false);
    expect(c.takes).toEqual([]);
    wait(4.1);
    expect(c.ready).toBe(true);
  });
  for (const fps of [4, 15, 30, 60, 120])
    it('films only after the driver visibly closes the filled van at ' + fps + ' fps', () => {
      const { c, guide, load, tap, pull, until } = crew(fps);
      load();
      pull('press', 'table', 118);
      until(() => c.ready);
      expect(c.shut).toBe(false);
      tap('slate');
      expect(c.ready).toBe(false);
      expect(c.takes).toEqual([]);
      until(() => c.gate > 0.1);
      expect(c.gate).toBeLessThan(1);
      expect(c.shooting).toBeUndefined();
      until(() => c.shut);
      expect(c.gate).toBe(1);
      until(() => c.arrived, 24);
      expect(c.takes).toEqual(['bridge']);
      expect(c.grams).toBe(450);
      expect(guide.time).toBeLessThan(60);
    });
});
