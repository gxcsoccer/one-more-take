import { describe, expect, it } from 'vitest';
import { settle } from '../../../sim/heat';
import { board, cause, dip, full, heatSpots, initial, inside, isSource, parts, place, sample,
  seat, sockets, start, take, tray, type Board, type Item, type Source } from './model';

function check(b: Board) {
  const t = take(b)!;
  const e = t.evidence;
  const final = t.frame(t.end);
  expect(final.phase).toBe('result');
  expect(final.water.parts).toBeLessThanOrEqual(18);
  expect(final.water.celsius * final.water.parts).toBeCloseTo(
    8 * start[e.level] + e.pours.reduce((q, p) => q + p.supply * parts(p.item), 0));
  expect(final.reading).toBeCloseTo(e.after);
  expect(t.frame(t.reactAt).reading).toBeCloseTo(e.after);
  expect(inside(final.reading)).toBe(t.mood === 'right');
  for (let at = 0; at < t.reactAt; at += .31) {
    const f = t.frame(at);
    expect(f.mood).toBe('');
    expect(f.front).toBeGreaterThanOrEqual(f.tail);
    expect(f.reach).toBeGreaterThanOrEqual(f.clear);
    expect(Math.abs(f.reading - e.before)).toBeLessThanOrEqual(Math.abs(f.water.celsius - e.before) + 1e-6);
  }
  return t;
}
describe('The Star’s Bath · the monster’s contract', () => {
  it('redraws which identical jug is hot and never transfers evidence between attempts', () => {
    for (const draw of [0, .499, .5, .98]) {
      const b = board(1, draw);
      expect(take(b)).toBeUndefined();
      expect(initial(b, 'red')).toBe(draw < .5 ? 20 : 52);
      expect(initial(b, 'plain')).not.toBe(initial(b, 'red'));
      expect(b.reads).toEqual({});
      dip(b, 'red');
      expect(sample(b, settle / 2)).toBe(false);
      dip(b, 'plain');
      expect(b.probe?.from).toBe(b.column);
      place(b, b.hot, 'right');
      expect(sample(b, 100)).toBe(false);
      const t = check(b);
      expect(t.mood).toBe('right');
      expect(t.evidence.guessed).toBe(true);
      dip(b, b.hot);
      expect(sample(b, settle)).toBe(true);
      expect(sample(b, 100)).toBe(false);
      expect(take(b)!.evidence.guessed).toBe(false);
      expect(t.evidence.readings).toEqual({});
      place(b, b.hot === 'red' ? 'plain' : 'red', 'right');
      expect(check(b).mood).toBe('cold');
    }
  });
  it('the cup at 80 barely moves the bulb and the big 45 brings it into the band', () => {
    const b = board(2);
    for (const id of tray[2]) {
      place(b, id, 'right');
      const { mood, evidence } = check(b);
      expect(evidence.pours).toHaveLength(1);
      expect(mood).toBe(id === 'plain' ? 'right' : 'cold');
      if (id === 'cup') {
        expect(initial(b, id)).toBe(80);
        expect(evidence.after - evidence.before).toBeGreaterThan(1);
        expect(evidence.after - evidence.before).toBeLessThan(1.5);
      }
    }
  });
  it('requires two different vessels on take three and tests all twelve orders', () => {
    const counts = { hot: 0, cold: 0, right: 0 };
    for (const a of tray[3]) for (const c of tray[3]) {
      if (a === c) continue;
      const b = board(3);
      place(b, a, 'middle');
      expect(take(b)).toBeUndefined();
      place(b, c, 'right');
      const t = check(b);
      counts[t.mood]++;
      const pair = [a, c].sort().join();
      if (pair === 'gold,plain') expect(t.mood).toBe('hot');
      if (pair === 'gold,sea') expect(t.mood).toBe('right');
      place(b, a, 'right');
      expect(b.at[c]).toBe('middle');
      expect(take(b)!.evidence.after).toBeCloseTo(t.evidence.after);
      place(b, c, 'home');
      expect(full(b)).toBe(false);
    }
    expect(counts).toEqual({ hot: 6, cold: 4, right: 2 });
  });
  it('uses a single fixed-time exposure per spot and checks every legal assignment on take four', () => {
    const counts = { hot: 0, cold: 0, right: 0 };
    const options: (Source | undefined)[] = [...heatSpots, undefined];
    for (const a of options) for (const c of options) for (const d of options) {
      const assignment = [a, c, d], sites = assignment.filter(isSource);
      if (new Set(sites).size !== sites.length) continue;
      const b = board(4);
      assignment.forEach((s, i) => { if (s) place(b, tray[4][i], s); });
      const t = check(b);
      counts[t.mood]++;
      expect(t.evidence.pours).toHaveLength(3);
      expect(t.frame(t.liftAt).water.celsius).toBe(start[4]);
      for (const p of t.evidence.pours) {
        expect(p.source).toBe(24);
        if (p.site === 'sun') {
          expect(p.supply).toBeGreaterThan(p.source);
          expect(p.supply).toBeLessThan(36);
        } else if (p.site !== 'fire' && p.site !== 'stove') expect(p.supply).toBe(24);
      }
      if (!(sites.includes('fire') && sites.includes('stove'))) expect(t.mood).toBe('cold');
      else if (c === 'fire' || c === 'stove') expect(t.mood).toBe('right');
      else expect(t.mood).toBe('hot');
      if (t.mood === 'right') expect(cause(t)).toBeUndefined();
    }
    expect(counts).toEqual({ cold: 112, right: 16, hot: 8 });
  });
  it('swaps an occupied spot without losing a jug or its assigned return seat', () => {
    const b = board(4);
    for (const item of tray[4] as Item[]) place(b, item, 'stove');
    expect(b.at).toEqual({ gold: 'left', short: 'middle', plain: 'stove' });
    place(b, 'short', 'fire');
    place(b, 'plain', 'fire');
    expect(b.at.short).toBe('stove');
    expect(b.at.plain).toBe('fire');
    expect(tray[4].map(id => seat(b, id))).toEqual(sockets);
  });
});
