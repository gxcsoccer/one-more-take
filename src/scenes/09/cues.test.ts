import { describe, expect, it } from 'vitest';
import { dt, tip, type Point } from '../../sim/grow';
import { larder, nightPrice } from './days';
import { warningSeconds } from './meter';
import { CloseUp } from './take';
import { previousDay } from './test-plant';

const zero = { x: 0, y: 0 };
function wait(c: CloseUp, n: number) {
  for (let i = 0; i < Math.ceil(n / dt); i++) c.update(dt, false);
}
function shutter(c: CloseUp) {
  c.down('camera', zero);
  c.up();
}
function pull(c: CloseUp, dy: number, steps = 1, dx = 0, role: 'stem' | 'kink' = 'stem') {
  c.down(role, zero);
  const a = c.grip!.anchor;
  for (let i = 1; i <= steps; i++) {
    const x = (dx * i) / steps,
      y = (dy * i) / steps;
    c.drag({ x, y }, { x: a.x + x, y: a.y + y });
  }
  c.up();
}
function reach(c: CloseUp, from: Point, ...path: Point[]) {
  c.down('root', from, 0, from);
  for (const q of path) c.drag(q, q);
  c.up();
}
function dawn(start = 4) {
  const c = new CloseUp(2, previousDay());
  wait(c, start);
  pull(c, 0, 5, -64, 'kink');
  return c;
}

describe('First gestures', () => {
  it('can follow the first three gestures to a shutter in the first minute without a short lift', () => {
    const c = new CloseUp();
    const moves: string[] = [];
    let leafAt = -1;
    while (c.active < 60 && !c.shootable) {
      const h = c.demo;
      if (!h || h.age < 1.1 || (h.part === 'root' && !h.via)) {
        wait(c, 0.1);
        continue;
      }
      moves.push(h.part);
      if (h.part === 'root') reach(c, h.from, h.via!, h.to);
      else if (h.part === 'leaf') {
        c.down('leaf', zero, c.plant.leaves[0].side, undefined, 0);
        const a = c.grip!.anchor;
        c.drag({ x: -132, y: -51 }, { x: a.x + 134, y: a.y - 52 });
        leafAt = c.active;
        c.up();
      } else {
        expect(h.part).toBe('stem');
        expect(leafAt).toBeGreaterThan(0);
        expect(c.active - leafAt - h.age).toBeLessThan(6);
        pull(c, -147, 13);
        expect(c.belowFrame).toBe(false);
      }
      wait(c, 0.67);
    }
    expect(moves).toEqual(['root', 'leaf', 'stem']);
    expect(c.shootable).toBe(true);
    shutter(c);
    expect(c.photo).toBeLessThan(60);
  });
  it('replays the price and a sustained leaf swipe after each short pull', () => {
    const c = new CloseUp();
    wait(c, 5);
    for (let i = 0; i < 3; i++) {
      pull(c, -90);
      expect(c.belowFrame).toBe(true);
      expect(c.pointAt).toBe('seeds');
      wait(c, 1.23);
      expect(c.demo?.part).toBe('leaf');
      wait(c, 3.11);
      expect(c.demo?.part).toBe('leaf');
    }
  });
  it('shows a way round the stone within eight seconds from the actual blocked tip', () => {
    const c = new CloseUp(),
      p = c.plant;
    wait(c, 5);
    reach(c, tip(p.roots[0].path), p.water[2]);
    expect(c.bump?.kind).toBe('stone');
    wait(c, 6.64);
    const cue = c.demo!;
    expect(cue.part).toBe('root');
    expect(cue.from).toBe(tip(p.roots[0].path));
    reach(c, cue.from, cue.via!, cue.to);
    expect(c.needsWater).toBe(false);
    expect(p.water.some((w) => w.contact && w.stock)).toBe(true);
  });
});

describe('Aiming by moonlight', () => {
  it.each([1, 17, 52])('answers the early shutter at %ss with the moving sun for a full three seconds', (time) => {
    const c = new CloseUp(2, previousDay());
    wait(c, time);
    shutter(c);
    for (let i = 0; i < 34; i++) {
      expect(c.showRail).toBe(true);
      expect(c.pointAt).toBe('sun');
      expect(c.demo).toBeUndefined();
      expect(c.preview).toBe(0);
      expect(c.photo).toBeUndefined();
      wait(c, 0.1);
    }
    wait(c, 1);
    expect(c.showRail).toBe(false);
  });
  it('places a paid seed in each socket only on arrival and starts the print before the flash', () => {
    const c = dawn();
    wait(c, 60);
    pull(c, -234);
    c.plant.store = nightPrice;
    shutter(c);
    const n = c.night!;
    expect(n.litSockets).toBe(0);
    for (let i = 0; i < nightPrice; i++) {
      wait(c, i ? 1.74 : 1.14);
      expect(n.arriving).toMatchObject({ slot: i, source: nightPrice - i - 1 });
      expect(n.litSockets).toBe(i);
      expect(c.plant.store).toBe(nightPrice - i - 1);
      expect(c.pointAt).toBeUndefined();
      expect(c.demo).toBeUndefined();
      expect(n.paper).toBe(0);
      wait(c, 1.25);
      expect(n.arriving).toBeUndefined();
      expect(n.litSockets).toBe(i + 1);
      expect(c.photo).toBeUndefined();
      expect(n.paper > 0).toBe(i === nightPrice - 1);
    }
    wait(c, 0.8);
    expect(n.paper).toBe(1);
    expect(c.photo).toBeDefined();
  });
  it('shows four sockets at dawn and fills them with real food from the lit blades', () => {
    const c = new CloseUp(2, previousDay());
    const p = c.plant;
    expect(c.flowerGoal).toMatchObject({ filled: 0, ready: false, warning: false });
    wait(c, 4);
    pull(c, 0, 5, -64, 'kink');
    wait(c, 6);
    const shown = new Set<number>();
    let litAtDusk = false;
    function observeDusk() {
      const goal = c.flowerGoal!;
      if (goal.dusk && goal.moonLit && !goal.warning && goal.filled === 4) litAtDusk = true;
    }
    for (let stroke = 0; stroke < 3; stroke++) {
      const before = p.store;
      const filled = c.flowerGoal!.filled;
      c.down('leaf', zero, p.leaves[0].side, undefined, 0);
      const anchor = c.grip!.anchor;
      c.drag({ x: -132, y: -51 }, { x: anchor.x + 132, y: anchor.y - 51 });
      c.up();
      expect(p.store).toBeLessThanOrEqual(before);
      let flights = 0;
      for (let i = 0; i < 60; i++) {
        shown.add(c.flowerGoal!.filled);
        observeDusk();
        if (p.gold.some((g) => g.leaf.wet && g.leaf.lit)) flights++;
        wait(c, 0.1);
      }
      expect(flights).toBeGreaterThan(0);
      expect(c.flowerGoal!.filled).toBeGreaterThan(filled);
    }
    expect([...shown]).toEqual([0, 1, 2, 3, 4]);
    expect(p.store).toBe(larder);
    for (let i = 0; i < 180 && !c.night!.moonUp; i++) {
      observeDusk();
      wait(c, dt);
    }
    expect(litAtDusk).toBe(true);
    expect(c.night!.moonUp).toBe(true);
    expect(c.flowerGoal).toMatchObject({ filled: 4, ready: true, dusk: false, warning: false });
    pull(c, -236);
    expect(c.tally!.filled).toBe(nightPrice);
    expect(c.covered).toBe(false);
    shutter(c);
    expect(c.flowerGoal).toBeUndefined();
  });
  it.each([false, true])(
    'brings the moon up in two to three seconds after filling the last socket, early lift %s',
    (early) => {
      const c = dawn();
      const n = c.night!;
      while (!c.flowerGoal!.ready && c.time < 60) wait(c, dt);
      expect(c.flowerGoal!.filled).toBe(4);
      expect(n.clock).toBeCloseTo(n.rig);
      expect(n.clock).toBeLessThan(55);
      const full = n.rig;
      wait(c, 0.5);
      expect(n.clock).toBeGreaterThan(n.rig + 1);
      const paused = n.clock;
      c.down('duck', zero);
      wait(c, 4);
      expect(n.clock).toBe(paused);
      c.up();
      if (early) {
        pull(c, -275, 8, 60);
        expect(c.flowerGoal!.filled).toBe(4);
      }
      while (!n.moonUp && n.rig - full < 3) wait(c, dt);
      expect(n.moonUp).toBe(true);
      expect(n.rig - full).toBeGreaterThanOrEqual(2);
      expect(n.rig - full).toBeLessThanOrEqual(3);
      if (!early) {
        expect(c.demo?.part).toBe('stem');
        pull(c, -234);
      }
      expect(c.tally?.filled).toBe(4);
      expect(c.shootable).toBe(true);
      shutter(c);
      wait(c, 11.92);
      expect(c.photo).toBeUndefined();
      wait(c, 0.12);
      expect(c.photo).toBeDefined();
      expect(n.litSockets).toBe(4);
    }
  );
  it.each([2, 4, 6, 8])('keeps every lit socket when the first leaf stroke comes at %i seeds', (food) => {
    const c = dawn();
    const p = c.plant;
    while (p.store < food && c.time < 60) wait(c, dt);
    expect(p.store).toBe(food);
    expect(c.night!.afterDark).toBe(false);
    const before = c.flowerGoal!.filled;
    const blade = p.leaves[0];
    const length = blade.length;
    c.down('leaf', zero, blade.side, undefined, 0);
    const a = c.grip!.anchor;
    c.drag({ x: -132, y: -51 }, { x: a.x + 132, y: a.y - 51 });
    c.up();
    expect(c.flowerGoal!.filled).toBeGreaterThanOrEqual(before);
    if (food < larder) {
      expect(p.leaves).toHaveLength(3);
      expect(p.store).toBe(food - 0.5);
      return;
    }
    expect(before).toBe(nightPrice);
    expect(p.leaves).toHaveLength(2);
    expect(blade.length).not.toBe(length);
    expect(p.store).toBe(food);
    wait(c, 7);
    pull(c, -236);
    expect(c.shootable).toBe(true);
    expect(c.covered).toBe(false);
    expect(c.tally!.filled).toBe(nightPrice);
    shutter(c);
    wait(c, 13);
    expect(c.photo).toBeDefined();
  });
  it('shows the falling sun during a short dusk and never suggests dragging towards a dark lamp', () => {
    const c = dawn(30);
    wait(c, 25);
    expect(c.flowerGoal).toMatchObject({ ready: false, dusk: true, warning: true });
    expect(c.pointAt).toBe('sun');
    expect(c.demo).toBeUndefined();
    wait(c, 6.6);
    expect(c.flowerGoal?.warning).toBe(false);
    expect(c.demonstrationTarget).toBe('stem');
    pull(c, -243);
    expect(c.covered).toBe(true);
    expect(c.tally!.filled).toBeLessThan(4);
    const clipped = new CloseUp(2, previousDay());
    wait(clipped, 62);
    expect(clipped.flowerGoal!.filled).toBe(0);
    for (let i = 0; i < 96; i++) {
      expect(clipped.demo?.part).toBe('slate');
      wait(clipped, 1);
    }
  });
  it('only promises a full set when enough food will remain after the last stretch of stem', () => {
    const c = dawn();
    wait(c, 62);
    for (const food of [4, 5.99, 6.5, 7, 7.89]) {
      c.plant.store = food;
      expect(c.flowerGoal!.ready).toBe(false);
    }
    c.plant.store = 8;
    expect(c.flowerGoal!.ready).toBe(true);
    pull(c, -254);
    expect(c.plant.store).toBeGreaterThanOrEqual(4);
    expect(c.flowerGoal!.ready).toBe(true);
    c.plant.store = 3.999;
    expect(c.flowerGoal!.filled).toBe(3);
  });
  it('points only to the leaf while storing, never up before moonrise', () => {
    const c = dawn();
    const hints = new Set<string>();
    while (!c.night!.moonUp) {
      wait(c, 0.1);
      if (c.night!.moonUp) break;
      if (c.demo) hints.add(c.demo.part);
      if (c.pointAt) hints.add(c.pointAt);
      if (c.plant.store >= larder) expect(c.demo).toBeUndefined();
    }
    expect(hints.has('leaf')).toBe(true);
    expect([...hints].filter((h) => !['leaf', 'sun', 'moon'].includes(h))).toEqual([]);
    expect(c.pointAt).toBe('frame');
    expect(c.demonstrationTarget).toBe('stem');
    c.plant.store = nightPrice - 0.001;
    expect(c.pointAt).toBe('seeds');
    expect(c.stranded).toBe(true);
    expect(c.demonstrationTarget).toBe('slate');
  });
  it.each([1, 4, 11, 31])('can follow the moonrise hint in one long diagonal stroke with %i samples', (steps) => {
    const c = dawn();
    wait(c, 60);
    expect(c.plant.store).toBe(larder);
    shutter(c);
    wait(c, 0.72);
    expect(c.preview).toBe(1);
    expect(c.hungryPreview).toBe(false);
    wait(c, 3.07);
    expect(c.preview).toBe(1);
    pull(c, -284, steps, 91);
    expect(c.shootable).toBe(true);
    expect(c.tally?.filled).toBe(4);
    expect(c.covered).toBe(false);
    const food = c.plant.store;
    expect(food).toBeGreaterThanOrEqual(4);
    pull(c, -150);
    expect(c.plant.store).toBe(food);
    shutter(c);
    wait(c, 12.1);
    expect(c.photo).toBeDefined();
    expect(c.plant.store).toBeCloseTo(food - 4);
    expect(c.receipt).toBeUndefined();
  });
  it.each([0, 1.2, 2.99, 3.999, 4])('compares %f seeds with the actual exposure, even after a slow print', (food) => {
    const c = dawn();
    wait(c, 60);
    pull(c, -234);
    c.plant.store = food;
    wait(c, 0.1);
    const short = food < nightPrice;
    expect(c.covered).toBe(short);
    if (short) {
      shutter(c);
      expect(c.night!.staging).toBe(false);
      wait(c, warningSeconds - 0.27);
      expect(c.covered).toBe(true);
      wait(c, 0.33);
    }
    expect(c.covered).toBe(false);
    shutter(c);
    expect(c.night!.staging).toBe(true);
    wait(c, 18);
    expect(c.night!.missed).toBe(short);
    expect(c.night!.litSockets).toBe(Math.floor(food));
    expect(c.night!.paper).toBe(short ? 0 : 1);
    expect(c.receipt).toBeUndefined();
    expect(c.demo).toBeUndefined();
    c.night!.meter.developed(c);
    if (!short) {
      expect(c.photo).toBeDefined();
      expect(c.receipt).toBeUndefined();
      return;
    }
    expect(c.receipt?.filled).toBe(Math.floor(food));
    wait(c, 1.05);
    c.night!.meter.developed(c);
    expect(c.receipt?.shown).toBe(Math.floor(food));
    wait(c, 1.87);
    expect(c.demo).toBeUndefined();
    expect(c.receipt?.retry).toBe(false);
    wait(c, 0.12);
    expect(c.demo?.part).toBe('slate');
    for (let i = 0; i < 181; i++) {
      if (i === 1 || i === 65) {
        c.down('leaf', zero);
        c.drag({ x: -108, y: -25 }, { x: -140, y: -95 });
        c.up();
      }
      if (i === 79) shutter(c);
      wait(c, 0.5);
      expect(c.demo?.part).toBe('slate');
      expect(c.pointAt).toBeUndefined();
      expect(c.preview).toBe(0);
      expect(c.receipt?.filled).toEqual(Math.floor(food));
    }
  });
});
