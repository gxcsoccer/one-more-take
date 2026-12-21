import { describe, expect, it } from 'vitest';
import { read, opening, empty, connected, cost, rim, type Cue, type Track } from './hat';

describe('The twelve-light escapement', () => {
  it('lets one shoulder through, then both, with a fixed insulated pin', () => {
    const t = empty();
    for (const n of [0, 1, 2, 3]) {
      t[0] = n;
      const s = read(t);
      expect(s.diameter).toBeCloseTo(40 + 0.008 * n, 6);
      expect(s.pin).toBeCloseTo([15.598, 15.598, 13.048, 4.6265][n], 6);
      expect(connected(0, s)).toBe(n === 2);
    }
  });
  it('checks actual fork height and air-column travel against the pin and brim', () => {
    const low = read(empty());
    expect(low.level).toBeCloseTo(17.048);
    expect(low.air).toBe(7);
    expect(low.lift).toBeCloseTo(11.95557, 4);
    const high = read([2, -2, 3, 0, 0]);
    expect(high.level).toBeCloseTo(high.pin, 7);
    expect(high.air).toBeCloseTo(7.71636, 4);
    expect(high.lift).toBeCloseTo(rim);
    expect(high.lamps).toBe(5);
  });
  it('keeps both sides of the phase change at zero, including a half step in motion', () => {
    const track: Track = [2, -2, 3, 0, 0];
    for (const [i, [freeze, thaw, ice]] of [
      [0, 0, 0],
      [-1, 0, 0],
      [-2, 0, 0.5],
      [-3, 0, 1],
      [-3, 1, 0.5],
      [-3, 2, 0],
    ].entries()) {
      track[3] = freeze;
      track[4] = thaw;
      const s = read(track);
      expect(s.water).toBe(i ? 0 : 10);
      expect(s.ice).toBeCloseTo(ice);
      expect(s.lamps).toBe(5 - i);
    }
    expect(read([2, -2, 3, -1.5, 0]).ice).toBeCloseTo(0.25);
    expect(read([2, -2, 3, -3, 1.5]).ice).toBeCloseTo(0.25);
  });
  it('checks each physical handoff independently over all 7776 plans', () => {
    const valid: Track[] = [];
    const options = [-3, -2, -1, 1, 2, 3];
    for (let i = 0; i < 6 ** 5; i++) {
      const plan = empty().map((_, j) => options[Math.floor(i / 6 ** j) % 6]) as Track;
      let all = true;
      const partial = empty();
      for (let j = 0; j < 5; j++) {
        partial[j] = plan[j];
        if (cost(partial) > 12 || !connected(j as Cue, read(partial, opening))) {
          all = false;
          break;
        }
      }
      if (all) valid.push(plan);
    }
    expect(valid).toEqual([[2, -2, 3, -3, 2]]);
  });
});
