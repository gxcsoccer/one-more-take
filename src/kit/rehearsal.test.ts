import { describe, expect, it } from 'vitest';
import { idleHand, rehearsal } from './rehearsal';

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
  it('gives a quiet interval and repeats every five idle seconds', () => {
    expect(idleHand(0.5)).toEqual(idleHand(5.5));
    expect(idleHand(0.5)).toEqual(idleHand(15.5));
    expect(idleHand(3.5)).toBeNull();
    expect(idleHand(-0.1)).toBeNull();
  });
});
