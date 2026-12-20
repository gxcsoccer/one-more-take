import { describe, expect, it } from 'vitest';
import { sources, cups, mixLevel } from '../../games/elements/levels/heat';
import { Sources, Cups, Mixing } from './compare';
import { type Lab, type Point } from './lab';
import { dt, M } from '../elements';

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
    expect(p.melted[0]).toBeGreaterThan(0.01);
    expect(p.melted[0]).toBeCloseTo(p.melted[1], 8);
    expect(p.melted[0]).toBeLessThan(0.06);
    expect(p.won).toBeUndefined();
    p.down(sources.blanket);
    p.move(sources.blocks[0]);
    play(p, 6);
    p.up(true);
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
    for (const q of p.probeSites) use(p, p.dial, { x: p.dial.x + q.x - p.probe.x, y: p.dial.y + q.y - p.probe.y });
    expect(p.melted[j]).toBeLessThan(p.melted[1 - j]);
    play(p, 15);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.elapsed).toBeGreaterThan(10);
    expect(p.elapsed).toBeLessThan(14);
    expect(p.melted[j]).toBeLessThan(0.25);
    expect(p.melted[1 - j]).toBe(1);
    for (const f of p.sleeves) {
      let amount = 0;
      for (let i = 0; i < f.size; i++)
        if (f.material[i] === M.Ice || f.material[i] === M.Water) amount += f.amount[i];
      expect(amount).toBe(256);
    }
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
  it.each([0, 1])('has the same equilibrium even with swapped cups, nail in %i', (j) => {
    const p = new Cups(cups);
    use(p, cups.items[0].at, cups.cups[j]);
    play(p, 4);
    expect(p.won).toBeUndefined();
    use(p, cups.items[1].at, cups.cups[j]);
    expect(p.tried.size).toBe(1);
    use(p, cups.items[1].at, cups.cups[1 - j]);
    play(p, 5);
    for (const [i, item] of cups.items.entries()) {
      const mass = item.w * item.h;
      const final = (120 * cups.cold + mass * item.temp) / (120 + mass);
      expect(p.water(p.slots.indexOf(i))).toBeCloseTo(final, 2);
      expect(p.objectHeat(i)).toBeCloseTo(final, 1);
    }
    expect(p.water(j)).toBeLessThan(p.water(1 - j));
    expect(p.won?.stars).toEqual([true, true, true]);
  });
});

describe('Two equal tanks', () => {
  it.each([0, 1, 2])('conserves heat with feed %i and only awards the marked temperature', (i) => {
    const p = new Mixing(mixLevel);
    const feed = mixLevel.feeds[i];
    use(p, feed.valve);
    play(p, 15);
    expect(p.water(0) + p.water(1)).toBeCloseTo(feed.temp + mixLevel.cold, 9);
    expect(p.gap).toBeLessThan(0.5);
    expect(!!p.won).toBe(i === 1);
    expect(p.bonus).toBe(false);
  });
  it('can stop the exchange and compare another source without resetting', () => {
    const p = new Mixing(mixLevel),
      gate = { x: 426.5, y: 516 };
    use(p, mixLevel.feeds[2].valve);
    play(p, 1.6);
    use(p, gate);
    const gap = p.gap;
    play(p, 3);
    expect(p.gap).toEqual(gap);
    use(p, gate);
    play(p, 2);
    expect(p.gap).toBeLessThan(gap);
    use(p, mixLevel.feeds[1].valve);
    play(p, 11);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.runs[0][0]).toBe(58);
    expect(p.runs[1][0]).toBe(10);
  });
});
