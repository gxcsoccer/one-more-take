import { describe, expect, it, vi } from 'vitest';
import csv from '../../docs/curriculum/P4-objectives.csv?raw';
import { challengeBook, worldBook } from '../kit/world';
import { report, clearRecords, bank } from './report';
import { readObjectives } from './worlds';
import { route } from './routes';

const { grow, light } = bank;
const objectives = readObjectives(csv);
function device() {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => map.set(key, value),
    removeItem: (key: string) => map.delete(key),
    key: (index: number) => [...map.keys()][index] ?? null,
  };
}

describe('parent records', () => {
  it('maps all cards to the current curriculum and rejects bad rows before publishing', () => {
    expect(objectives).toHaveLength(26);
    const ids = objectives.map((o) => o.id);
    for (const q of Object.values(bank).flat()) for (const id of q.objectives) expect(ids).toContain(id);
    expect(() => readObjectives(csv.replace('P01', 'P02'))).toThrow();
    expect(() => readObjectives(csv.replace('grow 1-6', 'grow 1-9'))).toThrow();
    expect(() => readObjectives(csv.replace('grow 1-6', 'absent 1'))).toThrow();
    expect(() => readObjectives(csv.trim().split('\n').slice(1).join('\n'))).toThrow();
  });
  it('credits a played level and a first answer separately, with no credit for an unopened card', () => {
    const store = device();
    const book = worldBook('light', 8, undefined, store, 2);
    book.save(1, 3);
    book.save(1, 1);
    const cards = challengeBook('grow', grow, store);
    const q = grow.find((c) => c.objectives.includes('I01'))!;
    cards.answer(q, 2);
    cards.answer(q, 0);
    const r = report(objectives, store);
    expect(r.rows[1]).toMatchObject({ played: 1, total: 3, answered: 0 });
    expect(r.rows[0]).toMatchObject({ played: 0, total: 0, answered: 1, score: 0 });
    expect(r.missed).toHaveLength(1);
    expect(r.missed[0]).toMatchObject({ question: q, choice: 2 });
    expect(r.covered).toContain('I01');
    expect(r.covered).toContain('L02');
    expect(r.covered.has('L01') || r.covered.has('P01')).toBe(false);
  });
  it('keeps earlier notes without inventing a time and sorts edited questions first', () => {
    const store = device();
    store.setItem('omt.world.heat.challenge.v1', JSON.stringify({ note: 'Old' }));
    const p = challengeBook('grow', grow, store);
    const l = challengeBook('light', light, store, 2);
    const clock = vi.spyOn(Date, 'now');
    try {
      clock.mockReturnValue(1);
      p.note = 'First';
      clock.mockReturnValue(2);
      l.note = 'Second';
      clock.mockReturnValue(3);
      p.answer(grow[0], 0);
      expect(report(objectives, store).notes.map((v) => v.at)).toEqual([2, 1, 0]);
      p.note = 'Updated';
      expect(report(objectives, store).notes.map((v) => v.text)).toEqual(['Updated', 'Second', 'Old']);
      p.note = '  ';
      expect(report(objectives, store).notes.map((v) => v.text)).toEqual(['Second', 'Old']);
    } finally {
      clock.mockRestore();
    }
  });
  it('clears only the world and challenge books, including earlier versions', () => {
    const store = device();
    const keep = ['omt.settings.v1', 'omt.world.other.v1', 'omt.world.grow.data.v1', 'outside'];
    for (const k of [
      ...keep,
      'omt.world.light.v1',
      'omt.world.light.v2',
      'omt.world.grow.challenge.v1',
      'omt.world.light.challenge.v2',
    ])
      store.setItem(k, 'saved');
    clearRecords(store);
    expect(store.length).toBe(keep.length);
    for (const k of keep) expect(store.getItem(k)).toBe('saved');
  });
});
it('preserves level, campaign, path and fragment on all old film bookmarks', () => {
  for (const [id, names] of Object.entries({
    grow: ['09', 'plant'],
    light: ['01', '02', '03', 'monster', 'blackout', 'wardrobe'],
    matter: ['07', '08', 'mail'],
    heat: ['04', '05', '06', 'bath', 'ice'],
    body: ['10', '11', 'stunt'],
  })) {
    for (const name of [id, ...names]) {
      const url = new URL('https://example.org/game/?scene=' + name + '&level=2&via=saved#here');
      expect(route(url)).toBe(id);
      expect(url.href).toBe('https://example.org/game/?scene=' + id + '&level=2&via=saved#here');
    }
  }
  expect(route(new URL('https://example.org/game/?scene=missing'))).toBe('hub');
  expect(route(new URL('https://example.org/game/?parent&scene=grow'))).toBe('parent');
});
