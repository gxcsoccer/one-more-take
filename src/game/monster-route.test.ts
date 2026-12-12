import { expect, it } from 'vitest';
import { HOLD, monster, read, WAKE } from './monster';

it('one finger can play every wave without waking a sleeper or the cat', () => {
  // One route through the actual waves, at keyboard speed. Allow half a second
  // to lift the finger and find the next grip. No teleport between targets.
  const route = [
    [73, 1.5], [85.5, 16.625], [59.5, -7.25], [55, 0.75],
    [87, -9.5], [88.75, 16], [59.25, -11.625], [85.5, 16.625],
    [83.75, -3], [92.5, 11.5], [60, -15.875], [87, 14.75],
    [73.25, 1.625], [89, 10.5], [59.5, -7.25],
  ];
  const p = { lampZ: 94, duckX: -24 };
  let n = 0;
  for (const wave of monster.waves) {
    const exposure = [...wave.sleepers.map(() => 0), 0];
    for (const target of wave.targets) {
      const [lampZ, duckX] = route[n++];
      function drag(axis: keyof typeof p, to: number, speed: number) {
        const start = p[axis], frames = Math.ceil(Math.abs(to - start) / speed * 60);
        for (let f = 1; f <= frames + 30; f++) {
          p[axis] = start + (to - start) * Math.min(1, f / frames);
          const r = read(p, wave, target);
          const hits = [...r.sleepers.map(v => v >= WAKE), r.cat];
          hits.forEach((hit, i) => {
            exposure[i] = Math.max(0, exposure[i] + (hit ? 1 : -1.6) / 60);
            expect(exposure[i], `target ${n}`).toBeLessThan(HOLD.wake * (i < wave.sleepers.length ? 1 : 0.8));
          });
        }
      }
      // Move the duck out from under the sleeper at the start of wave two,
      // and past the cat before enlarging the shadow in wave three.
      if (n === 5 || n === 11) drag('duckX', duckX, 20);
      drag('lampZ', lampZ, 34);
      if (p.duckX !== duckX) drag('duckX', duckX, 20);
      expect(read(p, wave, target).clean, `target ${n}`).toBe(true);
    }
  }
  expect(n).toBe(route.length);
});
