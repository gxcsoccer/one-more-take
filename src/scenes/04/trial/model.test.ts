import { describe, expect, it } from 'vitest';
import { afterToe, bathWater, board, cause, closeCall, corrections, dip, dwell, exchange, farOff, flat, full, heatSpots, initial, inside,
  isSource, paper, parts, place, refills, rival, runPen, sample, seat, sites, sockets, start, stoneCapacity, stroke,
  take, tray, waiting, withdraw,
  type Board, type Item, type Source } from './model';

function check(b: Board) {
  const t = take(b)!;
  const e = t.evidence;
  const final = t.frame(t.end);
  expect(final.phase).toBe('result');
  expect(final.water.parts).toBeLessThanOrEqual(18);
  const secondHeat = final.half ? (final.half.water.celsius * final.half.water.parts - 8 * rival.start) : 0;
  expect(final.water.celsius * final.water.parts + (final.stone?.reading ?? 0) * stoneCapacity + secondHeat).toBeCloseTo(
    8 * start[e.level] + e.pours.reduce((q, p) => q + p.supply * parts(p.item), 0) +
    (e.toy?.supply ?? 0) * stoneCapacity);
  if (e.level === 6 && t.toe) {
    expect(final.reading).toBeLessThan(e.after);
    return t;
  }
  expect(final.reading).toBeCloseTo(e.after);
  expect(t.frame(t.reactAt).reading).toBeCloseTo(e.after);
  expect(inside(final.reading)).toBe(t.mood === 'right');
  for (let at = 0; at < t.reactAt; at += .31) {
    const f = t.frame(at);
    expect(f.mood).toBe('');
    expect(f.front).toBeGreaterThanOrEqual(f.tail);
    expect(f.reach).toBeGreaterThanOrEqual(f.clear);
    const from = e.interim ?? e.before;
    if (e.level !== 6) expect(Math.abs(f.reading - from)).toBeLessThanOrEqual(Math.abs(f.water.celsius - from) + 1e-6);
  }
  return t;
}
describe('The Star’s Bath · the monster’s contract', () => {
  it('uses three equal intervals for hot refills and accepts only the chosen jug measured at rest', () => {
    const counts = new Map<Item, number>();
    for (let i = 0; i < 300; i++) {
      const b = board(1, (i + .5) / 300);
      counts.set(b.hot, (counts.get(b.hot) ?? 0) + 1);
      expect(tray[1].filter(id => initial(b, id) === 52)).toEqual([b.hot]);
    }
    expect([...counts.values()]).toEqual([100, 100, 100]);
    for (const draw of [0, .333, 1/3, .5, 2/3, .999]) {
      const b = board(1, draw);
      expect(take(b)).toBeUndefined();
      const cold = tray[1].find(id => id !== b.hot)!;
      dip(b, cold);
      expect(sample(b, dwell)).toBe(true);
      place(b, b.hot, 'right');
      const lucky = check(b);
      expect(lucky.mood).toBe('right');
      expect(lucky.passed).toBe(false);
      dip(b, b.hot);
      expect(sample(b, dwell / 2)).toBe(false);
      withdraw(b);
      const early = check(b);
      expect(early.evidence.early).toBe(true);
      expect(early.passed).toBe(false);
      expect(early.evidence.partial[b.hot]).toBeCloseTo(44);
      expect(sample(b, 9)).toBe(false);
      dip(b, b.hot);
      expect(sample(b, dwell - .01)).toBe(false);
      expect(sample(b, .02)).toBe(true);
      expect(sample(b, 40)).toBe(false);
      expect(b.probe?.item).toBe(b.hot);
      expect(b.partial[b.hot]).toBeUndefined();
      expect(lucky.evidence.readings[b.hot]).toBeUndefined();
      expect(check(b).passed).toBe(true);
      place(b, cold, 'right');
      expect(check(b).mood).toBe('cold');
      expect(board(1).reads).toEqual({});
    }
  });

  it('shivers or hops through four degrees from either edge, then grows an icicle or flies', () => {
    for (const n of [32, 34, 36, 37, 38.5, 40.5, 42.5]) expect(farOff(n)).toBe(false);
    expect(closeCall(32.4)).toBe(false);
    expect(closeCall(34.5)).toBe(true);
    expect(closeCall(40)).toBe(true);
    expect(closeCall(40.1)).toBe(false);
    for (const n of [31.99, 42.51]) expect(farOff(n)).toBe(true);
    for (const n of [0, .5, 1.5, 3, 4, 4.5, 6]) {
      expect(farOff(36 - n)).toBe(farOff(38.5 + n));
      expect(farOff(29 - n, rival.band)).toBe(farOff(31.5 + n, rival.band));
    }
  });

  it('keeps a premature reading on the old jug when switching to a new one', () => {
    const b = board(1, 0);
    dip(b, 'plain');
    sample(b, .78);
    dip(b, 'sea');
    expect(b.partial.plain).toBeCloseTo(b.probe!.from);
    sample(b, dwell);
    expect(b.reads.sea).toBe(20);
    expect(b.reads.plain).toBeUndefined();
  });

  it('the cup at 80 barely moves the bulb and the big 45 brings it into the band', () => {
    const b = board(2);
    for (const id of tray[2]) {
      place(b, id, 'right');
      const { mood, evidence } = check(b);
      expect(evidence.pours).toHaveLength(1);
      expect(mood).toBe(id === 'plain' ? 'right' : 'cold');
      if (id === 'red') {
        expect(initial(b, id)).toBe(34);
        expect(evidence.after).toBeCloseTo(33 + 1/3);
      }
      if (id === 'cup') {
        expect(initial(b, id)).toBe(80);
        expect(evidence.after - evidence.before).toBeGreaterThan(1);
        expect(evidence.after - evidence.before).toBeLessThan(1.5);
      }
    }
  });
  it('rejects the coldest big correction and admits exactly one recovery from every first pour', () => {
    const counts = { hot: 0, cold: 0, right: 0 };
    for (const a of tray[3]) {
      const b = board(3);
      place(b, a, 'right');
      const first = check(b);
      expect(first.toe).toBe(true);
      expect(first.passed).toBe(false);
      if (a === 'gold') expect(first.mood).toBe('hot');
      let wins = 0;
      const coldest = [...corrections].filter(c => parts(c) === 4).sort((x, y) => initial(b, x) - initial(b, y))[0];
      for (const c of corrections) {
        const next = afterToe(b, first);
        expect(bathWater(next).celsius).toBeCloseTo(first.evidence.after);
        place(next, a, 'right');
        expect(full(next)).toBe(false);
        place(next, c, 'right');
        const t = check(next);
        expect(t.frame(0).reading).toBeCloseTo(first.evidence.after);
        expect(t.evidence.pours.map(p => p.item)).toEqual([a, c]);
        expect(t.toe).toBe(false);
        counts[t.mood]++;
        if (t.passed) wins++;
        if (c === coldest) {
          expect(t.passed).toBe(false);
          expect(t.mood).toBe('cold');
          expect(t.evidence.after).toBeLessThan(36);
        }
        if (a === 'gold') {
          expect(first.evidence.after).toBe(40);
          expect(t.mood).toBe(c === 'cup' ? 'hot' : c === 'mint' ? 'right' : 'cold');
        }
        if (a === 'red' && c === 'cup') expect(t.far && t.mood === 'hot').toBe(true);
        if (a === 'plain' && c === 'cup') expect(t.passed).toBe(true);
      }
      expect(wins).toBe(1);
    }
    expect(counts).toEqual({ hot: 3, cold: 6, right: 3 });
  });

  it('keeps the first arrangement intact for replay while moving the second jug', () => {
    const b = board(3);
    place(b, 'gold', 'right');
    const first = check(b);
    const replay = structuredClone(b);
    const next = afterToe(b, first);
    place(next, 'sea', 'right');
    place(next, 'mint', 'right');
    expect(next.order).not.toEqual(b.order);
    expect(b).toEqual(replay);
    expect(take(b)?.evidence).toEqual(first.evidence);
    expect(next.first?.item).toBe('gold');
    expect(next.at.mint).toBe('right');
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
      else if (c === 'fire' || c === 'stove') expect(t.mood).toBe(sites.includes('sun') ? 'right' : 'cold');
      else expect(t.mood).toBe('hot');
      if (t.mood === 'right') expect(cause(t)).toBeUndefined();
    }
    expect(counts).toEqual({ cold: 124, right: 4, hot: 8 });
  });
  it('swaps occupied stands and preserves one return seat for each jug', () => {
    const b = board(4);
    place(b, 'gold', 'stove');
    place(b, 'short', 'stove');
    expect(b.at).toEqual({ gold: 'middle', short: 'stove', plain: 'right' });
    place(b, 'plain', 'fire');
    place(b, 'plain', 'stove');
    expect(b.at.short).toBe('fire');
    expect(b.at.plain).toBe('stove');
    place(b, 'plain', 'middle');
    expect(b.at.gold).toBe('stove');
    expect(b.at.plain).toBe('middle');
    expect(tray[4].map(id => seat(b, id)).sort()).toEqual([...sockets]);
    const one = board(2);
    place(one, 'plain', 'right');
    place(one, 'cup', 'right');
    expect(one.order).toEqual(['cup', 'sea', 'red', 'plain']);
    expect(one.at).toEqual({ cup: 'right' });
    place(one, 'cup', 'sea');
    expect(one.at).toEqual({ sea: 'right' });
  });

  it('keeps a reading attached to the right jug when a different one moves', () => {
    const b = board(1, 0);
    dip(b, 'plain');
    sample(b, dwell / 3);
    place(b, 'red', 'right');
    expect(b.probe?.item).toBe('plain');
    place(b, 'plain', 'right');
    expect(b.probe).toBeUndefined();
    expect(b.partial.plain).toBeGreaterThan(24);
    expect(take(b)!.passed).toBe(false);
    dip(b, 'plain');
    sample(b, dwell);
    expect(take(b)!.passed).toBe(true);
  });

  it('uses exactly one observed spot at a time for both the hand and the line', () => {
    const b = board(4);
    place(b, 'gold', 'lamp');
    place(b, 'plain', 'blanket');
    place(b, 'short', 'fire');
    const t = check(b);
    expect(cause(t, .5)?.site).toBe('blanket');
    expect(cause(t, 5)?.site).toBe('lamp');
    expect(cause(t, 100)?.site).toBe('lamp');
  });

  it('conserves heat in both directions until the bath and the stone meet, with no extra water', () => {
    expect(tray[5]).toEqual(['stone']);
    for (const spot of ['home' as const, ...sites(5)]) {
      const b = board(5);
      place(b, 'stone', spot);
      place(b, 'short', 'right');
      expect(b.at.short).toBeUndefined();
      const shot = check(b);
      const { mixed, toy } = shot.evidence;
      const mass = 8;
      const mid = shot.frame(shot.contactAt + .62);
      expect(mid.stone!.direction).toBe(Math.sign(mixed - toy!.supply));
      expect(shot.frame(shot.contactAt - .01).stone!.direction).toBe(0);
      expect(shot.passed).toBe(spot === 'stove');
      expect(shot.pouring).toBe(false);
      expect(shot.frame(shot.contactAt + .4).stone!.direction).toBe(shot.passed ? -1 : 1);
      let diff = Infinity;
      for (let i = 0; i <= 56; i++) {
        const f = shot.frame(shot.contactAt + (shot.meetAt - shot.contactAt) * i / 56);
        const stone = f.stone!.reading;
        expect(f.water.parts).toBe(mass);
        expect(mass * f.reading + stoneCapacity * stone).toBeCloseTo(mass * mixed + stoneCapacity * toy!.supply);
        expect(Math.abs(f.reading - stone)).toBeLessThanOrEqual(diff);
        diff = Math.abs(f.reading - stone);
      }
      const meet = shot.frame(shot.meetAt);
      expect(meet.reading).toBe(meet.stone!.reading);
      expect(meet.stone!.direction).toBe(0);
      expect(shot.frame(shot.end).reading).toBe(meet.reading);
    }
    expect(exchange({ parts: 8, celsius: 30 }, 30, .85)).toEqual({ water: { parts: 8, celsius: 30 }, stone: 30 });
  });
});

describe('The paper strip and the last shot', () => {
  it('opens the second pour on the rising stroke and preserves the original reading on replay', () => {
    for (const draw of [.1, .4, .8]) {
      const b = board(6, draw);
      const film = check(b);
      expect(film.toe).toBe(true);
      const next = afterToe(b, film);
      const ink = paper(next)!;
      expect(ink.reading).toBeCloseTo(film.frame(film.end).reading);
      expect(ink.reading).toBeGreaterThan(30);
      const actual = bathWater(next).celsius;
      expect(ink.reading).toBeLessThan(actual);
      const correction = actual > 38.5 ? 'short' : actual < 36 ? 'red' : 'cup';
      place(next, correction, 'right');
      const early = check(next);
      expect(early.evidence.early).toBe(true);
      expect(early.passed).toBe(false);
      expect(early.mood).toBe('right');
      expect(early.frame(0).reading).toEqual(ink.reading);
      expect(early.evidence.recorded?.atClap).toBe(ink.reading);
      let prev = ink.reading;
      for (let tick = 0; tick < 25; tick++) {
        runPen(next, .1);
        const curr = paper(next)!.reading;
        expect(curr).toBeGreaterThan(prev);
        expect(curr).toBeLessThan(actual);
        prev = curr;
      }
      runPen(next, stroke - next.pen - .001);
      expect(waiting(next)).toBe(true);
      expect(runPen(next, .002)).toBe(true);
      expect(runPen(next, flat)).toBe(false);
      expect(next.pen).toBe(flat);
      expect(paper(next)!.reading).toBe(actual);
      expect(waiting(next)).toBe(false);
      expect(early.frame(0).reading).toEqual(ink.reading);
      for (const id of refills(6)) {
        place(next, id, 'right');
        const shot = check(next);
        expect(shot.evidence.early).toBe(false);
        expect(shot.passed).toBe(id === correction);
      }
    }
  });

  it('requires a plan for both actors and plays the wave only for a double pass', () => {
    let wins = 0;
    const outcomes = new Set();
    for (const a of tray[7]) for (const c of tray[7]) {
      if (a === c) continue;
      for (const x of ['left', 'stove', 'fire'] as const) for (const y of ['right', 'stove', 'fire'] as const) {
        if (x === y) continue;
        const b = board(7);
        place(b, a, 'left');
        place(b, a, x);
        expect(take(b)).toBeUndefined();
        place(b, c, 'right');
        place(b, c, y);
        expect(seat(b, a)).toBe('left');
        expect(seat(b, c)).toBe('right');
        const film = check(b);
        const small = film.evidence.second!;
        outcomes.add(film.mood + small.mood);
        expect(film.passed).toBe(film.mood === 'right' && small.mood === 'right');
        expect(film.frame(film.reactAt).half?.ready).toBe(false);
        expect(film.frame(film.waveAt).half?.ready).toBe(true);
        expect(film.frame(film.end).wave > 0).toBe(film.passed);
        if (film.passed) {
          expect([a, c]).toEqual(['gold', 'short']);
          expect([x, y]).toEqual(['fire','stove']);
          wins++;
        }
      }
    }
    expect(outcomes).toContain('coldright');
    expect(outcomes).toContain('rightcold');
    expect(outcomes).toContain('coldhot');
    expect(wins).toBe(1);
  });

  it('carries the rack reservation between heaters, swaps actors, and frees a place when emptied', () => {
    const b = board(7);
    place(b, 'gold', 'fire');
    place(b, 'short', 'stove');
    expect(b.routes).toEqual({});
    expect(full(b)).toBe(false);
    place(b, 'gold', 'left');
    expect(full(b)).toBe(false);
    place(b, 'short', 'right');
    expect(full(b)).toBe(true);
    expect(check(b).passed).toBe(true);
    place(b, 'short', 'fire');
    expect(b.at.gold).toBe('stove');
    expect(check(b).passed).toBe(false);
    place(b, 'gold', 'right');
    expect(b.at.gold).toBe('stove');
    expect(b.routes.short).toBe('left');
    expect(check(b).passed).toBe(false);
    place(b, 'cup', 'left');
    expect(b.routes.short).toBeUndefined();
    place(b, 'cup', 'home');
    expect(full(b)).toBe(false);
    place(b, 'short', 'fire');
    expect(full(b)).toBe(false);
    place(b, 'short', 'left');
    place(b, 'short', 'right');
    place(b, 'gold', 'fire');
    expect(check(b).passed).toBe(true);
  });
});
