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
        c.up();
      } else {
        expect(h.part).toBe('stem');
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
    expect(c.demonstrationTarget).toBe('leaf');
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
    wait(c, 3.1);
    expect(c.demo).toBeUndefined();
    wait(c, 0.6);
    expect(c.demo?.part).toBe('leaf');
    wait(c, 3.24);
    expect(c.demo?.part).toBe('leaf');
  });
});
