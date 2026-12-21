import { describe, expect, it } from 'vitest';
import { levels as grow } from '../games/grow/levels';
import { levels as shadow } from '../games/light/levels';
import { sightLevels } from '../games/light/sight-levels';
import { heat, matter } from '../games/elements/world';
import { levels as body } from '../games/body/levels';
import { worlds } from './worlds';
import { worldBook, progress } from '../kit/world';

describe('world trail', () => {
  it('has exactly the playable levels, in order', () => {
    expect(worlds.map((w) => [w.id, w.count])).toEqual([
      ['grow', grow.length],
      ['light', shadow.length + sightLevels.length],
      ['matter', matter.length],
      ['heat', heat.length],
      ['body', body.length],
    ]);
  });
  it.each(worlds)('reads the best run in the current $id book without writing a new record', (w) => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) };
    const book = worldBook(w.id, w.count, undefined, store, w.version);
    expect(progress(w, store).next).toBe(1);
    expect(data.size).toBe(0);
    book.save(1, 3);
    book.save(1, 1);
    book.save(2, 2);
    const before = [...data];
    const p = progress(w, store);
    expect(p.stars.slice(0, 3)).toEqual([3, 2, 0]);
    expect(p.next).toBe(2);
    expect([...data]).toEqual(before);
    for (let i = 2; i <= w.count; i++) book.save(i, 3);
    expect(progress(w, store).next).toBe(1);
  });
  it('ignores retired books and still opens without storage', () => {
    const getItem = (k: string) => (k === 'omt.world.light.v1' ? '[{"best":3}]' : null);
    const unavailable = () => {
      throw new Error('blocked');
    };
    for (const read of [getItem, unavailable]) {
      expect(progress(worlds[1], { getItem: read, setItem: unavailable }).stars.every((n) => !n)).toBe(true);
    }
  });
});
