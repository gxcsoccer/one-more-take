import { describe, expect, it } from 'vitest';
import { sources, cups, mixLevel } from '../../games/elements/levels/heat';
import { Sources, Cups, Mixing } from './compare';
import { type Lab, type Point } from './lab';
import { dt, M, ambient } from '../elements';

function play(p: Lab, t: number) {
  for (let n = 0; n < Math.round(t / dt) && !p.won; n++) p.step();
}
function use(p: Lab, from: Point, to = from) {
  expect(p.down(from)).toBe(true);
  p.move(to);
  p.up();
}

describe('Two identical ice blocks', () => {
  it('sits at room temperature, drips slowly and heats neither plate until a blanket is placed', () => {
    const p = new Sources(sources);
    play(p, 15);
    expect(p.started).toBe(false);
    expect(p.melted[0]).toBeGreaterThan(0);
    expect(p.melted[0]).toBeCloseTo(p.melted[1], 8);
    expect(p.melted[0]).toBeLessThan(0.01);
    const before = p.melted[0];
    expect(p.won).toBeUndefined();
    p.down(sources.blanket);
    p.move(sources.blocks[0]);
    play(p, 6);
    p.up(true);
    expect(p.melted[0]).toBeGreaterThan(before);
    expect(p.wrapped).toBe(-1);
    expect(p.melted[0]).toBeCloseTo(p.melted[1], 8);
  });
  it.each([0, 1])('heats both plates together and preserves the ice in sleeve %i', (j) => {
    const p = new Sources(sources);
    use(p, sources.blanket, sources.blocks[j]);
    expect(p.wrapped).toBe(j);
    for (let i = 0; i < 2; i++) {
      const f = p.sleeves[i],
        x = 0;
      expect(f.material[f.at(x, 16)]).toBe(M.Glass);
      if (i === j) expect(f.material[f.at(x, 17)]).toBe(M.Blanket);
      const k = f.at(x, 17 + Number(i === j));
      expect(f.material[k]).toBe(M.Plate);
      expect(f.temperature[k]).toBe(sources.temp);
    }
    play(p, 4);
    for (const q of p.probeSites.slice(0, 2))
      use(p, p.dial, { x: p.dial.x + q.x - p.probe.x, y: p.dial.y + q.y - p.probe.y });
    expect(p.observation[0]).toBeLessThan(2);
    play(p, 4.5);
    for (const q of p.probeSites.slice(0, 2))
      use(p, p.dial, { x: p.dial.x + q.x - p.probe.x, y: p.dial.y + q.y - p.probe.y });
    expect(p.observation).toEqual([2, 2]);
    expect(p.melted[j]).toBeLessThan(p.melted[1 - j]);
    play(p, 15);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.won?.at).toBeGreaterThan(10);
    expect(p.won?.at).toBeLessThan(14);
    expect(p.melted[j]).toBeLessThan(0.25);
    expect(p.melted[1 - j]).toBe(1);
    for (const f of p.sleeves) {
      let amount = 0;
      for (let i = 0; i < f.size; i++)
        if (f.material[i] === M.Ice || f.material[i] === M.Water) amount += f.amount[i];
      expect(amount).toBe(256);
    }
  });
  it('finishes a foil trial below the insulation line while still allowing meaningful observations', () => {
    const p = new Sources(sources);
    use(p, sources.foil, sources.blocks[1]);
    play(p, 1);
    for (const q of [p.probeSites[0], p.probeSites[2]])
      use(p, p.dial, { x: p.dial.x + q.x - p.probe.x, y: p.dial.y + q.y - p.probe.y });
    play(p, 15);
    expect(p.won?.stars).toEqual([true, false, true]);
    expect(p.melted[1]).toBeGreaterThan(0.95);
    expect(p.comparison[0]).toBeLessThan(75);
  });
  it('leaves melted samples in place until a deliberate replay', () => {
    const p = new Sources(sources);
    for (const f of p.sleeves) f.fill({ x: 0, y: 0, w: 16, h: 16 }, M.Water, ambient);
    play(p, 720);
    expect(p.melted).toEqual([1, 1]);
    use(p, sources.blanket, sources.blocks[1]);
    expect(p.wrapped).toBe(-1);
    expect(p.melted).toEqual([1, 1]);
    expect(p.refusal?.icon).toBe('replay');
  });
  it('reads the phase exactly at the visible tip and never relocates a hand-placed probe', () => {
    const p = new Sources(sources);
    use(p, sources.blanket, sources.blocks[1]);
    const q = p.probeSites[0];
    use(p, p.dial, { x: p.dial.x + q.x - p.probe.x, y: p.dial.y + q.y - p.probe.y });
    let warm = false;
    while (!p.won && p.age < 20) {
      p.step();
      const line = p.interfaceAt(0, 8);
      if (p.reading() > 0 && p.melted[0] < 1) {
        expect(q.y).toBeGreaterThanOrEqual(line);
        warm = true;
      }
      if (q.y < line) expect(p.reading()).toBeLessThanOrEqual(0);
    }
    expect(p.probe).toEqual(q);
    expect(warm).toBe(true);
    expect(p.won?.stars).toEqual([true, true, false]);
  });
});

describe('A hotter object can transfer less energy', () => {
  it.each([
    [0, 1, 2],
    [1, 0, 2],
    [2, 1, 0],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
  ])('asks the child to choose, in order %i %i %i', (...order) => {
    const p = new Cups(cups);
    for (const [i, item] of cups.items.entries()) {
      if (i) {
        use(p, item.at, cups.cups[order[0]]);
        expect(p.tried.size).toBe(i);
      }
      use(p, item.at, cups.cups[order[i]]);
    }
    use(p, cups.cups[order[1]]);
    expect(p.chosen).toBe(-1);
    play(p, 5);
    expect(p.ready).toBe(true);
    for (const [i, item] of cups.items.entries()) {
      const mass = item.w * item.h;
      const final = (120 * cups.cold + mass * item.temp) / (120 + mass);
      expect(p.water(order[i])).toBeCloseTo(final, 2);
      expect(p.objectHeat(i)).toBeCloseTo(final, 1);
    }
    expect(p.water(order[0])).toBeLessThan(p.water(order[1]));
    expect(p.water(order[2])).toBeGreaterThan(cups.mark[1]);
    expect(p.won).toBeUndefined();
    for (const q of p.gauges) use(p, q);
    use(p, cups.cups[order[1]]);
    play(p, 0.1);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('keeps the evidence after a wrong choice and distinguishes looking at the dials from guessing', () => {
    const p = new Cups(cups);
    cups.items.forEach((a, i) => use(p, a.at, cups.cups[i]));
    play(p, 5);
    use(p, cups.cups[0]);
    play(p, 3);
    expect(p.chosen).toBe(0);
    expect(p.won).toBeUndefined();
    expect(p.water(1)).toBeCloseTo(26.82, 1);
    use(p, cups.cups[1]);
    play(p, 0.1);
    expect(p.won?.stars).toEqual([true, false, false]);
  });
});

describe('Two equal tanks', () => {
  it.each([0, 1, 2])('keeps the gate closed after pouring feed %i, then conserves energy through the join', (i) => {
    const p = new Mixing(mixLevel);
    const initial = mixLevel.feeds[i].temp;
    use(p, mixLevel.feeds[i].valve);
    play(p, 0.4);
    use(p, mixLevel.join);
    play(p, 12);
    expect(p.joined).toBe(false);
    expect(p.water(0)).toBe(initial);
    expect(p.water(1)).toBe(mixLevel.cold);
    for (const dial of p.gauges) use(p, dial);
    expect(p.observation).toEqual([0, 2]);
    use(p, mixLevel.join);
    play(p, 0.61);
    for (const dial of p.gauges) use(p, dial);
    let gap = p.gap;
    for (let j = 0; j < 401 && !p.finished; j++) {
      if (j === 65) use(p, mixLevel.join);
      p.step();
      expect(p.water(0) + p.water(1)).toBeCloseTo(initial + mixLevel.cold, 9);
      expect(p.gap).toBeLessThanOrEqual(gap + 1e-9);
      gap = p.gap;
    }
    expect(p.gap).toBeLessThan(0.45);
    expect(!!p.won).toBe(i === 1);
    if (i === 1) expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('lets an incorrect batch settle and drains it before a fresh pair', () => {
    const p = new Mixing(mixLevel);
    use(p, mixLevel.feeds[2].valve);
    play(p, 1.6);
    use(p, mixLevel.join);
    play(p, 2);
    use(p, mixLevel.feeds[1].valve);
    expect(p.active).toBe(2);
    play(p, 4);
    expect(p.won).toBeUndefined();
    const before = p.water(0);
    use(p, mixLevel.feeds[1].valve);
    expect(p.water(0)).toBe(before);
    play(p, 0.23);
    expect(p.draining).toBeGreaterThan(0.5);
    play(p, 2);
    expect(p.water(0)).toBe(58);
    expect(p.water(1)).toBe(10);
    expect(p.joined).toBe(false);
    use(p, mixLevel.join);
    play(p, 0.75);
    for (const dial of p.gauges) use(p, dial);
    play(p, 7);
    expect(p.won?.stars).toEqual([true, false, true]);
  });
});
