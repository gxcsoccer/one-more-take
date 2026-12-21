import { questions as grow } from '../games/grow/challenge';
import { questions as light } from '../games/light/challenge';
import { questions as elements } from '../games/elements/challenge';
import type { Question } from '../kit/quiz';
import { challengeBook, progress } from '../kit/world';
import { worlds, type World, type Objective } from './worlds';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const bank: Record<World['id'], Question[]> = { grow, light, ...elements, body: [] };

export function report(objectives: Objective[], store?: Store) {
  const covered = new Set<string>();
  const notes: { world: World; text: string; at: number }[] = [];
  const missed: { world: World; question: Question; index: number; choice: number }[] = [];
  const rows = worlds.map((world) => {
    const { stars } = progress(world, store);
    const book = challengeBook(world.id, bank[world.id], store, world.version);
    let answered = 0;
    bank[world.id].forEach((q, index) => {
      const choice = book.firstTry(q);
      if (choice === undefined) return;
      answered++;
      for (const id of q.objectives) covered.add(id);
      if (choice !== 0) missed.push({ world, question: q, index: index + 1, choice });
    });
    for (const { id, lessons } of objectives) {
      if (lessons.some((l) => world.id === l.world && stars.slice(l.from - 1, l.to).some(Boolean))) covered.add(id);
    }
    if (book.note.trim()) notes.push({ world, text: book.note, at: book.notedAt });
    return {
      world,
      played: stars.filter(Boolean).length,
      total: stars.reduce((a, b) => a + b, 0),
      score: book.score,
      answered,
      count: bank[world.id].length,
    };
  });
  return { rows, missed, notes: notes.sort((a, b) => b.at - a.at), covered };
}

export function clearRecords(store: Pick<Storage, 'length' | 'key' | 'removeItem'>) {
  const keys = Array.from({ length: store.length }, (_, i) => store.key(i));
  for (const key of keys) {
    const id = key?.match(/^omt\.world\.([a-z]+)\.(?:challenge\.)?v\d+$/)?.[1];
    if (key && worlds.some((w) => w.id === id)) store.removeItem(key);
  }
}
