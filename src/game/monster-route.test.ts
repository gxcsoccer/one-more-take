import { expect, it } from 'vitest';
import { HOLD, monster, read, WAKE } from './monster';
import { duckTravel, lampTravel } from './monster-view';

// Interior poses, in shooting order. Use the same route for the grip and timing checks.
const route = [
  [83.75, -3], [87.75, 10.375], [58.25, -7], [52.5, 0.5],
  [83.75, 9.75], [61, -2.625], [85.25, -16], [62.5, 1.875],
  [84.5, -1.625], [62.25, -2.625], [84.5, -8.125], [60, 1.25],
  [87.75, -2.875], [60.5, 1.875], [75.5, -14.25], [60.5, -2.625], [83.75, 9.75],
];
const targets = monster.waves.flatMap(w => w.targets);

it('leaves a solid 40 × 40 CSS px rectangle of clean poses at 1180 × 820 for every target', () => {
  expect(route).toHaveLength(targets.length);
  for (const [n, [z, x]] of route.entries()) {
    // Sample the interior and edges at less than one CSS pixel per grip.
    const lamp = (i: number) => z + (i - 24) * 4.375 / 24;
    const duck = (i: number) => x + (i - 24) * 2.2 / 24;
    expect(lamp(0)).toBeGreaterThanOrEqual(monster.lamp.min);
    expect(lamp(48)).toBeLessThanOrEqual(monster.lamp.max);
    expect(duck(0)).toBeGreaterThanOrEqual(monster.duck.min);
    expect(duck(48)).toBeLessThanOrEqual(monster.duck.max);
    expect(lampTravel(lamp(48)) - lampTravel(lamp(0))).toBeGreaterThanOrEqual(40);
    expect(duckTravel(duck(48), monster.duck.z) - duckTravel(duck(0), monster.duck.z)).toBeGreaterThanOrEqual(40);
    for (let i = 0; i <= 48; i++) for (let j = 0; j <= 48; j++) {
      const p = { lampZ: lamp(i), duckX: duck(j) };
      if (!read(p, targets[n]).clean) throw Error(`target ${n + 1} misses at ${JSON.stringify(p)}`);
    }
  }
});

it('one finger can play every wave without waking a sleeper or the cat', () => {
  // At keyboard speed. Allow half a second to lift the finger and find the next grip.
  const p = { lampZ: 94, duckX: -24 };
  for (const [n, target] of targets.entries()) {
    const [lampZ, duckX] = route[n];
    const exposure = [...target.sleepers.map(() => 0), 0];
    function drag(axis: keyof typeof p, to: number, speed: number) {
      const start = p[axis], frames = Math.ceil(Math.abs(to - start) / speed * 60);
      if (!frames) return;
      for (let f = 1; f <= frames + 30; f++) {
        p[axis] = start + (to - start) * Math.min(1, f / frames);
        const r = read(p, target);
        const hits = [...r.sleepers.map(v => v >= WAKE), r.cat];
        hits.forEach((hit, i) => {
          exposure[i] = Math.max(0, exposure[i] + (hit ? 1 : -1.6) / 60);
          expect(exposure[i], `target ${n + 1}`).toBeLessThan(HOLD.wake * (i < target.sleepers.length ? 1 : 0.8));
        });
      }
    }
    // Shrink the shadow first as the cat comes into the light.
    const lampFirst = n === 8 || n === 10;
    if (lampFirst) drag('lampZ', lampZ, 34);
    drag('duckX', duckX, 20);
    if (!lampFirst) drag('lampZ', lampZ, 34);
    expect(read(p, target).clean, `target ${n + 1}`).toBe(true);
  }
});
