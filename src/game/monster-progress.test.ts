import { describe, expect, it } from 'vitest';
import { openBook } from '../kit/save';
import { stars } from '../kit/stars';
import { monster } from './monster';
import { checkpointOf, freshStats, nextUp, total, type Checkpoint } from './monster-progress';

const example = (): Checkpoint => ({
  run: 123, pair: { lampZ: 66, duckX: 1 }, waveStart: { time: 20, woke: 2 },
  stats: { ...freshStats(), time: 25, woke: 2, scared: 13, shots: 1 },
  woken: [], pending: true, advice: '', attempt: 1,
});

describe('continuing a take', () => {
  it('resumes at the first unfinished window, even across a cut', () => {
    expect(nextUp(0)).toEqual({ wave: 0, target: 0, blind: false });
    expect(nextUp(4)).toEqual({ wave: 1, target: 0, blind: false });
    expect(nextUp(8)).toEqual({ wave: 2, target: 0, blind: false });
    expect(nextUp(12)).toEqual({ wave: 3, target: 0, blind: false });
    expect(nextUp(13)).toEqual({ wave: 3, target: 1, blind: true });
    expect(nextUp(total)).toBeNull();
  });

  it('keeps a revealed correction and resumes the unanswered reporters', () => {
    const c = example();
    c.pending = false;
    c.advice = 'left';
    expect(checkpointOf(c)).toEqual(c);
    c.attempt = 0;
    c.advice = '';
    Object.assign(c.stats, { scared: total, shots: 6, first: 3, asked: 1, right: 1 });
    expect(checkpointOf(c)).toEqual(c);
  });

  it('rejects mismatched shots, meter counts, off-track toys and bad totals', () => {
    const c = example();
    for (const patch of [{ pair: { lampZ: 20, duckX: 1 } }, { run: 0 },
      { woken: [true, true] }, { advice: 'closer' }, { pending: 1 }, { attempt: 0 },
      { attempt: 2 }, { waveStart: { time: 32, woke: 0 } }]) {
      expect(checkpointOf({ ...c, ...patch })).toBeNull();
    }
    for (const patch of [{ scared: 12 }, { scared: total + 1 }, { time: NaN }, { shots: -1 },
      { asked: 1 }, { right: 1 }, { woke: 0 }, { scared: 14 }, { first: 1 }, { shots: 2 }]) {
      expect(checkpointOf({ ...c, stats: { ...c.stats, ...patch } })).toBeNull();
    }
  });
});

describe('the take book', () => {
  const entry = { run: 123, shot: 'monster-dark', kind: 'take' as const, objectives: ['L04'] };
  it('writes a pending reveal together with its attempt, leaving both legacy keys alone', () => {
    const old = '{"scenes":{"01":{"takeNo":4},"02":{"takeNo":3}}}';
    const data = new Map([['omt.save.v1', old], ['omt.evidence.v2', '[]']]);
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) };
    const book = openBook('monster', checkpointOf, store);
    expect(book.checkpoint).toBeNull();
    book.record(entry);
    expect(data.size).toBe(2);
    book.write(example());
    const next = openBook('monster', checkpointOf, store);
    expect(next.checkpoint).toEqual(example());
    expect(next.forRun(123)).toHaveLength(1);
    expect(next.forRun(124)).toHaveLength(0);
    expect(data.get('omt.save.v1')).toBe(old);
    expect(data.get('omt.evidence.v2')).toBe('[]');
    expect(data.size).toBe(3);
  });
  it('drops unreadable or incompatible versions', () => {
    for (const s of ['{', 'null', '[]', ...[0, 2].map(v => JSON.stringify({ v, checkpoint: example(), entries: [] }))]) {
      const b = openBook('monster', checkpointOf, { getItem: () => s, setItem: () => {} });
      expect(b.checkpoint).toBeNull();
      expect(b.forRun(123)).toHaveLength(0);
    }
  });
  it('can still review the whole active shoot in memory if device storage is blocked', () => {
    const unavailable = () => { throw new Error('blocked'); };
    const b = openBook('monster', checkpointOf, { getItem: unavailable, setItem: unavailable });
    for (let i = 1; i <= 501; i++) b.record({ ...entry, data: { attempt: i } });
    b.write(example());
    expect(b.forRun(123)).toHaveLength(501);
    expect(b.checkpoint).toEqual(example());
  });
});

it('awards completion, quiet play, then first predictions regardless of retakes or reporters', () => {
  expect(stars(monster.stars, 6, 4)).toBe(1);
  expect(stars(monster.stars, 4, 2)).toBe(2);
  expect(stars(monster.stars, 5, 3)).toBe(3);
  expect(stars(monster.stars, 0, 0)).toBe(2);
});
