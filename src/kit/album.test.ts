import { afterEach, expect, it, vi } from 'vitest';
import { Album } from './album';
import { openBook, photoKey } from './save';

afterEach(() => vi.unstubAllGlobals());
const still = 'data:image/jpeg;base64,QUJD', interview = 'data:image/jpeg;base64,REVG';

function storage() {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => data.delete(key),
  };
  vi.stubGlobal('localStorage', store);
  return { data, store };
}

it('keeps the three take stills and three interviews in the same run and storage key', () => {
  const { data } = storage();
  const album = new Album('film', 20);
  for (let i = 0; i < 3; i++) {
    album.add(i, still, 'takes');
    album.add(i, interview);
  }
  expect([...data.keys()]).toEqual([photoKey('film')]);
  const saved = new Album('film', 20);
  expect(saved.takes).toEqual([still, still, still]);
  expect(saved.prints).toEqual([interview, interview, interview]);
  expect(new Album('film', 21).takes.some(Boolean)).toBe(false);
  expect(new Album('film', 21).prints.some(Boolean)).toBe(false);
});

it('reads old albums, leaves gaps and rejects invalid or oversized images on both strips', () => {
  const { data } = storage();
  data.set(photoKey('film'), JSON.stringify({ run: 2, prints: [still] }));
  expect(new Album('film', 2).prints).toEqual([still, '', '']);
  const row = ['https://example.invalid/', still, still + 'A'.repeat(120000), interview];
  data.set(photoKey('film'), JSON.stringify({ run: 2, prints: row, takes: row }));
  const loaded = new Album('film', 2);
  expect(loaded.takes).toEqual(['', still, '']);
  expect(loaded.prints).toEqual(['', still, '']);
});

it('can recover a checkpoint by freeing both strips without touching other albums', () => {
  const { data, store } = storage();
  const album = new Album('film', 20);
  album.add(0, still, 'takes');
  album.add(1, interview);
  new Album('other', 20).add(0, still);
  const book = openBook('film', raw => raw as { run: number }, {
    ...store, setItem(key, value) {
      if (data.has(photoKey('film'))) throw new DOMException('Full', 'QuotaExceededError');
      store.setItem(key, value);
    },
  });
  book.write({ run: 20 });
  expect(openBook('film', raw => raw, store).checkpoint).toEqual({ run: 20 });
  expect(data.has(photoKey('film'))).toBe(false);
  expect(new Album('other', 20).prints[0]).toBe(still);
  expect(album.takes[0]).toBe(still);
});
