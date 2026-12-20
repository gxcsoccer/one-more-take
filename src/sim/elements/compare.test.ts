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

describe('Heat sources and insulators', () => {
  function contact(index: number, wrapped = false) {
    const p = new Sources(sources);
    if (wrapped) use(p, sources.blanket);
    use(p, sources.home, { x: sources.stations[index].x, y: 399 });
    return p;
  }
  it('melts fastest on flame, then plate, then sun, and cannot use the finite mirror as a heater', () => {
    const labs = sources.stations.map((_, i) => contact(i));
    for (const p of labs) play(p, 25);
    const [flame, plate, sun, mirror] = labs;
    expect(flame.elapsed).toBeLessThan(plate.elapsed);
    expect(plate.elapsed).toBeLessThan(sun.elapsed);
    expect(sun.won?.stars).toEqual([true, false, true]);
    expect(mirror.melted).toBeLessThan(0.1);
    expect(mirror.field.temperature[mirror.field.at(0, 17)]).toBeLessThan(20);
    for (const p of labs) {
      const f = p.field;
      let amount = 0;
      for (let j = 0; j < 256; j++) if (f.material[j] === M.Ice || f.material[j] === M.Water) amount += f.amount[j];
      expect(amount).toBe(256);
    }
  });
  it('reduces the rate while wrapped, keeps the sample across moves and disengages on tap', () => {
    const p = contact(0, true);
    play(p, 11);
    expect(p.melted).toBeGreaterThan(0);
    expect(p.melted).toBeLessThan(0.25);
    const before = p.melted;
    use(p, p.ice, { x: 309, y: 399 });
    expect(p.melted).toBe(before);
    use(p, p.ice);
    expect(p.wrapped).toBe(false);
    play(p, 14);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.probe.y).toBeGreaterThan(460);
    expect(p.runs.every((a) => a.length > 1)).toBe(true);
  });
  it('keeps positive readings below the visible ice edge as the sample melts', () => {
    for (const wrapped of [false, true]) {
      const p = contact(0, wrapped);
      let warmWithIce = false;
      for (let k = 0; k < 1400 && !p.won; k++) {
        if (k === 135 && wrapped) use(p, sources.blanket);
        p.step();
        const col = Math.floor(8 + (p.probe.x - p.ice.x) / p.pitch);
        const line = p.interfaceAt(col);
        if (p.reading() > 0 && p.melted < 1) {
          expect(p.probe.y).toBeGreaterThanOrEqual(line);
          warmWithIce = true;
        }
        if (p.probe.y < line) expect(p.reading()).toBeLessThanOrEqual(0);
      }
      expect(warmWithIce).toBe(true);
    }
  });
  it('leaves a deliberately placed probe where the player put it', () => {
    const p = new Sources(sources);
    use(p, p.dial, { x: p.dial.x + 201, y: p.dial.y + 270 });
    const q = { ...p.probe };
    use(p, p.ice, { x: 118, y: 399 });
    play(p, 2);
    expect(p.probe).toEqual(q);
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
