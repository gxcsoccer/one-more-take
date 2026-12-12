import { expect, it } from 'vitest';
import { monster, read, WAKE } from './monster';
import { newNoise, stir } from './monster-noise';

it('a single mistake cannot wake the same person repeatedly, even in a 30 s hold', () => {
  const t = monster.waves[1].targets[1], noise = newNoise(t);
  const parked = read({ lampZ: 58, duckX: 1 }, t);
  expect(parked.sleepers.map(v => v >= WAKE)).toEqual([true, false]);
  let wakes = 0;
  for (let frame = 0; frame < 30 * 60; frame++) if (stir(noise, parked, 1 / 60)) wakes++;
  expect(wakes).toBe(1);
  for (let i = 0; i < 180; i++) stir(noise, read({ lampZ: 61, duckX: -3 }, t), 1 / 60);
  for (let i = 0; i < 180; i++) if (stir(noise, parked, 1 / 60)) wakes++;
  expect(wakes).toBe(1);
});

it('gives a second to change grips after waking the cat before a sleeper can stir', () => {
  const t = monster.waves[2].targets[0], noise = newNoise(t);
  const both = read({ lampZ: 48, duckX: -1.625 }, t);
  expect(both.cat && both.sleepers[0] >= WAKE).toBe(true);
  for (let i = 0; i < 60; i++) if (stir(noise, both, 1 / 60)) break;
  expect(noise.cat.woken).toBe(true);
  for (let i = 0; i < 60; i++) stir(noise, both, 1 / 60);
  expect(noise.beds[0].meter).toBe(0);
  let more = 0;
  for (let i = 0; i < 12 * 60; i++) if (stir(noise, both, 1 / 60)) more++;
  expect(more).toBe(1);
  expect(noise.beds[0].woken).toBe(true);
  expect(newNoise(t).cat.woken).toBe(false);
});
