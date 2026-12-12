import { describe, expect, it } from 'vitest';
import { canCut, expose, mark, replaceTray, rescue, retake, win } from './evidence';
import { book, checkpointOf, fresh, guided, type Save } from './progress';
import { emits } from './rules';

function predict(s: Save, correct: boolean) {
  s.moved = true;
  s.picks = s.lineup.map(emits);
  if (!correct) s.picks[1] = !s.picks[1];
  expose(s);
}

describe('the blackout take book', () => {
  it('keeps the four rescues across two misses and caps the third with observed clues', () => {
    const s = fresh(1);
    retake(s, 'wake');
    retake(s, 'flat');
    expect(s.stats).toMatchObject({ woke: 1, flat: 1 });
    expect(s.attempts).toBe(2);
    for (let i = 0; i < 4; i++) rescue(s);
    expect(s.stats.found).toBe(4);
    for (const n of [1, 2]) {
      const tray = s.lineup;
      expect(guided(s)).toBe(false);
      expect(canCut(s)).toBe(false);
      for (const i of s.lineup.keys()) {
        mark(s, i);
        expect(s.picks[i]).toBe(true);
        mark(s, i);
        expect(s.picks[i]).toBe(false);
        mark(s, i);
        expect(s.picks[i]).toBe(true);
      }
      expect(canCut(s)).toBe(true);
      predict(s, false);
      expect(win(s)).toBe(false);
      expect(s.stats.shots).toBe(n);
      expect(checkpointOf(structuredClone(s))).toEqual(s);
      expect(canCut(s)).toBe(false);
      const locked = [...s.picks];
      mark(s, 2);
      expect(s.picks).toEqual(locked);
      replaceTray(s);
      expect(s.picks.every(p => p === null)).toBe(true);
      expect(s.lineup.some(k => !tray.includes(k))).toBe(true);
      expect(checkpointOf(s)).toBe(s);
    }
    expect(guided(s)).toBe(true);
    for (const [i, item] of s.lineup.entries()) {
      expect(s.observed[item]).toBe(emits(item));
      mark(s, i);
      if (emits(item)) mark(s, i);
      expect(canCut(s)).toBe(false);
      expect(checkpointOf(structuredClone(s))).toEqual(s);
      mark(s, i);
    }
    expect(canCut(s)).toBe(true);
    expect(s.stats.found).toBe(4);
    expose(s);
    expect(win(s)).toBe(true);
    replaceTray(s);
    expect(s.exposed).toBe(true);
    rescue(s);
    expect(s.stats).toMatchObject({ found: 5, shots: 3, first: 0 });
    expect(checkpointOf(s)).toBe(s);
    const log = book.forRun(s.run);
    expect(log.filter(e => e.kind === 'got-shot')).toHaveLength(5);
    const observed = log.filter(e => e.shot === 'blackout-prediction');
    expect(observed).toHaveLength(15);
    expect(observed.filter(e => e.data?.correct === false)).toHaveLength(2);
    expect(observed.filter(e => e.data?.assisted)).toHaveLength(5);
    for (const e of observed) expect(e.data?.correct).toBe(e.data?.observed === e.data?.prediction);
  });

  it('restores partial choices and an exact first prediction, then awards it only once', () => {
    const s = fresh(2);
    s.stats.found = 4; s.moved = true;
    s.picks[0] = false;
    expect(checkpointOf(s)).toBe(s);
    predict(s, true);
    expect(checkpointOf(s)).toBe(s);
    expect(s.stats.first).toBe(1);
    expect(checkpointOf({ ...s, exposed: false })).toBeNull();
    rescue(s);
    expect(s.stats.found).toBe(5);
    expect(checkpointOf(s)).toBe(s);
    expect(checkpointOf({ ...s, stats: { ...s.stats, first: 0 } })).toBeNull();
  });

  it('rejects old, partial or impossible saves before they reach the scene', () => {
    const s = fresh(3);
    expect(checkpointOf(s)).toBe(s);
    for (const raw of [null, {}, { run: 1 }, { ...s, charge: -2 }, { ...s, moved: 1 },
      { ...s, rig: { ...s.rig, aim: { x: Infinity, y: 4 } } }, { ...s, lineup: Array(5).fill('jar') },
      { ...s, lineup: ['duck', 'moon', 'ball', 'mirror', 'star'] }, { ...s, picks: [true, null, null, null, null] },
      { ...s, observed: { jar: false } }, { ...s, stats: { ...s.stats, asked: 1 } }]) {
      expect(checkpointOf(raw)).toBeNull();
    }
    s.stats.found = 4;
    predict(s, false);
    expect(checkpointOf({ ...s, stats: { ...s.stats, found: 5 } })).toBeNull();
    expect(checkpointOf({ ...s, stats: { ...s.stats, shots: 2 } })).toBeNull();
  });
});
