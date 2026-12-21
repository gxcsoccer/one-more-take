import { afterEach, expect, it, vi } from 'vitest';
import { counts, openBook, photoKey, settings, storeSettings, validTake, type SavedTake } from './save';

afterEach(() => vi.unstubAllGlobals());

it('starts in the device language and keeps an explicit choice across visits', () => {
  const store = { getItem: () => null, setItem: () => {} };
  for (const language of ['zh', 'zh-CN', 'zh-Hans-SG', 'zh-TW', 'ZH-hk']) {
    vi.stubGlobal('navigator', { language });
    expect(settings(store).lang).toBe('zh');
    expect(settings({ ...store, getItem: () => '{"lang":"en"}' }).lang).toBe('en');
    expect(settings({ ...store, getItem: () => 'malformed' }).lang).toBe('zh');
    expect(settings({ ...store, getItem() { throw new Error('denied'); } }).lang).toBe('zh');
  }
  for (const language of ['en-SG', 'fr-FR', '']) {
    vi.stubGlobal('navigator', { language });
    expect(settings(store).lang).toBe('en');
    expect(settings({ ...store, getItem: () => '{"lang":"zh"}' }).lang).toBe('zh');
  }
});

it('reads shared preferences once and never writes progress to a numbered scene', () => {
  const old = JSON.stringify({ lang: 'zh', sound: false, scenes: { '01': { takeNo: 4 } } });
  const values = new Map([['omt.save.v1', old]]);
  const store = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) };
  expect(settings(store)).toEqual({ lang: 'zh', sound: false });
  storeSettings({ lang: 'en', sound: true }, store);
  expect(settings(store)).toEqual({ lang: 'en', sound: true });
  expect(values.get('omt.save.v1')).toBe(old);
});

it('starts and changes preferences without storage', () => {
  vi.stubGlobal('navigator', { language: 'en-SG' });
  const blocked = () => { throw new Error('denied'); };
  const store = { getItem: blocked, setItem: blocked };
  expect(settings(store)).toEqual({ lang: 'en', sound: true });
  expect(() => storeSettings({ lang: 'zh', sound: false }, store)).not.toThrow();
});

it('checks a saved shot even when the next target has live feedback', () => {
  const waves = [{ targets: [{ blind: true }, {}, { blind: true }] }];
  const saved: SavedTake = { run: 12, stats: { ...counts(), shots: 1, first: 1 }, waveStart: { time: 0 }, attempt: 0, pending: false, advice: '' };
  expect(validTake(saved, waves, 1)).toBe(true);
  expect(validTake(saved, waves, 2)).toBe(true);
  expect(validTake(saved, waves, 3)).toBe(false);
  const shot = { ...saved, stats: { ...saved.stats, shots: 2 }, attempt: 1, pending: true };
  expect(validTake(shot, waves, 1)).toBe(false);
  expect(validTake(shot, waves, 2)).toBe(true);
  expect(validTake({ ...shot, advice: 'higher' }, waves, 2)).toBe(false);
});

it('makes room for a checkpoint by dropping only this scene’s optional prints', () => {
  const files = new Map([[photoKey('monster'), 'prints'], [photoKey('other'), 'keep']]);
  const store = {
    getItem: (key: string) => files.get(key) ?? null,
    removeItem: (key: string) => files.delete(key),
    setItem: (key: string, value: string) => {
      if (files.has(photoKey('monster'))) throw new DOMException('Full', 'QuotaExceededError');
      files.set(key, value);
    },
  };
  const book = openBook('monster', raw => raw as { run: number }, store);
  book.write({ run: 18 });
  expect(files.get(photoKey('other'))).toBe('keep');
  expect(openBook('monster', raw => raw, store).checkpoint).toEqual({ run: 18 });
});
