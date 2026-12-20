// Each world's best stars and its last observations survive independently
// of the numbered film scenes. A blocked or full device keeps a session copy.
export type Result<T> = { best: number; last: T };
export function worldBook<T>(
  id: string, count: number, decode: (value: unknown) => T | null,
  store?: Pick<Storage,'getItem'|'setItem'>,
) {
  const key = 'omt.world.' + id + '.v1';
  const records = new Map<number, Result<T>>();
  try {
    store ??= window.localStorage;
    const rows = JSON.parse(store.getItem(key) ?? 'null');
    if (Array.isArray(rows)) for (let i=0;i<count;i++) {
      const row = rows[i], last = decode(row?.last);
      if (last && Number.isInteger(row?.best) && row.best>=1 && row.best<=3)
        records.set(i+1,{ best:row.best,last });
    }
  } catch { /* no local data */ }
  return {
    get: (n: number) => records.get(n),
    save(n: number, stars: number, last: T) {
      records.set(n,{ best:Math.max(stars,records.get(n)?.best ?? 0), last });
      try {
        store?.setItem(key,JSON.stringify(Array.from({length:count},(_,i)=>records.get(i+1))));
      } catch { /* Keep playing in this tab. */ }
    },
  };
}
