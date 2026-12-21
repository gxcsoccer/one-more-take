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

function fire(p: Sources, i: number, seconds = 18) {
  expect(p.down(sources.heaters[i])).toBe(true);
  play(p, seconds);
  p.up();
  p.step();
}
describe('Two identical ice blocks', () => {
  it('heats neither stand until a source is held, even after wrapping', () => {
    const p = new Sources(sources);
    play(p, 12);
    expect(p.melted[0]).toBeGreaterThan(0);
    expect(p.melted[0]).toBeCloseTo(p.melted[1], 8);
    expect(p.melted[0]).toBeLessThan(0.02);
    p.down(sources.foil);
    p.move(sources.blocks[0]);
    play(p, 0.4);
    p.up(true);
    expect(p.wrapped).toBe(-1);
    use(p, sources.blanket, sources.blocks[0]);
    expect(p.wrapped).toBe(0);
    play(p, 0.5);
    expect(p.sleeves[0].material[p.sleeves[0].at(0, 17)]).toBe(M.Blanket);
    expect(p.temperature).toBe(ambient);
    expect(p.started).toBe(false);
    expect(p.observation).toEqual([0, 2]);
  });
  it.each([0, 1])('both stands respond to source %i and lose it on release or leaving the control', (i) => {
    const p = new Sources(sources);
    p.down(sources.heaters[i]);
    play(p, 0.15);
    const rising = p.temperature;
    expect(rising).toBeGreaterThan(ambient);
    expect(p.observation).toEqual([0, 2]);
    play(p, 0.82);
    expect(p.temperature).toBeGreaterThan(rising);
    expect(p.temperature).toBe(sources.heaters[i].temp);
    expect(p.melted[0]).toBeCloseTo(p.melted[1], 8);
    expect(p.melted[0]).toBeGreaterThan(0.02);
    p.move(sources.blocks[0]);
    play(p, 0.25);
    expect(p.temperature).toBe(ambient);
    p.up(true);
    expect([...p.observedSites]).toEqual([i]);
    expect(p.won).toBeUndefined();
  });
  it.each([0, 1])('insulates the left while heating with only source %i, without the comparison', (i) => {
    const p = new Sources(sources);
    use(p, sources.blanket, sources.blocks[0]);
    fire(p, i);
    expect(p.won?.stars).toEqual([true, true, false]);
    expect(p.retained).toBeGreaterThan(83);
    expect(p.melted[1]).toBe(1);
    expect(p.sample(0)).toBe(0);
    expect(p.sample(1)).toBeGreaterThan(0);
    for (const f of p.sleeves) {
      let amount = 0;
      for (let n = 0; n < f.size; n++)
        if (f.material[n] === M.Ice || f.material[n] === M.Water) amount += f.amount[n];
      expect(amount).toBe(256);
    }
  });
  it.each([1.1, 2.5])('grades the saved ice after %fs of bare sunlight, independently of comparing', (t) => {
    const p = new Sources(sources);
    fire(p, 0, t);
    use(p, sources.blanket, sources.blocks[0]);
    fire(p, 1);
    expect(p.won?.stars).toEqual([true, t < 2, true]);
    expect(p.comparison[0] >= 75).toBe(t < 2);
    expect(p.interfaceAt(1, 6)).toBe(sources.blocks[1].y - 68);
    expect(p.interfaceAt(0, 6)).toBeCloseTo(sources.blocks[0].y + 68 - 136 * p.melted[0]);
  });
  it('conductive foil, no wrap or protecting the wrong side all cost the left block', () => {
    for (const trial of [0, 1, 2]) {
      const p = new Sources(sources);
      if (trial !== 2) use(p, trial === 0 ? sources.foil : sources.blanket, sources.blocks[trial]);
      fire(p, 1);
      expect(p.won).toBeUndefined();
      expect(p.failed).toBe(true);
      expect(p.retained).toBe(0);
      use(p, p.restart);
      expect(p.wrapped).toBe(-1);
      expect(p.melted).toEqual([0, 0]);
      use(p, sources.blanket, sources.blocks[0]);
      fire(p, 0);
      expect(p.won?.stars).toEqual([true, true, true]);
    }
  });
  it('changes the wrap without replacing the sample or erasing stored heat', () => {
    const p = new Sources(sources);
    use(p, sources.foil, sources.blocks[0]);
    fire(p, 0, 0.9);
    const f = p.sleeves[0],
      metal = f.at(3, 17);
    const e = f.energy[metal],
      liquid = p.melted[0];
    use(p, sources.blanket, sources.blocks[0]);
    expect(f.material[metal]).toBe(M.Blanket);
    use(p, sources.foil, sources.blocks[0]);
    expect(f.energy[metal]).toBe(e);
    expect(p.melted[0]).toBe(liquid);
    use(p, sources.blanket, sources.blocks[0]);
    fire(p, 1);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('leaves fully melted samples in place for twelve minutes until a deliberate replay', () => {
    const p = new Sources(sources);
    for (const f of p.sleeves) f.fill({ x: 0, y: 0, w: 16, h: 16 }, M.Water, ambient);
    play(p, 720);
    expect(p.melted).toEqual([1, 1]);
    expect(p.won).toBeUndefined();
    expect(p.down(sources.blanket)).toBe(false);
    expect(p.melted).toEqual([1, 1]);
    expect(p.refusal?.icon).toBe('replay');
    use(p, p.restart);
    expect(p.failed).toBe(false);
  });
});
function measure(p: Cups, i: number) {
  const at = cups.items[i].at;
  use(p, p.dial, { x: at.x + p.dial.x - p.probe.x, y: at.y + p.dial.y - p.probe.y });
  expect(p.reading()).toBe(cups.items[i].temp);
}
function dunk(p: Cups, i: number) {
  use(p, cups.items[i].at, cups.cup);
  expect(p.chosen).toBe(i);
  play(p, 2.9);
  expect(p.ready).toBe(true);
}
function add(p: Cups, t = 1.6) {
  expect(p.down(cups.tap)).toBe(true);
  play(p, t);
  p.up();
}
describe('One measured sample', () => {
  it('keeps the object choices sealed until measured and ignores a passing tip', () => {
    const p = new Cups(cups);
    expect(p.down(cups.items[0].at)).toBe(false);
    expect(p.refusal?.icon).toBe('probe');
    expect(p.chosen).toBe(-1);
    p.down(p.probe);
    p.move(cups.items[0].at);
    p.move(cups.items[2].at);
    p.up(true);
    expect(p.observedSites.size).toBe(0);
    expect(p.down(cups.items[0].at)).toBe(false);
    measure(p, 1);
    expect([...p.observedSites]).toEqual([1]);
    expect(p.down(cups.items[1].at)).toBe(true);
    expect(p.grip?.part).toBe(1);
    p.move(cups.cup);
    p.up(true);
    expect(p.chosen).toBe(-1);
  });
  it.each([0, 1, 2])('conserves heat for item %i and keeps the reading while the water settles', (i) => {
    const p = new Cups(cups),
      a = cups.items[i],
      mass = a.w * a.h;
    measure(p, i);
    expect(p.water).toBe(cups.cold);
    use(p, a.at, cups.cup);
    expect(p.item(i)).toEqual(cups.cup);
    const energy = cups.cold * 120 + mass * a.temp;
    for (let n = 0; n < 180; n++) {
      p.step();
      expect(p.water * 120 + mass * p.objectHeat(i)).toBeCloseTo(energy, 7);
    }
    expect(p.ready).toBe(true);
    expect(p.water).toBeCloseTo(energy / (mass + 120), 0);
    if (i === 1) expect(p.won?.stars).toEqual([true, true, false]);
    else {
      expect(p.won).toBeUndefined();
      expect(p.canRetry).toBe(true);
      expect(p.result < cups.mark[0]).toBe(i === 0);
      expect(p.result > cups.mark[1]).toBe(i === 2);
    }
  });
  it('shows the shortfall, drains on demand and protects the whole supply on the winning attempt', () => {
    const p = new Cups(cups);
    measure(p, 0);
    measure(p, 2);
    measure(p, 1);
    add(p, 0.8);
    dunk(p, 0);
    expect(p.reserve).toBeLessThan(24);
    expect(p.won).toBeUndefined();
    use(p, p.restart);
    play(p, 0.32);
    expect(p.draining).toBeGreaterThan(0.4);
    play(p, 0.44);
    expect(p.volume).toBe(120);
    expect(p.water).toBe(cups.cold);
    dunk(p, 1);
    expect(p.comparison).toEqual([48, 24]);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it.each([true, false])('can temper the smaller block with the reserve (water first %s)', (before) => {
    const p = new Cups(cups);
    for (const i of [0, 1, 2]) measure(p, i);
    if (before) add(p);
    dunk(p, 2);
    if (!before) {
      expect(p.result).toBeGreaterThan(29);
      expect(p.won).toBeUndefined();
      add(p);
      play(p, 2.7);
    }
    expect(p.volume).toBe(168);
    expect(p.reserve).toBe(0);
    expect(p.water * 168 + p.objectHeat(2) * 48).toBeCloseTo(168 * 12 + 48 * 87, 7);
    expect(p.won?.stars).toEqual([true, false, true]);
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
