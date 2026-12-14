import { describe, expect, it } from 'vitest';
import { bilingual } from '../../i18n';
import { angle, atRest, attach, board, choices, dist, ends, grip, levels, loose, mix, nearest, p, pick,
  pinMotion, pins, side, socket, tendon, type Board, type Site, type Take, type Tube } from './model';
import { caughtAt, hitAt, plan, pose, span, supplyTime } from './performance';

const takes = levels;
function arrange(take: Take, ...sites: Site[]) {
  const b = board(take);
  const free = b.parts.filter(q => !q.fixed);
  for (const item of free) item.site = null;
  for (const [i, site] of sites.entries()) {
    if (!attach(b, b.parts.indexOf(free[i]), site)) throw Error('Not a valid arrangement');
  }
  return b;
}
function result(take: Take, ...sites: Site[]) {
  const run = plan(arrange(take, ...sites));
  return pose(run, run.duration);
}

describe('A pull for each move on the strip', () => {
  it('the boot rehearsal teaches the gesture on a different limb', () => {
    expect(result(0, 'kick').bootHit).toBe(true);
    expect(board(0).pins.some(pin => board(1).pins.includes(pin))).toBe(false);
    expect(result(1).beat.miss?.reason).toBe('loose');
    expect(result(1, 'low').beat.miss?.reason).toBe('away');
    expect(result(1, 'high').caught).toBe(true);
  });
  it('pulling each hook shortens its muscle and turns the hinge the right way', () => {
    for (const pin of pins) {
      const turn = angle[side(pin)];
      const tip = pinMotion(pin, turn, turn);
      expect(dist(tendon(pin), tip)).toBeLessThan(dist(tendon(pin), socket(pin)));
      expect(tip).toEqual(socket(pin, turn));
    }
  });
  it('only the raised hand intercepts the flight, at the point of contact', () => {
    const good = plan(arrange(1, 'high')), bad = plan(arrange(1, 'low'));
    for (let i = 0; i <= 190; i++) {
      const up = pose(good, i / 100), down = pose(bad, i / 100);
      if (!up.caught) expect(up.pie).toEqual(down.pie);
      else {
        expect(up.pie.x).toBeCloseTo(up.wrist.x, 3);
        expect(down.wrist.y - up.wrist.y).toBeGreaterThan(230);
      }
    }
    expect(pose(good, caughtAt).pie.x).toBeCloseTo(pose(bad, caughtAt).pie.x);
    expect(pose(good, caughtAt).pie.y).toBeCloseTo(pose(bad, caughtAt).pie.y);
    expect(pose(bad, hitAt).hit).toBe(true);
  });
  it('starts with the pie on the glove and an upward pull already attached', () => {
    const run = plan(arrange(2, 'high2'));
    expect(pose(run, -1).arm).toBe(angle.high);
    expect(pose(run, 0.4).pie).toEqual(pose(plan(arrange(1, 'high')), span).pie);
    expect(pose(run, 0.84).arm).toBe(angle.high);
    expect(pose(run, run.duration).hit).toBe(true);
    expect(run.miss?.reason).toBe('stuckHigh');
    expect(result(2, 'low').served).toBe(true);
    expect(result(2, 'low2').served).toBe(true);
  });
  it('a tug on an unsupported shin cannot ring the bell', () => {
    const hollow = result(3, 'kick', 'high');
    expect(hollow.beat.miss?.reason).toBe('bone');
    expect(hollow.bellHit).toBe(false);
    expect(hollow.leg).toBe(0);
  });
  it('stops on the first failed beat but plays both moves in the same beat', () => {
    const half = result(3, 'high', 'high2', 'shin');
    expect(half.beat.miss?.reason).toBe('wrongKick');
    expect(half.caught).toBe(true);
    expect(half.bootHit).toBe(false);
    expect(result(3, 'low', 'kick', 'shin').hit).toBe(true);
    const run = plan(arrange(3, 'kick', 'high', 'shin'));
    expect(pose(run, 1).bellHit).toBe(true);
    expect(pose(run, run.duration)).toMatchObject({ bootHit: true, caught: true });
  });
});

describe('Supply prepares, a cue pulls', () => {
  it('only a two-way path prepares the leg and it cannot trigger a different limb', () => {
    const wrong = plan(board(4));
    expect(wrong.flow.arm.ready).toBe(true);
    expect(wrong.beats[0]).toMatchObject({ arm: 0, leg: 0, miss: { reason: 'noBloodLeg' } });
    const broken = plan(arrange(4, 'leg'));
    expect(broken.flow.leg).toMatchObject({ ready: false, out: true, back: false });
    expect(broken.miss).toMatchObject({ reason: 'return', at: ends('legBack')[0] });
    const run = plan(arrange(4, 'leg', 'legBack'));
    expect(pose(run, -0.01)).toMatchObject({ arm: 0, leg: 0, active: false });
    expect(pose(run, 0)).toMatchObject({ arm: 0, leg: 0, active: true });
    expect(pose(run, 0.76)).toMatchObject({ arm: 0, leg: angle.kick, bootHit: true });
  });
  it('the eager foot cannot kick for the hand', () => {
    const run = plan(arrange(5, 'air', 'gut'));
    expect(run.flow.leg.ready).toBe(true);
    expect(run.miss?.reason).toBe('noBloodArm');
    expect(pose(run, run.duration)).toMatchObject({ kick: false, leg: 0, arm: 0, duckHit: false });
  });
  it('oxygen and nutrients each have one source, the stomach shortcut cannot substitute', () => {
    expect(result(5, 'arm', 'stomach').beat.miss?.reason).toBe('both');
    expect(result(5, 'gut', 'arm').beat.miss?.at).toEqual(ends('air')[0]);
    expect(result(5, 'air', 'arm').beat.miss?.reason).toBe('noFood');
    expect(result(5, 'air', 'arm', 'stomach').beat.miss).toMatchObject({
      reason: 'stomach', at: ends('gut')[0],
    });
    expect(result(5, 'air', 'gut', 'arm').caught).toBe(true);
  });
  it('starts six empty and can only reach both limbs via the common branch', () => {
    const wrong = result(6, 'high', 'low', 'legBack');
    expect(wrong.beat.miss).toMatchObject({ reason: 'fork', at: ends('fork')[0] });
    expect(result(6, 'high', 'low', 'fork').beat.miss).toMatchObject({ reason: 'return', at: ends('legBack')[0] });
    expect(result(6, 'high', 'high2', 'fork', 'legBack').hit).toBe(true);
    const run = plan(arrange(6, 'high2', 'low', 'fork', 'legBack'));
    expect(pose(run, 1).bootHit).toBe(true);
    expect(pose(run, 1 + span).caught).toBe(true);
    expect(pose(run, 1 + span * 2).served).toBe(true);
    expect(run.miss).toBeNull();
  });
  it('keeps the pie on the glove through the kick until the second bell', () => {
    expect(result(7, 'low', 'kick', 'legBack').beat.miss?.reason).toBe('return');
    expect(result(7, 'low', 'kick', 'armBack').beat.miss?.reason).toBe('return');
    expect(result(7, 'high2', 'kick', 'armBack', 'legBack').hit).toBe(true);
    expect(result(7, 'low', 'low2', 'armBack', 'legBack').beat.miss?.reason).toBe('wrongKick');
    const run = plan(arrange(7, 'low', 'kick', 'armBack', 'legBack'));
    expect(pose(run, 1)).toMatchObject({ caught: true, bellHit: true });
    const caught = pose(run, span - 0.001).pie;
    for (let t = span; t <= 2 * span; t += 0.1)
      expect(pose(run, t)).toMatchObject({ showPie: true, pie: caught });
    expect(pose(run, span + 1).bootHit).toBe(true);
    expect(pose(run, run.duration)).toMatchObject({ served: true, bellHit: true });
  });
  it('gives the winning finale a hiccup and a bow before showing the album', () => {
    const run = plan(arrange(7, 'low', 'kick', 'armBack', 'legBack'));
    const end = 3 * span;
    expect(pose(run, end + 0.39).burp).toBeGreaterThan(0.99);
    expect(pose(run, end + 1.38).bow).toBe(1);
    expect(pose(run, run.duration).bow).toBe(0);
    expect(plan(arrange(7, 'high2', 'kick', 'armBack', 'legBack')).duration).toBe(end);
  });
  it('never allows an idle arm or leg, either source or a return to be disconnected', () => {
    for (const gap of ['arm', 'leg', 'legBack', 'armBack', 'air', 'gut'] as const) {
      const b = arrange(4, 'leg', 'legBack');
      b.beats = [[gap.startsWith('arm') ? 'kick' : 'high']];
      if (!b.gaps.includes(gap)) b.gaps.push(gap);
      b.parts = b.parts.filter(q => q.site !== gap);
      expect(plan(b).flow.complete).toBe(false);
      expect(plan(b).miss).toBeTruthy();
    }
  });
  it('only a new supply idea gets a full introduction', () => {
    expect(takes.map(n => supplyTime(board(n), false))).toEqual([0, 0, 0, 4.95, 10.4, 1.85, 1.85]);
    for (const n of takes) expect(supplyTime(board(n), true)).toBeLessThanOrEqual(2);
  });
});

// Enumerate distinct placements, including leaving some parts in the tray.
// Swapping identical muscles or tubes does not create a new layout.
function subsets(slots: Site[], max: number): Site[][] {
  let all: Site[][] = [[]];
  for (const slot of slots) all = all.concat(all.filter(a => a.length < max).map(a => [...a, slot]));
  return all;
}
function arrangements(b: Board) {
  const free = b.parts.filter(q => !q.fixed);
  const count = free.filter(q => q.kind === 'muscle').length;
  const tubeCount = free.filter(q => q.kind === 'tube').length;
  const bones = free.some(q => q.kind === 'bone') ? subsets(['shin'], 1) : [[]];
  const sets: Board[] = [];
  for (const muscles of subsets(b.pins, count)) for (const tubes of subsets(b.gaps, tubeCount)) for (const bone of bones) {
    const option = board(b.take);
    const queue = { muscle: muscles.slice(), tube: tubes.slice(), bone: bone.slice() };
    for (const q of option.parts) if (!q.fixed) q.site = queue[q.kind].shift() ?? null;
    sets.push(option);
  }
  return sets;
}
describe('All boards', () => {
  it.each(takes)('take %i never accepts a partial solution or sends the hand to an empty slot', level => {
    const layout = board(level);
    expect(layout.parts.every(p => p.fixed || p.site === null)).toBe(true);
    expect(layout.parts.filter(p => !p.fixed).length).toBeLessThanOrEqual(4);
    expect(layout.parts.filter(p => p.kind === 'tube')).toHaveLength(layout.gaps.filter(g => g !== 'stomach').length);
    let wins = 0, complete = 0;
    for (const b of arrangements(board(level))) {
      const run = plan(b), miss = run.miss;
      const full = b.parts.every(q => q.site);
      const has = (slot: Site) => b.parts.some(q => q.site === slot);
      const up = has('high') || has('high2'), down = has('low') || has('low2');
      const viable = [
        false, up, up && down, up && has('back') && has('kick') && has('shin'), has('leg') && has('legBack'),
        down && has('air') && has('gut') && has('arm'),
        up && down && has('kick') && has('fork') && has('legBack'),
        up && down && has('kick') && has('back') && has('armBack') && has('legBack'),
      ];
      expect(!miss).toBe(viable[level]);
      if (full) complete++;
      if (!miss) {
        expect(full).toBe(true);
        expect(run.flow.complete).toBe(true);
        expect(run.flow.stomach).toBe(false);
        if (b.split) expect(run.flow.fork).toBe(true);
        expect(run.beats).toHaveLength(b.beats.length);
        wins++;
        continue;
      }
      if (miss.muscle != null) expect(b.parts[miss.muscle]?.kind).toBe('muscle');
      else expect(b.gaps.some(gap => dist(ends(gap)[0], miss.at!) < 1 && !b.parts.some(q => q.site === gap))).toBe(true);
      const { en, zh } = bilingual('stunt.' + miss.reason);
      expect(en.length).toBeGreaterThan(12);
      expect(zh.length).toBeGreaterThan(5);
    }
    expect(complete).toBe([0, 2, 3, 10, 1, 4, 6, 6][level]);
    expect(wins).toBe([0, 1, 2, 2, 1, 1, 4, 2][level]);
  });
  it('a bad release never removes or replaces a piece', () => {
    const b = board(5);
    expect(b.parts.filter(q => !q.fixed).every(q => q.kind === 'tube')).toBe(true);
    expect(attach(b, 4, 'gut')).toBe(true);
    const before = structuredClone(b);
    expect(attach(b, 3, 'gut')).toBe(false);
    expect(attach(b, 0, 'low')).toBe(false);
    expect(attach(b, 2, 'kick')).toBe(false);
    expect(attach(b, 2, 'air')).toBe(false);
    expect(attach(b, 3, 'leg')).toBe(false);
    expect(attach(b, 3, 'high2')).toBe(false);
    expect(attach(b, 4, null)).toBe(false);
    expect(b).toEqual(before);
  });
  it('both ends of each tube, each gold knob and the loose belly respond', () => {
    const first = board(1);
    for (const t of [0.2, 0.5, 0.9, 1]) expect(pick(first, mix(tendon('low'), loose, t), 39)).toBe(0);
    expect(nearest(first, 0, mix(socket('high'), socket('low'), 0.5), 39)).toBe(null);
    expect(pick(first, p(991, 50), 39)).toBe(-1);
    for (const n of takes) {
      const b = board(n);
      for (const [i, item] of b.parts.entries()) {
        if (item.fixed) continue;
        expect(pick(b, grip(b, item), 39)).toBe(i);
        if (item.site && item.kind === 'tube')
          for (const at of ends(item.site as Tube)) expect(pick(b, at, 39)).toBe(i);
        for (const site of choices(b, item)) if (!b.parts.some(q => q.site === site))
          expect(nearest(b, i, atRest(b, site), 39)).toBe(site);
      }
    }
  });
});
