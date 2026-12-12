import { describe, expect, it } from 'vitest';
import { cursor } from '../../kit/run';
import { parts } from '../../sim/stunt';
import { direct, finished, insert, repair } from './direction';
import { fresh } from './progress';
import { absent, correct, cycle, final, lessons, need, test, total, verdict, waves } from './rules';

describe('Three waves on the pie set', () => {
  it('uses two rehearsals, three moving shots and one blind take', () => {
    expect(Array.from({ length: total }, (_, i) => cursor(waves, i)?.wave)).toEqual([0, 0, 1, 1, 1, 2]);
    expect(cursor(waves, final)?.blind).toBe(true);
    expect(cursor(waves, total)).toBeNull();
    for (const done of [0, 1]) {
      const s = { ...fresh(1), done };
      expect(direct(s, 20, 4).lead?.part).toBe(lessons[done]);
      expect(direct(s, 20, 4).focus).toBeUndefined();
      expect(verdict(s)).toBe('loose');
      s.connected = true;
      expect(verdict(s)).toBe('right');
    }
  });
  it('uses a body cue before the insert and accepts one ordered pair out of 25 per running shot', () => {
    const seen = new Set();
    for (let done = lessons.length; done < final; done++) {
      const [a, b] = need(done), s = { ...fresh(1), done, elapsed: 14 };
      seen.add(a); seen.add(b);
      expect(direct(s, 1, 1).cue).toBe(a);
      expect(verdict(s)).toBe('early');
      s.actions.push(a);
      expect(direct({ ...s, showing: true }, insert / 2, 1).show).toBe(a);
      expect(direct(s, 1, 1).cue).toBe(b);
      const pairs = parts.flatMap(first => parts.map(second => [first, second]));
      expect(pairs.filter(actions => verdict({ ...s, actions }) === 'right')).toEqual([[a, b]]);
      s.actions.push(b);
      expect(verdict({ ...s, elapsed: 12.999 })).toBe('early');
      expect(verdict({ ...s, elapsed: 13 })).toBe('right');
      expect(verdict({ ...s, elapsed: 15 })).toBe('late');
    }
    expect(seen).toEqual(new Set(parts));
  });
  it('offers exactly one failed action and one winning pair in every layout', () => {
    const tested = new Map(parts.map(p => [p, new Set<number>()]));
    for (let i = 0; i < cycle; i++) {
      const plan = test(i);
      const pair = parts.flatMap(suspect => [0, 1, 2].map(choice => ({ suspect, choice })));
      const hits = pair.filter(({ suspect, choice }) => correct(plan, suspect, choice));
      expect(new Set(plan.prints).size).toBe(3);
      expect(hits).toHaveLength(1);
      expect(hits[0].suspect).toBe(plan.fault);
      expect(plan.prints.filter(x => absent(plan.fault, x))).toHaveLength(1);
      expect(test((i + 1) % cycle).fault).not.toBe(plan.fault);
      tested.get(plan.fault)!.add(hits[0].choice);
    }
    for (const slots of tested.values()) expect(slots).toEqual(new Set([0, 1, 2]));
  });
  it('keeps the same shoe grounded by different faults, then visibly reconnects the actual failed part', () => {
    for (const roll of [0, 1]) {
      const s = { ...fresh(1, roll), done: final, choice: 1, suspect: 'air' as const };
      const before = direct(s, 1, 1.28);
      expect(before.cover).toBe(1);
      expect(before.effort).toBeCloseTo(1);
      expect(before.fault).toBe(roll ? 'reel' : 'frame');
      expect(before.stance?.feet[1][1]).toBeCloseTo(6.07);
      const shot = { ...s, result: verdict(s) };
      expect(direct(shot, 1, 0).close).toBe(test(roll).prints[1]);
      const reveal = direct(shot, 4.38, 0);
      expect(reveal.cover).toBe(0);
      expect(reveal.mark).toBe(before.fault);
      expect(reveal.stance?.feet[1]).toEqual(before.stance?.feet[1]);
      expect(reveal.tendon).toBeCloseTo(roll ? 0 : 1, 1);
      const fixed = direct(shot, repair + 1.38, 0);
      expect(fixed.fault).toBeNull();
      expect(fixed.stance!.feet[1][1]).toBeGreaterThan(10);
      expect(finished(shot, 4)).toBe(false);
      expect(finished(shot, 9.5)).toBe(true);
    }
  });
});
