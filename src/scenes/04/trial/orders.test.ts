import { describe, expect, it } from 'vitest';
import { afterToe, board, cause, flat, initial, needsFullExposure, openAt, orders, paper, parts, penReading, place, refills,
  reshoot, runPen, stroke, take, tray, waiting, type Board, type Item, type Jug, type Source } from './model';

function pour(b: Board, jug: Item) {
  place(b, jug, 'right');
  return take(b)!;
}

describe('The two pours', () => {
  it('gives each first jug a different remedy on every deal, including a tiny cup', () => {
    const deals = [board(3), reshoot(board(3), 0), reshoot(board(3), .99)];
    const expected = [
      ['52/37.3/cup/37.0', '60/40.0/mint/37.5', '70/43.3/sea/37.5'],
      ['68/42.7/sea/37.0', '53/37.7/cup/37.3', '59/39.7/mint/37.3'],
      ['61/40.3/mint/37.8', '69/43.0/sea/37.3', '51/37.0/cup/36.7'],
    ];
    for (const [index, deal] of deals.entries()) {
      const rows = [];
      for (const jug of ['plain', 'gold', 'red'] as const) {
        const b = structuredClone(deal);
        const first = pour(b, jug);
        const supply = initial(b, jug);
        const total = 8 * 30 + 4 * supply;
        expect(first.evidence.after).toBeCloseTo(total / 12, 10);
        const second = afterToe(b, first);
        const wins = [];
        for (const id of refills(3)) {
          const shot = pour(second, id);
          const exact = (total + parts(id) * initial(b, id)) / (12 + parts(id));
          expect(shot.evidence.interim).toBe(first.evidence.after);
          expect(shot.frame(shot.end).reading).toBeCloseTo(exact, 10);
          expect(shot.passed).toBe(exact >= 36 && exact <= 38.5);
          if (shot.passed) wins.push([supply, first.evidence.after.toFixed(1), id, exact.toFixed(1)].join('/'));
        }
        expect(wins).toHaveLength(1);
        rows.push(wins[0]);
      }
      expect(rows).toEqual(expected[index]);
    }
  });

  it('never reuses a first temperature, a settled reading or a refill from the toe test on the paper strip', () => {
    const toe = board(3);
    const used = [toe, reshoot(toe, 0), reshoot(toe, .99)].flatMap(b => tray[3].map(j => initial(b, j)));
    const supplies = (b: Board) => refills(b.level).map(j => initial(b, j));
    const rows = [];
    for (const draw of [0, .5, .99]) {
      const b = board(6, draw);
      const supply = initial(b, 'gold');
      expect(used).not.toContain(supply);
      for (const c of supplies(b)) expect(supplies(toe)).not.toContain(c);
      const first = take(b)!;
      const next = afterToe(b, first);
      const early = paper(next)!.reading;
      expect(early).toBeLessThan(36);
      expect(next.pen).toBe(openAt);
      expect(stroke - next.pen).toBeGreaterThan(4.5);
      const total = 8 * 30 + 4 * supply;
      // One frame before the stop at 20 Hz, even the last decimal must still be changing.
      expect(penReading(total / 12, stroke - .05).toFixed(1)).not.toBe((total / 12).toFixed(1));
      const wins = [];
      for (const id of refills(6)) {
        const test = structuredClone(next);
        const premature = pour(test, id);
        expect(premature.passed).toBe(false);
        expect(premature.evidence.recorded?.atClap).toBe(early);
        runPen(test, flat);
        const settled = paper(test)!.reading;
        expect(settled).toBeCloseTo(total / 12, 10);
        const shot = take(test)!;
        const exact = (total + parts(id) * initial(b, id)) / (12 + parts(id));
        const end = shot.frame(shot.end);
        expect(shot.evidence.recorded?.atClap).toBe(settled);
        expect(shot.evidence.after).toBe(premature.evidence.after);
        expect(end.reading).toBeCloseTo(exact, 10);
        expect(end.ink!.pen + end.ink!.elapsed).toBeLessThan(9);
        expect(shot.passed).toBe(exact >= 36 && exact <= 38.5);
        if (shot.passed) wins.push([supply, early.toFixed(1), settled.toFixed(1), id, end.reading.toFixed(1)].join('/'));
      }
      expect(wins).toHaveLength(1);
      rows.push(wins[0]);
    }
    expect(rows).toEqual(['41/30.7/33.7/red/37.5', '54/31.6/38.0/cup/37.6', '65/32.3/41.7/short/37.7']);
  });

  it('can look just right while the pen is climbing and still need the colder jug', () => {
    const b = board(6, .99);
    const next = afterToe(b, take(b)!);
    runPen(next, 3.35 - openAt);
    const seen = paper(next)!.reading;
    expect(seen).toBeGreaterThan(36);
    expect(seen).toBeLessThan(38.5);
    expect(waiting(next)).toBe(true);
    const hasty = pour(next, 'cup');
    expect(hasty.evidence.early).toBe(true);
    expect(hasty.mood).toBe('hot');
    runPen(next, flat);
    expect(paper(next)!.reading).toBeGreaterThan(38.5);
    expect(pour(next, 'short').passed).toBe(true);
    expect(hasty.evidence.recorded?.atClap).toBe(seen);
  });
});

describe('A new photo from the album', () => {
  it('draws a different order from any completed variant, without changing the original board', () => {
    for (const n of [1, 3, 6] as const) {
      const base = board(n, 0);
      for (const b of [base, reshoot(base, 0), reshoot(base, .99)]) {
        const old = structuredClone(b);
        const alternatives = [reshoot(b, 0), reshoot(b, .5)];
        expect(new Set([b, ...alternatives].map(a => a.variant)).size).toBe(3);
        for (const next of alternatives) {
          for (const jug of tray[n]) {
            if (n === 1) expect(next.hot).not.toBe(b.hot);
            else expect(initial(next, jug)).not.toBe(initial(b, jug));
          }
          expect(next.first).toBeUndefined();
          expect(next.reads).toEqual({});
          expect(next.pen).toBe(0);
          place(next, next.order[0], 'right');
        }
        expect(b).toEqual(old);
      }
    }
    for (const n of [2, 4, 5] as const) expect(reshoot(board(n))).toEqual(board(n));
  });

  it('keeps each actor in place and swaps the whole order, with one solution both ways', () => {
    const first = board(7);
    const second = reshoot(first);
    expect(orders(second)).toEqual({ left: orders(first).right, right: orders(first).left });
    const spots = [undefined, ...tray[7]];
    const shots = [first, second];
    for (const [i, deal] of shots.entries()) {
      const wins = [];
      let attempts = 0;
      for (const left of tray[7]) for (const right of tray[7]) {
        if (left === right) continue;
        // The spare jug can occupy a heater, but must never pour.
        for (const fire of spots) for (const stove of spots) {
          if (fire && fire === stove) continue;
          const b = structuredClone(deal);
          place(b, left, 'left');
          place(b, right, 'right');
          if (fire) place(b, fire, 'fire');
          if (stove) place(b, stove, 'stove');
          const shot = take(b)!;
          const { evidence: e } = shot;
          const f = shot.frame(shot.end);
          const other = e.second!;
          expect(e.pours).toHaveLength(2);
          expect([e.before, other.before]).toEqual(i ? [24, 26] : [26, 24]);
          expect([e.band.low, other.band.low]).toEqual(i ? [29, 36] : [36, 29]);
          for (const p of e.pours) {
            const goal = p.slot === 'left' ? e : other;
            const actual = (8 * goal.before + p.supply * p.amount) / (8 + p.amount);
            expect(goal.after).toBeCloseTo(actual, 10);
            expect(p.slot === 'left' ? f.reading : f.half?.reading).toBeCloseTo(actual, 10);
            expect(goal.mood === 'right').toBe(actual >= goal.band.low && actual <= goal.band.high);
          }
          expect(shot.passed).toBe(f.wave > 0);
          if (shot.passed) {
            wins.push([left, right, fire, stove]);
            expect(reshoot(e)).toEqual(shots[1 - i]);
          } else expect(cause(shot)?.item).toBe(e.mood === 'right' ? right : left);
          attempts++;
        }
      }
      expect(attempts).toBe(78);
      expect(wins).toEqual([[i ? 'short' : 'gold', i ? 'gold' : 'short', 'gold', 'short']]);
    }
  });
});

describe('First view of an idea', () => {
  it('gives a new heating comparison and the first reversed flow their full time, even on a retry', () => {
    const heated = (jug: Jug, source: Source) => {
      const b = board(4);
      place(b, jug, source);
      return take(b)!;
    };
    const cold = board(5);
    const forward = take(cold)!;
    place(cold, 'stone', 'stove');
    const back = take(cold)!;
    const history = [take(board(4))!.evidence, forward.evidence];
    const fire = heated('gold', 'fire');
    expect(needsFullExposure(fire, history)).toBe(true);
    history.push(fire.evidence);
    expect(needsFullExposure(heated('plain', 'fire'), history)).toBe(false);
    expect(needsFullExposure(heated('short', 'fire'), history)).toBe(true);
    expect(needsFullExposure(heated('gold', 'stove'), history)).toBe(true);
    expect(needsFullExposure(back, history)).toBe(true);
    expect(back.frame(back.contactAt).stone?.direction).toBe(-1);
    expect(back.meetAt - back.contactAt).toBeGreaterThan(3);
    expect(needsFullExposure(back, [...history, back.evidence])).toBe(false);
  });
});
