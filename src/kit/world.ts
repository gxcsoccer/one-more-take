import type { Question } from './quiz';

export function returnHome() {
  const url = new URL(location.href);
  const scene = url.searchParams.get('scene');
  url.search = '';
  if (scene) url.searchParams.set('from', scene);
  location.assign(url);
}

// Each world's best stars and its last observations survive independently
// of the numbered film scenes. A blocked or full device keeps a session copy.
export type Result<T> = { best: number; last?: T; bestRun?: T };
export function worldBook<T = never>(
  id: string,
  count: number,
  decode?: (value: unknown) => T | null,
  store?: Pick<Storage, 'getItem' | 'setItem'>,
  version = 1
) {
  const key = 'omt.world.' + id + '.v' + version;
  const records = new Map<number, Result<T>>();
  // A stale or unreadable observation must not erase earned stars
  // or prevent the remaining levels from loading.
  const read = (raw: unknown) => {
    try {
      return decode?.(raw) ?? undefined;
    } catch {
      return undefined;
    }
  };
  try {
    store ??= window.localStorage;
    const rows = JSON.parse(store.getItem(key) ?? 'null');
    if (Array.isArray(rows))
      for (let i = 0; i < count; i++) {
        const row = rows[i];
        if (!Number.isInteger(row?.best) || row.best < 1 || row.best > 3) continue;
        records.set(i + 1, { best: row.best, last: read(row.last), bestRun: read(row.bestRun) });
      }
  } catch {
    /* no local data */
  }
  return {
    get: (n: number) => records.get(n),
    save(n: number, stars: number, last?: T) {
      const prior = records.get(n);
      const best = Math.max(stars, prior?.best ?? 0);
      const bestRun = stars === best ? last : prior?.bestRun;
      records.set(n, { best, last, bestRun });
      try {
        store?.setItem(key, JSON.stringify(Array.from({ length: count }, (_, i) => records.get(i + 1))));
      } catch {
        /* Keep playing in this tab. */
      }
    },
  };
}

export function progress(world: { id: string; count: number; version: number }, store?: StoragePort) {
  const book = worldBook(world.id, world.count, undefined, store, world.version);
  const stars = Array.from({ length: world.count }, (_, i) => book.get(i + 1)?.best ?? 0);
  return { stars, unlocked: stars.every((n) => n > 0), next: stars.findIndex((n) => n < 3) + 1 || 1 };
}

// Balance the four possible key positions across a complete set.
// Answers remain indexed by the bank, including after a language swap.
export function positions(bank: Question[]) {
  const shuffle = (a: number[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  let keys: number[] = [];
  return bank.map((q) => {
    const options = q.options.map((_, i) => i);
    if (!keys.length) keys = shuffle(options.slice());
    const distractors = shuffle(options.slice(1));
    distractors.splice(keys.pop()!, 0, 0);
    return distractors;
  });
}

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
export function challengeBook(id: string, bank: Question[], store?: StoragePort, version = 1) {
  const key = 'omt.world.' + id + '.challenge.v' + version;
  const first: Record<string, number> = {},
    solved = new Set<string>();
  let note = '',
    notedAt = 0;
  try {
    store ??= window.localStorage;
    const data = JSON.parse(store.getItem(key) ?? 'null');
    for (const q of bank) {
      const index = data?.first?.[q.id];
      if (Number.isInteger(index) && q.options[index]) {
        first[q.id] = index;
        if (index === 0 || (Array.isArray(data.solved) && data.solved.includes(q.id))) solved.add(q.id);
      }
    }
    if (typeof data?.note === 'string') note = data.note.slice(0, 280);
    if (Number.isSafeInteger(data?.notedAt) && data.notedAt > 0 && data.notedAt <= 8640000000000000)
      notedAt = data.notedAt;
  } catch {
    /* keep in memory */
  }
  function write() {
    try {
      store?.setItem(key, JSON.stringify({ first, solved: [...solved], note, notedAt }));
    } catch {
      /* still playable */
    }
  }
  return {
    firstTry(q: Question): number | undefined {
      return first[q.id];
    },
    get notedAt() {
      return notedAt;
    },
    get index() {
      return bank.findIndex((q) => first[q.id] === undefined || !solved.has(q.id));
    },
    get score() {
      return bank.filter((q) => first[q.id] === 0).length;
    },
    get note() {
      return note;
    },
    set note(value: string) {
      const next = value.slice(0, 280);
      if (next === note) return;
      note = next;
      notedAt = note.trim() ? Date.now() : 0;
      write();
    },
    answer(q: Question, choice: number) {
      if (!q.options[choice]) return;
      first[q.id] ??= choice;
      if (choice === 0) solved.add(q.id);
      write();
    },
  };
}
