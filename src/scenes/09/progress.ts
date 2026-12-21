import { count, counts, inside, openBook } from '../../kit/save';
import type { Day, Proof } from './days';
import { viable, type Cutting } from './continuity';
export const id = 'plant';
export const objectives = ['P01', 'P02', 'I01'];
export function fresh(run: number, wrapped = false) {
  return { run, wrapped, done: 0, retakes: 0, stats: counts(), plant: undefined as Cutting | undefined };
}
export type Shoot = ReturnType<typeof fresh>;
export function checkpoint(raw: unknown): Shoot | null {
  const s = raw as Shoot;
  if (!s?.stats) return null;
  const { shots, first, time, asked, right } = s.stats;
  if (
    ![s.run, s.done, s.retakes, shots, first, asked, right].every(count) ||
    !s.run ||
    !inside(time, 0, 1e8) ||
    s.done > 3 ||
    asked > 3 ||
    right > asked ||
    first > 1 ||
    first > shots
  )
    return null;
  if ((s.done < 3 && asked) || (s.done === 3 && !shots) || (s.done < 2 && shots)) return null;
  if (s.done ? !s.plant || !viable(s.plant) : s.plant !== undefined) return null;
  return s;
}
export const book = openBook(id, checkpoint);
export const status = () => {
  const s = book.checkpoint;
  if (!s) return null;
  const wrapped = s.stats.asked === 3 || s.wrapped === true;
  return { done: wrapped ? 4 : s.done, total: 4 };
};
export function recordDay(s: Shoot, day: Day, seconds: number, food: number, wet: boolean) {
  if (s.done + 1 !== day) return;
  s.done = day;
  s.stats.time += seconds;
  book.record({
    run: s.run,
    shot: 'plant-day-' + day,
    kind: 'got-shot',
    objectives: day === 3 ? objectives : objectives.slice(0, 2),
    data: { seconds, food, wet },
  });
  book.write(s);
}
export function recordRetake(s: Shoot, day: Day, seconds: number) {
  if (s.done + 1 !== day) return;
  s.retakes++;
  s.stats.time += seconds;
  book.record({ run: s.run, shot: 'plant-day-' + day, kind: 'take', objectives, data: { seconds } });
  book.write(s);
}
export function recordPair(s: Shoot, pair: Proof[]) {
  if (pair.length !== 2 || s.done !== 2) return;
  const [first, other] = pair;
  if (!s.stats.shots) s.stats.first = Number(first.fed && !other.fed);
  s.stats.shots++;
  book.record({
    run: s.run,
    shot: 'plant-match',
    kind: 'take',
    objectives,
    data: {
      attempt: s.stats.shots,
      chosen: first.route,
      chosenWet: first.reached,
      otherWet: other.reached,
      chosenFood: first.fed,
      otherFood: other.fed,
      seconds: first.seconds,
    },
  });
  book.write(s);
}
