import { finish } from './finish-fixture';
import { describe, expect, it } from 'vitest';
import { cups } from '../../games/elements/levels/heat';
import { Cups } from './compare';
import { type Lab, type Point } from './lab';
import { dt } from '../elements';

function play(p: Lab, t: number) {
  for (let n = 0; n < Math.round(t / dt) && !p.won; n++) p.step();
}
function use(p: Lab, from: Point, to = from) {
  expect(p.down(from)).toBe(true);
  p.move(to);
  p.up();
}

function dunk(p: Cups, i: number) {
  use(p, cups.items[i].at, cups.cup);
  expect(p.chosen).toBe(i);
  play(p, 3.2);
  expect(p.ready).toBe(true);
}
function fresh(p: Cups) {
  use(p, p.restart);
  play(p, 0.32);
  expect(p.draining).toBeGreaterThan(0.4);
  play(p, 0.44);
  expect(p.volume).toBe(120);
  expect(p.water).toBe(cups.cold);
  expect(p.canFinish).toBe(false);
}
function add(p: Cups, t = 1.62) {
  expect(p.down(cups.tap)).toBe(true);
  play(p, t);
  p.up();
}
describe('What warms the same water most?', () => {
  it('parks a first drag at the lip until the first prediction, even with no readings', () => {
    const p = new Cups(cups);
    use(p, cups.items[1].at, cups.cup);
    play(p, 6);
    expect(p.asking).toBe(true);
    expect(p.waiting).toBe(1);
    expect(p.item(1)).toEqual(p.poised);
    expect(p.water).toBe(12);
    expect(p.observedSites.size).toBe(0);
    use(p, p.question(0));
    expect(p.prediction).toBe(0);
    expect(p.chosen).toBe(1);
    play(p, 3.5);
    expect(p.canFinish).toBe(true);
    expect(p.measured.size).toBe(0);
    fresh(p);
    expect(p.prediction).toBe(0);
    dunk(p, 0);
    fresh(p);
    dunk(p, 2);
    expect(p.warmest).toBe(2);
    expect(p.prediction).toBe(0);
    fresh(p);
    dunk(p, 1);
    expect(finish(p)).toEqual([true, true, true]);
  });
  it('can drain the pending cup before the very first drop', () => {
    const p = new Cups(cups);
    use(p, cups.items[0].at, cups.cup);
    fresh(p);
    expect(p.waiting).toBe(-1);
    expect(p.asking).toBe(true);
  });
  it('snaps dial, stem and sensing tip. Sampling alone never fills an eye picture', () => {
    const p = new Cups(cups);
    for (const [i, offset] of [1, 0.5, 0].entries()) {
      const to = cups.items[i].at;
      const from = { x: p.probe.x + offset * (p.dial.x - p.probe.x), y: p.probe.y + offset * (p.dial.y - p.probe.y) };
      // A tip planted on metal leaves that metal draggable, so use
      // the dial to move the thermometer between successive objects.
      const target = { x: to.x + p.dial.x - from.x, y: to.y + p.dial.y - from.y };
      use(p, p.dial, target);
      expect(p.probe).toEqual(to);
      expect(p.reading()).toBe(p.objectHeat(i));
    }
    expect(p.measured.size).toBe(3);
    expect(p.observedSites.size).toBe(0);
    expect(p.asking).toBe(true);
    expect(p.down(cups.items[2].at)).toBe(true);
    expect(p.grip?.part).toBe(2);
    p.up(true);
    expect(p.chosen).toBe(-1);
  });
  it('cools the fine nail from frame one, including while the sensing tip rests on it', () => {
    const p = new Cups(cups);
    use(p, p.dial, cups.items[0].at);
    const start = p.reading();
    play(p, 30);
    expect(start).toBe(94);
    expect(p.reading()).toBeLessThan(start - 5);
    expect(p.reading()).toBeGreaterThan(70);
    expect(p.started).toBe(false);
    expect(p.observedSites.size).toBe(0);
  });
  it.each([0, 1, 2])('conserves heat of the cooling sample and water, item %i', (i) => {
    const p = new Cups(cups);
    play(p, 1);
    use(p, cups.items[2].at);
    const mass = p.mass(i),
      energy = 120 * p.water + mass * p.objectHeat(i);
    use(p, cups.items[i].at, cups.cup);
    expect(p.item(i)).toEqual(cups.cup);
    expect(p.observedSites.has(i)).toBe(false);
    for (let n = 0; n < 192; n++) {
      p.step();
      expect(p.water * 120 + mass * p.objectHeat(i)).toBeCloseTo(energy, 7);
    }
    expect(p.ready).toBe(true);
    expect(p.water).toBeCloseTo(energy / (120 + mass), 1);
    expect(p.trials[i]).toBe(p.result);
    if (i === 0) expect(p.result).toBeCloseTo(13, 1);
    if (i === 1) expect(finish(p)).toEqual([true, true, false]);
    else {
      expect(p.canFinish).toBe(false);
      expect(p.canRetry).toBe(true);
    }
  });
  it('explains an occupied beaker at the attempted pickup and a tap at the inlet', () => {
    const p = new Cups(cups);
    use(p, p.question(0));
    dunk(p, 0);
    const q = cups.items[1].at;
    expect(p.down(q)).toBe(false);
    expect(p.refusal).toEqual({ where: q, icon: 'cup' });
    expect(p.chosen).toBe(0);
    add(p, 0.1);
    expect(p.tapHint).toBeGreaterThan(p.age);
    expect(p.reserve).toBeLessThan(48);
    fresh(p);
    expect(p.reserve).toBe(48);
    expect(p.trials[0]).toBe(13);
  });
  it.each([true, false])(
    'can temper the smaller block without inventing a 120 ml result (water first %s)',
    (before) => {
      const p = new Cups(cups);
      use(p, p.question(2));
      if (before) add(p);
      const initial = p.objectHeat(2);
      dunk(p, 2);
      if (!before) {
        expect(p.result).toBeGreaterThan(29);
        add(p);
        play(p, 3.2);
      }
      expect(p.volume).toBe(168);
      expect(p.reserve).toBe(0);
      expect(p.observedSites.has(2)).toBe(!before);
      expect(168 * p.water + p.objectHeat(2) * 48).toBeCloseTo(168 * 12 + 48 * initial, 7);
      expect(finish(p)).toEqual([true, false, false]);
    }
  );
});
