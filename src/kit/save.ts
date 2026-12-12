/** The checkpoint and all the evidence it describes travel in one write.
 * Neither the old numbered scenes nor their evidence are read or migrated. */
import type { Evidence } from '../evidence';

type Entry = Evidence & { run: number };
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
const device: StoragePort = {
  getItem: k => typeof window === 'undefined' ? null : window.localStorage.getItem(k),
  setItem: (k, v) => window.localStorage.setItem(k, v),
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
        store.setItem(key, JSON.stringify({ v: 1, checkpoint, entries }));
      } catch { /* A blocked or full store must not interrupt play. */ }
    },
  };
}
