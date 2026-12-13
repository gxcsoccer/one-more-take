/** The checkpoint and all the evidence it describes travel in one write.
 * Neither the old numbered scenes nor their evidence are read or migrated. */
import type { Evidence as Entry } from './evidence';
import type { Wave } from './run';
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
export interface SavedTake {
  run: number;
  stats: ReturnType<typeof counts>;
  waveStart: { time: number };
  attempt: number;
  advice: string;
  /** The pose has been submitted and logged, but its reveal has not finished. */
  pending: boolean;
}

export const count = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
export const inside = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi;

export function validTake<T extends SavedTake>(c: T | undefined, waves: readonly Wave[], done: unknown): c is T {
  if (!c?.stats || !c.waveStart || !count(c.run) || !c.run || !count(done)) return false;
  const { stats: s, waveStart, attempt, pending, advice } = c;
  if (![s.shots, s.first, s.asked, s.right, attempt].every(count)) return false;
  if (!inside(s.time, 0, 1e8) || !inside(waveStart.time, 0, s.time)) return false;
  if (typeof pending !== 'boolean' || typeof advice !== 'string') return false;
  if (((pending || advice) && !attempt) || (pending && advice)) return false;
  const targets = waves.flatMap(w => w.targets);
  if (done > targets.length || s.asked > 3 || s.right > s.asked || (done < targets.length && s.asked)) return false;
  if (attempt && !targets[done]?.blind) return false;
  const hits = targets.slice(0, done).filter(t => t.blind).length;
  // Each hit cost at least one shot and each second-try hit at least two.
  if (s.first > hits || s.shots < hits * 2 - s.first + attempt) return false;
  if (s.first === hits && s.shots !== hits + attempt) return false;
  return true;
}
