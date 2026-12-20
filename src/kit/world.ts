import type { Question } from './quiz';

// Each world's best stars and its last observations survive independently
// of the numbered film scenes. A blocked or full device keeps a session copy.
export type Result<T> = { best: number; last: T };
export function worldBook<T>(
  id: string,
  count: number,
  decode: (value: unknown) => T | null,
  store?: Pick<Storage, 'getItem' | 'setItem'>
) {
  const key = 'omt.world.' + id + '.v1';
  const records = new Map<number, Result<T>>();
  try {
    store ??= window.localStorage;
    const rows = JSON.parse(store.getItem(key) ?? 'null');
    if (Array.isArray(rows))
      for (let i = 0; i < count; i++) {
        const row = rows[i],
          last = decode(row?.last);
        if (last && Number.isInteger(row?.best) && row.best >= 1 && row.best <= 3)
          records.set(i + 1, { best: row.best, last });
      }
  } catch {
    /* no local data */
  }
  return {
    get: (n: number) => records.get(n),
    save(n: number, stars: number, last: T) {
      records.set(n, { best: Math.max(stars, records.get(n)?.best ?? 0), last });
      try {
        store?.setItem(key, JSON.stringify(Array.from({ length: count }, (_, i) => records.get(i + 1))));
      } catch {
        /* Keep playing in this tab. */
      }
    },
  };
}

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
export function challengeBook(id: string, bank: Question[], store?: StoragePort) {
  const key = 'omt.world.' + id + '.challenge.v1';
  const first: Record<string, number> = {},
    solved = new Set<string>();
  let note = '';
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
  } catch {
    /* keep in memory */
  }
  function write() {
    try {
      store?.setItem(key, JSON.stringify({ first, solved: [...solved], note }));
    } catch {
      /* still playable */
    }
  }
  return {
    get index() {
      return bank.findIndex((q) => !solved.has(q.id));
    },
    get score() {
      return bank.filter((q) => first[q.id] === 0).length;
    },
    get note() {
      return note;
    },
    set note(value: string) {
      note = value.slice(0, 280);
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
