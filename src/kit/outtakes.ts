/** The scene provides localised hints, a picture for each silhouette and a
 * serialisable clip (e.g. the board and the frame to show). It owns playback. */
export interface OuttakeEntry<K extends string = string> {
  id: K;
  level: string;
  label: string;
  silhouette: string;
}

interface Catalogue<K extends string, Clip> {
  entries: readonly OuttakeEntry<K>[];
  /** Restore a previous snapshot here. Reading a save never awards a prize. */
  captured?: readonly { id: string; clip: Clip }[];
  onComplete?: (clips: readonly Clip[]) => void;
}

export function createOuttakes<const K extends string, Clip>({ entries, captured = [], onComplete }: Catalogue<K, Clip>) {
  const order = entries.map(entry => ({ ...entry }));
  const ids = new Set<string>(order.map(entry => entry.id));
  const total = order.length;
  if (ids.size !== total) throw new Error('Each outtake needs a distinct id');

  // Keep the first board, even if a reshoot reuses the same props. Ignore
  // retired ids in an older checkpoint and take hints from the current scene.
  const clips = new Map<string, Clip>();
  for (const { id, clip } of captured) {
    if (ids.has(id) && !clips.has(id)) clips.set(id, structuredClone(clip));
  }

  function snapshot() {
    return order.flatMap(({ id }) => clips.has(id) ? [{ id, clip: structuredClone(clips.get(id)!) }] : []);
  }

  function record(id: K, clip: Clip) {
    if (!ids.has(id)) throw new Error('Unknown outtake: ' + id);
    const fresh = !clips.has(id);
    if (fresh) clips.set(id, structuredClone(clip));
    const count = clips.size;
    const justCompleted = fresh && count === total;
    if (justCompleted) onComplete?.(snapshot().map(row => row.clip));
    return { fresh, count, total, justCompleted };
  }

  function slots() {
    return order.map(({ id, level, label, silhouette }) => clips.has(id)
      ? { id, level, found: true as const, label, clip: structuredClone(clips.get(id)!) }
      : { id, level, found: false as const, silhouette });
  }

  return { record, slots, snapshot };
}
