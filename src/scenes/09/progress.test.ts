import { expect, it } from 'vitest';
import { book, checkpoint, fresh, recordDay, recordPair, recordRetake, replay as playAgain, status } from './progress';
import { previousDay } from './test-plant';

const shallow = { route: 1, reached: false, fed: false, seconds: 2.9 } as const;
const deep = { route: 2, reached: true, fed: true, seconds: 2.9 } as const;

it('counts each day once, separates retakes from predictions and wraps after three interviews', () => {
  expect(status()).toBeNull();
  const film = fresh(101);
  book.write(film);
  expect(status()).toEqual({ done: 0, total: 4 });
  recordDay(film, 3, 60, 3, true);
  recordPair(film, [deep, shallow]);
  expect(book.forRun(film.run)).toHaveLength(0);
  recordRetake(film, 1, 3);
  film.plant = previousDay();
  recordDay(film, 1, 20, 6, true);
  recordDay(film, 1, 900, 0, false);
  recordRetake(film, 1, 45);
  expect(status()?.done).toBe(1);
  expect(film.retakes).toBe(1);
  expect(film.stats.time).toBe(23);
  recordDay(film, 2, 78, 4, true);
  recordPair(film, [deep]);
  expect(film.stats.shots).toBe(0);
  recordPair(film, [shallow, deep]);
  recordPair(film, [deep, shallow]);
  expect(film.stats).toMatchObject({ first: 0, shots: 2 });
  expect(book.forRun(film.run).find((e) => e.shot === 'plant-match')?.data).toMatchObject({
    question: 'plant.choose',
    chosen: 1,
    chosenWet: false,
    chosenFood: false,
    otherFood: true,
    attempt: 1,
  });
  recordDay(film, 3, 57, 2, true);
  expect(status()).toEqual({ done: 3, total: 4 });
  expect(book.forRun(film.run).filter((e) => e.kind === 'got-shot')).toHaveLength(3);
  film.stats.asked = 3;
  book.write(film);
  expect(status()).toEqual({ done: 4, total: 4 });
});

it('shows progress for the current run after Play again, even with an earlier wrap in the log', () => {
  const previous = fresh(202);
  previous.plant = previousDay();
  previous.done = 3;
  previous.stats.asked = 3;
  previous.stats.shots = 1;
  book.write(previous);
  expect(status()).toEqual({ done: 4, total: 4 });
  const replay = playAgain(previous, 204);
  expect(replay.springRight).toBe(!previous.springRight);
  expect(playAgain(replay, 204).springRight).toBe(previous.springRight);
  expect(checkpoint({ ...replay, springRight: 'yes' })).toBeNull();
  book.write(replay);
  expect(replay.stats.shots).toBe(0);
  expect(status()).toEqual({ done: 0, total: 4 });
  expect(book.forRun(replay.run)).toEqual([]);
  replay.plant = previousDay();
  recordDay(replay, 1, 19, 6, true);
  expect(status()).toEqual({ done: 1, total: 4 });
});

it('keeps the first prediction even across a retake and a reload', () => {
  const film = { ...fresh(103), done: 2, plant: previousDay() };
  recordPair(film, [deep, shallow]);
  recordRetake(film, 3, 12);
  const restored = checkpoint(JSON.parse(JSON.stringify(film)))!;
  recordPair(restored, [shallow, deep]);
  expect(restored.stats).toMatchObject({ first: 1, shots: 2, time: 12 });
  expect(checkpoint({ ...restored, stats: { ...restored.stats, first: 2 } })).toBeNull();
  expect(checkpoint({ ...restored, retakes: -1 })).toBeNull();
});
