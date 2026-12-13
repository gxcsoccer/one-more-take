import { afterEach, expect, it, vi } from 'vitest';
import { gameWait } from './game-time.mjs';

afterEach(() => vi.useRealTimers());

function scene() {
  vi.useFakeTimers();
  const page = { seconds: 0 };
  const cue = Promise.withResolvers();
  const wait = gameWait({
    evaluate: async () => page.seconds,
    waitForFunction: (_, __, options) => {
      expect(options.timeout).toBe(0);
      return cue.promise;
    },
  });
  return { page, cue, wait };
}

it('keeps the original frame listener alive past 240 wall seconds', async () => {
  const { page, cue, wait } = scene();
  const watching = wait('stripe');
  // Half a game second for every ten wall seconds.
  for (let i = 0; i < 26; i++) {
    await vi.advanceTimersByTimeAsync(10000);
    page.seconds += .5;
  }
  cue.resolve('stripe');
  await expect(watching).resolves.toBe('stripe');
  expect(vi.getTimerCount()).toBe(0);
});

it('fails if a cue never appears in game time', async () => {
  const { page, wait } = scene();
  const failure = expect(wait('stripe')).rejects.toThrow(/20 game seconds.*stripe/);
  await vi.advanceTimersByTimeAsync(1000);
  page.seconds = 20;
  await vi.advanceTimersByTimeAsync(1000);
  await failure;
  expect(vi.getTimerCount()).toBe(0);
});

it('still reports a completely stopped clock', async () => {
  const { wait } = scene();
  const failure = expect(wait('stripe')).rejects.toThrow(/stopped.*stripe/);
  await vi.advanceTimersByTimeAsync(62000);
  await failure;
  expect(vi.getTimerCount()).toBe(0);
});
