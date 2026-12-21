import { guidanceClock } from '../../kit/guidance';
import { soil } from './space';
import { previousDay } from './test-plant';
import { describe, expect, it } from 'vitest';
import { dt, tip, wetHeight, night, type Point } from '../../sim/grow';
import { MatchCut, fromNegative } from './comparison';
import { daylight, larder, moonFrame, nightPrice, pinch } from './days';
import { CloseUp, faceTip, inSun, portrait } from './take';
import { cutting } from './continuity';
import { checkpoint, fresh } from './progress';

const zero = { x: 0, y: 0 };
function tap(c: CloseUp, role: 'camera' | 'card' | 'sun' | 'kink' | 'leaf', side = 0) {
  c.down(role, zero, side);
  c.up();
}
function prong(c: CloseUp, index: number, target = index + 1) {
  const q = c.plant.water[target];
  c.down('root', zero, 0, c.newTips[index]);
  c.drag(q, q);
  c.up();
}
function wait(c: CloseUp, n: number, held = false) {
  for (let i = 0; i < Math.ceil(n / dt); i++) c.update(dt, held);
}
function swipe(c: CloseUp, role: 'stalk' | 'kink' | 'stem' | 'leaf', delta: Point) {
  c.down(role, zero);
  const a = c.grip!.anchor;
  c.drag(delta, { x: a.x + delta.x, y: a.y + delta.y });
  c.up();
}
function root(c: CloseUp, via: number[][]) {
  c.down('root', zero, 0, tip(c.plant.roots[0].path));
  for (const [x, y] of via) c.drag({ x, y }, { x, y });
  c.up();
}
function choose(c: CloseUp, route: number) {
  c.down('route', zero, route);
  c.up();
}

describe('Set and actor', () => {
  it('keeps the route visible from the first frame and restarts it on a root tap', () => {
    const c = new CloseUp();
    expect(c.demo?.part).toBe('root');
    expect(c.demo?.via).toBeDefined();
    wait(c, 1.45);
    expect(c.demo?.age).toBeGreaterThan(1.4);
    wait(c, 2.02);
    expect(c.demo?.part).toBe('root');
    c.down('root', zero);
    expect(c.demo).toBeUndefined();
    c.up();
    expect(c.demo?.age).toBe(0);
    for (let t = 0; t < 60; t += 0.2) {
      expect(c.demo?.via).toBeDefined();
      wait(c, 0.2);
    }
  });
  it('draws the whole route to a real well by eight seconds, without spending the child’s seeds', () => {
    const c = new CloseUp();
    wait(c, 4);
    const old = cutting(c.plant);
    wait(c, 1);
    const cue = c.demo!;
    expect(cue.part).toBe('root');
    expect(cue.via).toBeDefined();
    expect(cue.to).toBe(c.plant.water[0]);
    wait(c, 2);
    expect(cutting(c.plant)).toEqual(old);
    root(
      c,
      [cue.via!, cue.to].map((q) => [q.x, q.y])
    );
    expect(c.plant.water[0].contact).toBeDefined();
  });
  it('droops a hungry tip without rock dust once a permanent drink is already secured', () => {
    const c = new CloseUp();
    wait(c, 4);
    const p = c.plant;
    p.water[1].stock = 0;
    p.water[0].route = p.roots[1].path.slice();
    p.water[0].contact = tip(p.water[0].route);
    p.water[0].x = -144;
    p.water[0].y = 27;
    p.water[2].stock = 0;
    p.water[2].x = -155;
    p.water[2].y = 22;
    p.reserve = 0;
    p.store = 4.1;
    const old = tip(p.roots[0].path);
    root(c, [
      [9, 109],
      [37, 140],
    ]);
    expect(c.wiltedTip).toMatchObject({ x: old.x, y: old.y });
    expect(c.bump?.kind).toBe('empty');
    expect(c.dust).toBeUndefined();
    expect(tip(p.roots[0].path)).toEqual(old);
    expect(p.store + p.reserve).toBeCloseTo(4.1);
  });
  it('ties a root payment to a segment and a stem payment to an actual rise', () => {
    const c = new CloseUp();
    wait(c, 4);
    const p = c.plant;
    const initial = p.store;
    root(c, [
      [9, 109],
      [37, 140],
      [90, 142],
      [126, 128],
    ]);
    expect(c.price?.root).toBe(true);
    expect(p.store).toBeLessThan(initial);
    expect(c.price?.path).toBe(p.roots[0].path);
    const lost = Math.ceil(initial / c.kernel) - Math.ceil(p.store / c.kernel);
    expect(lost).toBeGreaterThan(1);
    expect(c.payments).toHaveLength(lost);
    expect(c.payments.map((cost) => cost.slot)).toEqual([4, 3]);
    expect(c.payments[1].leavesAt).toBeGreaterThan(c.payments[0].leavesAt);
    swipe(c, 'stalk', { x: 170, y: 0 });
    wait(c, 3);
    expect(p.income).toBeGreaterThan(0);
    c.down('stem', zero);
    c.drag(portrait, portrait);
    c.up();
    expect(faceTip(p).y).toBeLessThan(-76);
    expect(c.price?.root).toBe(false);
    expect(c.price?.at).toBe(c.time);
    expect(c.payments.every((cost) => !cost.root)).toBe(true);
    wait(c, 5);
    expect(c.payments).toEqual([]);
  });
});

describe('Night shoot', () => {
  it('opens on a healthy actor, brings the clip into view, then dams the route and wilts', () => {
    const c = new CloseUp(2, previousDay());
    wait(c, 1);
    expect(c.elbow).toBe(0);
    expect(c.sag).toBe(0);
    expect(c.plant.leaves.every((l) => l.wet)).toBe(true);
    wait(c, 1.56);
    expect(c.elbow).toBeGreaterThan(0);
    expect(c.sag).toBe(0);
    wait(c, 5.5);
    expect(c.sag).toBe(1);
    expect(c.plant.leaves.every((l) => !l.wet)).toBe(true);
  });
  it('pins the water front below both leaves even in full light and carries it on after untying', () => {
    const c = new CloseUp(2, previousDay()),
      p = c.plant;
    wait(c, 18);
    swipe(c, 'leaf', { x: 174, y: 0 });
    wait(c, 4);
    expect(c.night!.clock).toBeCloseTo(22);
    expect(p.leaves[0].wet).toBe(false);
    expect(wetHeight(p)).toBeCloseTo(pinch);
    expect(p.leaves.every((l) => !l.wet)).toBe(true);
    expect(p.income).toBe(-1);
    expect(c.needsWater).toBe(true);
    swipe(c, 'kink', { x: 36, y: 0 });
    wait(c, 1.4);
    expect(wetHeight(p)).toBeGreaterThan(p.leaves[0].joint.s);
    expect(inSun(p)).toBe(p.leaves[0]);
    expect(c.recovered).toBe(false);
    wait(c, 5.65);
    expect(c.recovered).toBe(true);
    expect(p.income).toBeGreaterThan(0);
  });
  const dawn = (delay = 4) => {
    const c = new CloseUp(2, previousDay());
    wait(c, delay);
    swipe(c, 'kink', { x: 45, y: 0 });
    return c;
  };
  function tall(second: boolean) {
    const c = dawn(second ? 4 : 17);
    wait(c, 7);
    if (second) swipe(c, 'stalk', { x: 137, y: 0 });
    wait(c, second ? 15 : 23);
    const blades = c.plant.leaves.slice();
    const store = c.plant.store;
    const clock = c.night!.clock;
    swipe(c, 'stem', { x: 0, y: -268 });
    expect(c.night!.clock).toBe(clock);
    expect(c.plant.leaves).toEqual(blades);
    expect(c.plant.store).toBeLessThan(store - 5.65);
    expect(-faceTip(c.plant).y).toBeCloseTo(c.night!.ceiling);
    // The first count now starts at the actual sunset, which may
    // arrive early. Return five seconds into the first count.
    while (!c.night!.afterDark && c.time < daylight + 1) c.update(dt, false);
    expect(c.night!.afterDark).toBe(true);
    wait(c, 5);
    return c;
  }
  it.each([0, 3, 3.999, 4, 8])('counts all four sockets against %s seeds before charging', (food) => {
    const c = tall(true);
    c.plant.store = food;
    wait(c, 10.15); // second count, fifteen seconds after the rail stops
    for (let i = 0; i < nightPrice; i++) {
      expect(c.tally).toMatchObject({ slot: i, available: food >= i + 1 });
      expect(c.shootable).toBe(true);
      wait(c, 1.12);
    }
    expect(c.tally!.shake > 0).toBe(food < 4);
    expect(c.plant.store).toBe(food);
    tap(c, 'camera');
    expect(c.tally).toBeUndefined();
    expect(c.night!.staging).toBe(true);
    wait(c, 14);
    expect(c.night!.missed).toBe(food < 4);
  });
  it('directs the child from the sun to the empty moon, then waits for the real night', () => {
    const c = dawn();
    wait(c, 7);
    swipe(c, 'stalk', { x: 137, y: 0 });
    wait(c, 15);
    const page = Object.assign(new EventTarget(), { hidden: false });
    let now = 9000;
    const clock = guidanceClock(() => now, page);
    c.guide = clock;
    swipe(c, 'stem', { x: 0, y: -268 });
    const sky = c.night!.clock,
      left = c.plant.store;
    expect(c.belowFrame).toBe(false);
    expect(c.shootable).toBe(false);
    expect(c.pointAt).toBe('sun');
    now += 3620;
    expect(c.pointAt).toBe('sun');
    clock.pause(true);
    now += 13000;
    page.hidden = true;
    page.dispatchEvent(new Event('visibilitychange'));
    clock.pause(false);
    now += 5500;
    expect(c.pointAt).toBe('sun');
    page.hidden = false;
    page.dispatchEvent(new Event('visibilitychange'));
    now += 590;
    expect(c.pointAt).toBe('moon');
    now += 3400;
    expect(c.pointAt).toBe('moon');
    now += 860;
    expect(c.nightCue).toBe('sit');
    expect(c.pointAt).toBeUndefined();
    tap(c, 'camera');
    expect(c.preview).toBe(0);
    expect(c.pointAt).toBe('sun');
    expect(c.night!.clock).toBe(sky);
    expect(c.plant.store).toBe(left);
    expect(c.night!.staging).toBe(false);
    wait(c, daylight + 2 - sky);
    expect(c.shootable).toBe(true);
    expect(c.nightCue).toBeUndefined();
    clock.dispose();
  });
  it('uses the visible chin at the bottom bracket without a second margin', () => {
    const c = tall(true);
    const line = -c.frame.y - moonFrame.halfHeight;
    const face = tip(c.plant.shoots[0].path);
    for (const offset of [-0.01, 0, 0.01, 8.99]) {
      face.y = -(line + 17 + offset);
      expect(c.shootable).toBe(offset >= 0);
      expect(c.belowFrame).toBe(offset < 0);
    }
  });
  it('runs the rail under the clip from dawn, and freezes it only for a hand on the set', () => {
    const c = new CloseUp(2, previousDay());
    wait(c, 4.2);
    expect(c.demo?.part).toBe('kink');
    wait(c, 1.8);
    tap(c, 'kink');
    expect(c.night?.rattled).toBeCloseTo(6);
    wait(c, 47, true);
    expect(c.night?.clock).toBeCloseTo(6);
    wait(c, daylight);
    expect(c.night!.clock).toBe(daylight + 2);
    expect(night(c.plant)).toBe(true);
    expect(c.plant.store).toBe(0);
    expect(c.photo).toBeUndefined();
    tap(c, 'camera');
    wait(c, 2.5);
    expect(c.night?.missed).toBe(false);
    expect(c.night?.staging).toBe(false);
    expect(c.demonstrationTarget).toBe('slate');
  });
  it('collects one seed per four lit seconds and never skips to night by tapping the camera', () => {
    const c = dawn();
    wait(c, 7);
    const first = c.plant.store;
    expect(first).toBeGreaterThan(0);
    expect(c.firstKernel).toBeGreaterThan(0);
    wait(c, 8);
    expect(c.plant.store - first).toBeCloseTo(2);
    tap(c, 'camera');
    wait(c, 1);
    expect(c.night!.clock).toBeCloseTo(20);
    expect(c.night!.pose).toBe(-1);
    wait(c, daylight);
    expect(c.night!.bank).toBe(larder);
    expect(c.ready).toBe(false);
    expect(c.pointAt).toBe('frame');
    expect(faceTip(c.plant).y - c.frame.y).toBeGreaterThan(220);
    tap(c, 'camera');
    wait(c, 15);
    expect(c.night!.staging).toBe(false);
    expect(c.night!.slump).toBe(0);
    expect(c.plant.store).toBe(larder);
    expect(c.photo).toBeUndefined();
    // The stored seeds still pay for a pull after sunset.
    swipe(c, 'stem', { x: 0, y: -245 });
    expect(c.shootable).toBe(true);
    expect(c.plant.store).toBeLessThan(larder);
    const late = dawn(48);
    wait(late, 31);
    expect(late.plant.store).toBeLessThan(nightPrice);
  });
  it('opens the shutter when the face clears the drawn lower edge, even on the last seed', () => {
    const c = dawn();
    wait(c, 62);
    c.plant.store = 4;
    swipe(c, 'stem', { x: 0, y: -257 });
    expect(-faceTip(c.plant).y).toBeLessThan(c.night!.height);
    expect(c.plant.store).toBeLessThan(0.07);
    expect(c.belowFrame).toBe(false);
    expect(c.shootable).toBe(true);
    expect(c.pointAt).toBeUndefined();
    expect(c.covered).toBe(true);
    tap(c, 'camera');
    expect(c.night?.staging).toBe(false);
    wait(c, 3.1);
    expect(c.covered).toBe(true);
    wait(c, 0.43);
    expect(c.covered).toBe(false);
    tap(c, 'camera');
    wait(c, 13);
    expect(c.night!.missed).toBe(true);
  });
  it.each([1, 4, 11, 31])('shows the shutter for a half-ring lift with %i pointer samples', (steps) => {
    for (const food of [3, 4]) {
      const c = dawn();
      wait(c, 62);
      c.plant.store = food;
      c.down('stem', zero);
      const start = c.grip!.anchor;
      for (let i = 1; i <= steps; i++) {
        const delta = { x: (20 * i) / steps, y: (-257 * i) / steps };
        c.drag(delta, { x: start.x + delta.x, y: start.y + delta.y });
        c.update(dt, true);
      }
      c.up();
      expect(c.plant.store).toBeLessThan(0.08);
      expect(c.shootable).toBe(food === 4);
      expect(c.stranded).toBe(food === 3);
      expect(c.pointAt).toBe(food === 3 ? 'seeds' : undefined);
      if (food === 4) {
        expect(c.tally?.covered).toBe(true);
        wait(c, 3.5);
        tap(c, 'camera');
        wait(c, 4);
        expect(c.night!.missed).toBe(true);
      }
    }
  });
  it('previews the missing sockets without spending seeds on an unaffordable climb', () => {
    const c = dawn();
    wait(c, 62);
    c.plant.store = 2;
    expect(c.stranded).toBe(true);
    expect(c.pointAt).toBe('seeds');
    expect(c.demonstrationTarget).toBe('slate');
    tap(c, 'camera');
    wait(c, 1);
    expect(c.preview).toBe(1);
    expect(c.hungryPreview).toBe(true);
    expect(c.night!.pose).toBe(-1);
    wait(c, 2.75);
    expect(c.preview).toBe(1);
    wait(c, 0.7);
    expect(c.preview).toBe(0);
    expect(c.plant.store).toBe(2);
  });
  it('only slumps when the very last fraction of the last seed goes dark', () => {
    const c = tall(false);
    expect(c.night!.bank).toBeGreaterThan(3);
    expect(c.night!.bank).toBeLessThan(nightPrice);
    expect(c.shootable).toBe(true);
    tap(c, 'camera');
    wait(c, 7.5);
    expect(c.night?.spent).toBe(3);
    expect(c.night?.missed).toBe(false);
    for (let i = 0; i < 6 / dt; i++) {
      c.update(dt, false);
      if (c.night!.slump > 0) expect(c.plant.store).toBe(0);
    }
    expect(c.night?.missed).toBe(true);
    expect(c.pose.y).toBeGreaterThan(30);
    expect(c.photo).toBeUndefined();
    swipe(c, 'stem', { x: 0, y: -54 });
    expect(c.preview).toBe(0);
    expect(c.demonstrationTarget).toBeUndefined();
    wait(c, 75);
    expect(c.night?.afterDark).toBe(true);
    expect(c.photo).toBeUndefined();
  });
  it.each([8.5, 15, 30, 60, 120])('keeps the last fractional debit inside the exposure at %i Hz', (hz) => {
    const c = tall(true);
    c.plant.store = nightPrice - 0.001;
    wait(c, 3.6);
    tap(c, 'camera');
    for (let i = 0; i < Math.ceil(14 * hz); i++) c.update(1 / hz, false);
    expect(c.plant.store).toBe(0);
    expect(c.night!.spent).toBe(nightPrice - 1);
    expect(c.night!.missed).toBe(true);
    expect(c.photo).toBeUndefined();
  });
  it('accepts exactly four seeds without charging the actor again when the ring empties', () => {
    const c = tall(true);
    c.plant.store = nightPrice;
    tap(c, 'camera');
    wait(c, 10);
    expect(c.plant.store).toBe(0);
    expect(c.night!.spent).toBe(nightPrice);
    expect(c.night!.slump).toBe(0);
    wait(c, 2.2);
    expect(c.photo).toBeDefined();
  });
  it('keeps both prongs live even when a tall actor resumes next to the old hilltop goal', () => {
    const yesterday = dawn();
    wait(yesterday, 6);
    swipe(yesterday, 'stalk', { x: 132, y: 0 });
    wait(yesterday, 16);
    swipe(yesterday, 'stem', { x: 22, y: -263 });
    wait(yesterday, daylight);
    expect(yesterday.ready).toBe(true);
    const props = cutting(yesterday.plant);
    const c = new CloseUp(3, JSON.parse(JSON.stringify(props)));
    wait(c, 7);
    expect(c.plant.won).toBeUndefined();
    expect(c.plant.leaves).toHaveLength(3);
    expect(tip(c.plant.shoots[0].path)).toEqual(tip(props.stalk));
    prong(c, 0);
    prong(c, 1);
    expect(c.heat!.plan).toBe(true);
    wait(c, 20);
    expect(c.plant.water[1].stock).toBeGreaterThan(0);
    expect(c.heat!.overdrawn).toBe(false);
    wait(c, 4);
    expect(c.heat!.overdrawn).toBe(true);
    tap(c, 'leaf', -1);
    wait(c, 3);
    expect(c.heat!.overdrawn).toBe(true);
    c.down('leaf', zero, 1, undefined, 2);
    c.up();
    wait(c, 9);
    expect(c.heat!.steady).toBeGreaterThan(2);
  });
  it('holds a full-height two-blade moon portrait for twelve seconds at one seed per three seconds', () => {
    const c = tall(true);
    expect(c.plant.leaves).toHaveLength(3);
    const balance = c.night!.bank;
    expect(balance).toBeGreaterThanOrEqual(nightPrice);
    expect(balance).toBeLessThanOrEqual(larder);
    expect(c.plant.store).toBe(balance);
    expect(c.ready).toBe(true);
    expect(inSun(c.plant)).toBeUndefined();
    wait(c, 5.5);
    expect(c.beckon).toBeGreaterThan(0.5);
    expect(c.photo).toBeUndefined();
    tap(c, 'camera');
    wait(c, 1);
    wait(c, 12, true);
    expect(c.night!.pose).toBeCloseTo(1);
    for (let slot = 1; slot <= nightPrice; slot++) {
      if (slot > 1) wait(c, 3);
      expect(c.plant.store).toBeCloseTo(balance - slot);
      expect(c.night!.spent).toBe(slot);
      expect(c.photo).toBeUndefined();
    }
    wait(c, 2.2);
    expect(c.shot).toBeGreaterThan(0);
  });
});

describe('Two paths, one controlled take', () => {
  it.each([false, true])('shows matched negatives with the spring on the right = %s', (right) => {
    const c = new CloseUp(3, previousDay(), right);
    wait(c, 37);
    expect(c.proof).toBeUndefined();
    expect(c.predictionReady).toBe(true);
    tap(c, 'card');
    const negative = c.proof!.negative;
    const [first, second] = negative.roots;
    expect(soil(negative.water[2]).x > soil(negative.water[1]).x).toBe(right);
    expect(second.path.at(-1)!.x).toBe(negative.water[2].x);
    expect(first.path.map((q) => ({ ...q, x: -q.x || 0 }))).toEqual(second.path.map((q) => ({ ...q, x: q.x || 0 })));
    expect(first.path.at(-1)!.s).toBe(second.path.at(-1)!.s);
    const a = fromNegative(negative, 1),
      b = fromNegative(negative, 2);
    expect(a.water[1].route).toBeDefined();
    expect(b.water[2].route).toBeDefined();
    expect(a.water[1].stock).toBe(0);
    for (const plant of [a, b]) for (const w of plant.water) w.route = undefined;
    expect(a).toEqual(b);
    expect(negative.water[2].route).toBeDefined();
  });
  it.each([1, 2] as const)('compares equal exposures starting with route %i, including a long hold', (first) => {
    const c = new CloseUp(3, previousDay(), first === 2);
    wait(c, 7);
    prong(c, 0);
    prong(c, 1);
    wait(c, 32);
    expect(c.heat!.plan).toBe(true);
    expect(c.sag).toBe(1);
    expect(c.heat!.overdrawn).toBe(true);
    tap(c, 'leaf', -1);
    wait(c, 10);
    expect(c.heat?.folded.has(1)).toBe(true);
    expect(c.proof).toBeUndefined();
    tap(c, 'card');
    expect(c.proof?.choosing).toBe(true);
    expect(c.photo).toBeUndefined();
    choose(c, first);
    wait(c, 12, true);
    expect(c.proof?.elapsed).toBe(0);
    expect(c.plant.ticks).toBe(c.proof!.negative.ticks);
    wait(c, 10);
    const pair = c.proof!.results;
    expect(pair.map((e) => e.route)).toEqual([first, 3 - first]);
    expect(pair.map((e) => e.seconds)).toEqual([174 * dt, 174 * dt]);
    expect(pair.find((e) => e.route === 2)).toMatchObject({ fed: true, reached: true });
    expect(pair.find((e) => e.route === 1)).toMatchObject({ fed: false, reached: false });
    const negative = c.proof!.negative;
    if (first === 1) {
      expect(c.proof?.missed).toBe(true);
      wait(c, 18);
      expect(c.shot).toBe(-1);
      choose(c, 2);
      wait(c, 10);
      expect(c.proof?.negative).toBe(negative);
    }
    // The second exposure finished on dry earth. Stay on the actual
    // wet frame, even when a player holds or taps the other tip again.
    expect(c.proof!.showingWin).toBe(true);
    expect(c.proof!.showing).toBe(2);
    expect(c.sag).toBe(0);
    expect(c.plant.leaves[0].wet).toBe(true);
    expect(c.plant.income).toBeGreaterThanOrEqual(0);
    expect(c.ready).toBe(false);
    const held = c.proof!.verdict;
    const ticks = c.plant.ticks;
    wait(c, 3.5, true);
    expect(c.proof!.verdict).toBe(held);
    choose(c, 1);
    wait(c, 2.67);
    expect(c.proof!.showingWin).toBe(true);
    expect(c.proof!.verdict).toBeGreaterThan(3);
    expect(c.plant.ticks).toBe(ticks);
    expect(c.routeHint).toBeUndefined();
    expect(c.proof!.choice).toBe(2);
    expect(c.proof!.queued).toBeUndefined();
    wait(c, 0.3);
    expect(c.proof!.correct).toBe(true);
    expect(c.plant.water[2].since).toBe(c.proof!.live.water[2].since);
    expect(c.ready).toBe(true);
    wait(c, 0.12);
    expect(c.ready).toBe(true);
    expect(c.photo).toBeUndefined();
    wait(c, 8);
    expect(c.shot).toBe(-1);
    expect(c.ready).toBe(true);
    c.down('camera', zero);
    c.up();
    for (let i = 1; i <= nightPrice; i++) {
      wait(c, i === 1 ? 1 : 3);
      expect(c.heat!.spent).toBe(i);
      expect(c.shot).toBe(-1);
    }
    wait(c, 2.2);
    expect(c.shot).toBeGreaterThan(0);
    expect(c.plant.income).toBeGreaterThan(0);
  });
  it.each([true, false])('shows both taps equally, regardless of the wet side (%s)', (right) => {
    const c = new CloseUp(3, previousDay(), right);
    wait(c, 7);
    tap(c, 'card');
    const clock = { time: c.active, idle: 0, progress() {} };
    c.guide = clock;
    const set = c.plant;
    const first = right ? 1 : 2;
    for (const [second, route] of [
      [2.6, first],
      [4.32, 3 - first],
      [10, 3 - first],
      [11.72, first],
    ]) {
      clock.time = 7 + second;
      expect(c.routeHint?.route).toBe(route);
      expect(c.routeHint?.time).toBeCloseTo(0.73, 1);
      expect(c.proof!.attempts).toBe(0);
      expect(c.plant).toBe(set);
    }
    choose(c, 1);
    wait(c, 10);
    expect(c.proof!.missed).toBe(true);
    expect(c.routeHint).toBeUndefined();
    clock.time += 4;
    expect(c.routeHint?.route).toBe(2);
    expect(c.proof!.dryChoice).toBe(true);
    expect(c.proof!.attempts).toBe(1);
  });
  it('shows the missing noon prop for three seconds instead of framing a false print', () => {
    const c = new CloseUp(3, previousDay());
    wait(c, 8);
    const early = (part: string) => {
      tap(c, 'camera');
      for (const n of [0, 1.25, 1.62]) {
        wait(c, n);
        expect(c.cameraAnswer).toBe(part);
        expect(c.pointAt).toBe(part);
        expect(c.preview).toBe(0);
        expect(c.photo).toBeUndefined();
      }
      wait(c, 0.24);
      expect(c.cameraAnswer).toBeUndefined();
    };
    early('root');
    tap(c, 'sun');
    early('shade');
    tap(c, 'sun');
    prong(c, 0);
    prong(c, 1);
    wait(c, 27);
    expect(c.heat?.overdrawn).toBe(true);
    early('leaf');
    tap(c, 'leaf', -1);
    wait(c, 7);
    early('card');
  });
  it('shows a single tap only once the last picture has settled', () => {
    const c = new CloseUp(3, previousDay());
    c.photo = 0;
    wait(c, 6);
    expect(c.boardTap).toBeUndefined();
    c.printedAt = c.active;
    wait(c, 4);
    expect(c.boardTap).toBeCloseTo(0.85);
    c.down('slate', zero);
    expect(c.boardTap).toBeUndefined();
    c.up(true);
    wait(c, 2);
    expect(c.boardTap).toBeUndefined();
    wait(c, 5.4);
    expect(c.boardTap).toBeCloseTo(0.85);
  });
  it('returns to the real fork even when the prediction is taken first', () => {
    const c = new CloseUp(3, previousDay());
    wait(c, 7);
    tap(c, 'card');
    choose(c, 2);
    wait(c, 12);
    expect(c.proof?.showingWin).toBe(true);
    expect(c.heat?.plan).toBe(false);
    wait(c, 1.1);
    expect(c.proof?.correct).toBe(true);
    expect(c.heat?.plan).toBe(false);
    expect(c.ready).toBe(false);
    prong(c, 1);
    wait(c, 10);
    expect(c.heat!.overdrawn).toBe(true);
    tap(c, 'sun');
    wait(c, 6);
    expect(c.plant.gold).toHaveLength(0);
    expect(c.plant.leaves.some((l) => l.lit)).toBe(false);
    expect(c.heat!.overdrawn).toBe(false);
    expect(c.ready).toBe(false);
    tap(c, 'sun');
    tap(c, 'leaf', -1);
    wait(c, 12);
    expect(c.ready).toBe(false);
    prong(c, 0);
    wait(c, 20);
    expect(c.plant.water[1].stock).toBeGreaterThan(0);
    expect(c.ready).toBe(false);
    wait(c, 14);
    expect(c.ready).toBe(true);
    tap(c, 'leaf', 1);
    wait(c, 6);
    expect(c.ready).toBe(false);
    expect(c.plant.gold).toHaveLength(0);
    tap(c, 'leaf', 1);
    wait(c, 6);
    expect(c.ready).toBe(true);
  });
  it('keeps a corrected pick during a replay without shortening either pair', () => {
    const c = new CloseUp(3, previousDay());
    wait(c, 10);
    tap(c, 'card');
    choose(c, 1);
    wait(c, 2);
    choose(c, 2);
    expect(c.proof!.queued).toBe(2);
    expect(c.proof!.choice).toBe(1);
    expect(c.proof!.attempts).toBe(1);
    wait(c, 7);
    expect(c.proof!.attempts).toBe(1);
    expect(c.proof!.results).toHaveLength(1);
    wait(c, 1);
    expect(c.proof!.attempts).toBe(2);
    expect(c.proof!.choice).toBe(2);
    expect(c.proof!.queued).toBeUndefined();
    wait(c, 10);
    expect(c.proof!.showingWin).toBe(true);
    wait(c, 3);
    expect(c.proof!.correct).toBe(true);
    expect(c.proof!.results.map((x) => x.seconds)).toEqual([174 * dt, 174 * dt]);
    expect(c.shootable).toBe(false);
  });
  it.each(['shade', 'fold'])('drains the store and wilts in %s, then recovers on a single open leaf', (mode) => {
    const c = new CloseUp(3, previousDay());
    wait(c, 10);
    prong(c, 0);
    prong(c, 1);
    tap(c, 'leaf', -1);
    wait(c, 32);
    const heat = c.heat!;
    const paid = heat.burns;
    expect(heat.plan).toBe(true);
    expect(heat.steady).toBeGreaterThan(2);
    const oldX = heat.sunX;
    const role = mode === 'fold' ? 'leaf' : 'sun';
    tap(c, role, 1);
    const balance = c.plant.store;
    wait(c, 6);
    expect(heat.burns - paid).toBe(2);
    expect(c.plant.store).toBeCloseTo(balance - 2);
    expect(heat.sunX).not.toBeCloseTo(oldX);
    wait(c, 21);
    expect(c.plant.store).toBe(0);
    expect(c.sag).toBe(1);
    expect(c.pose.y).toBeGreaterThan(60);
    expect(c.pointAt).toBe(mode === 'fold' ? 'seeds' : 'shade');
    expect(c.shootable).toBe(false);
    tap(c, 'camera');
    expect(heat.staging).toBe(false);
    tap(c, role, 1);
    wait(c, 18);
    expect(c.plant.store).toBeGreaterThan(1);
    expect(c.sag).toBe(0);
    expect(heat.steady).toBeGreaterThan(2);
    expect(c.photo).toBeUndefined();
  });
  it('lets one winding prong drink twice but waits for the other branch before accepting the fork', () => {
    const c = new CloseUp(3, previousDay());
    wait(c, 7);
    prong(c, 0);
    c.down('root', zero, 0, c.newTips[0]);
    for (const [x, y] of [
      [22, 38],
      [-29, 84],
      [-61, 133],
    ])
      c.drag({ x, y }, { x, y });
    c.up();
    const wells = c.plant.water;
    expect(wells[1].route).toBeDefined();
    expect(wells[2].route).toBeDefined();
    expect(c.poolCue?.index).toBe(2);
    expect(c.heat?.plan).toBe(false);
    const before = wells[2].route;
    prong(c, 1);
    expect(wells[2].route).not.toBe(before);
    expect(c.heat?.plan).toBe(true);
  });
  it.each([0, 1])('acknowledges a new intake on prong %i during the usual camera move', (head) => {
    const c = new CloseUp(3, previousDay());
    wait(c, 19.7);
    const q = c.plant.water[head + 1];
    prong(c, head);
    expect(c.poolCue).toMatchObject({ index: head + 1, dry: false });
    expect(q.route).toBeDefined();
    expect(c.sip?.at).toBe(c.time);
    expect(c.heat?.plan).toBe(false);
    wait(c, 3.1);
    expect(c.poolCue?.well).toBe(q);
    expect(c.demo).toBeUndefined();
  });
  it.each([19, 27])('shows a drink or the cracked bed on contact with yesterday’s pool at %ss', (time) => {
    const c = new CloseUp(3, previousDay());
    wait(c, time);
    c.down('root', zero, 0, c.newTips[0]);
    for (const [x, y] of [
      [106, 44],
      [127, 79],
      [126, 126],
    ])
      c.drag({ x, y }, { x, y });
    c.up();
    expect(c.poolCue).toMatchObject({ index: 3, dry: time === 27 });
    if (time === 27) {
      expect(c.bump?.kind).toBe('dry');
      expect(c.wiltedTip).toBeUndefined();
    } else expect(c.sip?.at).toBe(c.time);
    wait(c, 3.2);
    expect(c.poolCue?.dry).toBe(true);
    expect(c.demo).toBeUndefined();
  });
  it('needs actual arrival and food, not the index of a root', () => {
    const c = new CloseUp(3, previousDay());
    wait(c, 8);
    tap(c, 'card');
    const p = structuredClone(c.proof!.negative);
    p.water[2].stock = 0;
    const control = new MatchCut(p);
    let live = control.choose(2)!;
    for (let i = 0; i < 98; i++) live = control.tick(live, 0.1) ?? live;
    expect(control.results.every((r) => !r.fed && !r.reached)).toBe(true);
    expect(control.correct).toBe(false);
  });
});

it('resumes a valid day but rejects an interview without a matched take', () => {
  const s = fresh(17);
  expect(checkpoint(s)).toEqual(s);
  s.done = 2;
  expect(checkpoint(s)).toBeNull();
  s.plant = previousDay();
  s.stats.shots = 1;
  expect(checkpoint(s)).toBe(s);
  s.stats.asked = 1;
  expect(checkpoint(s)).toBeNull();
  s.done = 3;
  expect(checkpoint(s)).toBe(s);
  s.stats.shots = 0;
  expect(checkpoint(s)).toBeNull();
  expect(checkpoint({ stats: { time: -1 } })).toBeNull();
});
