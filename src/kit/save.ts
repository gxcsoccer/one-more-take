/** The checkpoint and all the evidence it describes travel in one write.
 * Neither the old numbered scenes nor their evidence are read or migrated. */
import type { Evidence as Entry } from './evidence';
import type { Lang } from '../i18n';

export const photoKey = (level: string) => `omt.photos.${level}.v1`;
type StoragePort = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;
const device: StoragePort = {
  getItem: k => typeof window === 'undefined' ? null : window.localStorage.getItem(k),
  setItem: (k, v) => window.localStorage.setItem(k, v),
  removeItem: k => window.localStorage.removeItem(k),
};

function valid(e: Entry, level: string) {
  return e && e.level === level && Number.isSafeInteger(e.run) && typeof e.shot === 'string' &&
    typeof e.at === 'string' && ['take', 'got-shot', 'quiz'].includes(e.kind) && Array.isArray(e.objectives) &&
    (!e.data || (typeof e.data === 'object' && Object.values(e.data).every(v => ['number', 'boolean', 'string'].includes(typeof v))));
}

export function openBook<T>(level: string, decode: (raw: unknown) => T | null, store: StoragePort = device) {
  const key = `omt.scene.${level}.v1`;
  let checkpoint: T | null = null;
  let entries: Entry[] = [];
  try {
    const raw = JSON.parse(store.getItem(key) ?? 'null');
    if (raw?.v === 1 && Array.isArray(raw.entries)) {
      entries = raw.entries.filter((e: Entry) => valid(e, level));
      checkpoint = decode(raw.checkpoint);
    }
  } catch { /* Browser storage may be unavailable. Keep a book in this tab. */ }

  return {
    get checkpoint() { return checkpoint; },
    asked() {
      return entries.flatMap(e => e.kind === 'quiz' && typeof e.data?.question === 'string' ? [e.data.question] : []);
    },
    forRun(run: number) { return entries.filter(e => e.run === run); },
    record(e: Omit<Entry, 'at' | 'level'>) {
      entries.push({ ...e, at: new Date().toISOString(), level });
    },
    write(next: T & { run: number }) {
      checkpoint = next;
      // Keep every attempt of the current shoot, even in a very long session.
      if (entries.length > 500 && entries[0].run !== next.run) {
        const start = entries.findIndex(e => e.run === next.run);
        entries = entries.slice(start < 0 ? -500 : Math.min(start, entries.length - 500));
      }
      try {
        const data = JSON.stringify({ v: 1, checkpoint, entries });
        try { store.setItem(key, data); }
        catch (error) {
          // The next take has priority over our own optional newspaper cache.
          if (!(error instanceof Error && error.name === 'QuotaExceededError') || !store.removeItem) return;
          store.removeItem(photoKey(level));
          store.setItem(key, data);
        }
      } catch { /* A blocked or full store must not interrupt play. */ }
    },
  };
}

export interface Settings { lang: Lang; sound: boolean }
const key = 'omt.settings.v1';

/** On first use read just the shared preferences. Leave the old file intact. */
export function settings(store: StoragePort = device): Settings {
  const fallback = /^zh(?:[-_]|$)/i.test(globalThis.navigator?.language ?? '') ? 'zh' : 'en';
  try {
    const raw = JSON.parse(store.getItem(key) ?? store.getItem('omt.save.v1') ?? '{}');
    return { lang: raw?.lang === 'zh' || raw?.lang === 'en' ? raw.lang : fallback, sound: raw?.sound !== false };
  } catch { return { lang: fallback, sound: true }; }
}

export function storeSettings(prefs: Settings, store: StoragePort = device) {
  try { store.setItem(key, JSON.stringify(prefs)); } catch { /* This tab still has the preferences. */ }
}

/** Values shared by the live, prediction and reporter phases. */
export const counts = () => ({ time: 0, shots: 0, first: 0, asked: 0, right: 0 });
export const count = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
export const inside = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi;
