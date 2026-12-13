import { describe, expect, it } from 'vitest';
import { idleCue, rehearsal } from './rehearsal';

describe('A ten-second rehearsal', () => {
  it('winds the first outcome back before moving anything, then points at the switch', () => {
    expect(rehearsal(0)?.danger).toBe(0);
    expect(rehearsal(3.66)?.danger).toBe(1);
    expect(rehearsal(4.16)?.rewinding).toBe(true);
    expect(rehearsal(4.72)?.danger).toBe(0);
    expect(rehearsal(5.58)?.hand).toBe('move');
    expect(rehearsal(6.6)?.drag).toBe(1);
    expect(rehearsal(7.22)?.hand).toBe('press');
    expect(rehearsal(7.61)?.pressed).toBe(true);
    expect(rehearsal(9.5)?.safe).toBe(1);
    expect(rehearsal(10)).toBeNull();
  });
  it('waits twelve seconds and pulses every movable prop together without a destination', () => {
    for (const misses of [0, 1, 2, 9]) {
      for (const age of [-0.1, 0, 5, 7, 10, 11.99])
        expect(idleCue(age, misses, false)).toEqual({ pulse: 0, point: false });
      expect(idleCue(12.5, misses, false)).toEqual({ pulse: 1, point: false });
      expect(idleCue(18.5, misses, false)).toEqual(idleCue(12.5, misses, false));
      for (const age of [13, 14, 19, 25, 31]) expect(idleCue(age, misses, false)).toEqual({ pulse: 1, point: false });
      expect(idleCue(15, misses, false)).toEqual({ pulse: 0, point: false });
    }
  });
  it('rests only on the marked cause of a repeated miss', () => {
    expect(idleCue(20, 1, true)).toEqual({ pulse: 0, point: false });
    expect(idleCue(0.1, 2, true).point).toBe(false);
    expect(idleCue(0.6, 2, true)).toEqual({ pulse: 0, point: true });
    expect(idleCue(24.5, 3, true)).toEqual({ pulse: 0, point: true });
  });
});
