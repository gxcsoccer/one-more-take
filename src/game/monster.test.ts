import { describe, expect, it } from 'vitest';
import { answers, monster, homeIndex, project, read, SCARE, windowShade, type Target } from './monster';
import { centre, hint } from './monster-aim';
import { lampTravel } from './monster-view';

const { waves, lamp, duck } = monster;
const predictions = waves[3].targets;

describe('Shadow Monster', () => {
  it('every target has at least 40 answers a centimetre apart and an interior aim point', () => {
    for (const wave of waves) for (const target of wave.targets) {
      expect(answers(target).length).toBeGreaterThanOrEqual(40);
      const { lampZ, duckX } = centre(target);
      for (const dz of [-2, 0, 2]) for (const dx of [-1, 0, 1]) {
        expect(read({ lampZ: lampZ + dz, duckX: duckX + dx }, target).clean).toBe(true);
      }
    }
  });

  it('bringing the lamp closer enlarges the shadow and puts the top floor in reach', () => {
    const top = waves[0].targets.at(-1)!;
    for (let duckX = duck.min; duckX <= duck.max; duckX++) expect(windowShade({ lampZ: lamp.max, duckX }, top.windows[0])).toBeLessThan(SCARE);
    expect(answers(top).every(p => p.lampZ < 62)).toBe(true);
    const far = project({ lampZ: lamp.max, duckX: 0 }, { x: 0, y: 16, z: 0 });
    const near = project({ lampZ: lamp.min, duckX: 0 }, { x: 0, y: 16, z: 0 });
    expect(near.scale).toBeGreaterThan(far.scale * 2);
    expect(near.y).toBeGreaterThan(far.y + 20);
  });

  it('every sleeper, cat and second lit window rules out otherwise correct poses', () => {
    for (const target of [...waves[1].targets, ...waves[2].targets]) {
      const matters = (easier: Target) => expect(answers(easier).some(p => !read(p, target).clean), JSON.stringify(easier)).toBe(true);
      for (const s of target.sleepers) matters({ ...target, sleepers: target.sleepers.filter(w => w !== s) });
      if (target.catX === undefined) continue;
      matters({ ...target, catX: undefined });
      expect(target.windows).toHaveLength(2);
      for (const w of target.windows) matters({ ...target, windows: [w] });
    }
  });

  it('neither end of the lamp track works after free play, even with fine sideways adjustment', () => {
    for (const wave of waves.slice(1)) for (const target of wave.targets) {
      for (const lampZ of [lamp.min, lamp.max]) for (let i = 0; i <= (duck.max - duck.min) * 40; i++) {
        const p = { lampZ, duckX: duck.min + i / 40 };
        if (read(p, target).clean) throw Error(`${wave.id}: ${JSON.stringify(target)} at ${JSON.stringify(p)}`);
      }
    }
  });

  it('teaches the tape lit, then alternates disjoint lamp ranges for the predictions', () => {
    // Eye height decreases strictly with z. Invert the ray at each edge:
    // y = L.y + (eye.y - L.y) * (z - eyeZ) / (z - duck.z).
    expect(predictions[0].blind).toBeFalsy();
    let previous = [0, 0];
    for (const [i, t] of predictions.entries()) {
      if (i) expect(t.blind).toBe(true);
      const [low, high] = t.band!;
      expect(high < previous[0] || low > previous[1]).toBe(true);
      previous = [low, high];
      const a = answers(t);
      expect(lampTravel(a.at(-1)!.lampZ) - lampTravel(a[0].lampZ)).toBeGreaterThanOrEqual(40);
      for (const p of a) expect(Math.abs(read(p, t).eye.x)).toBeLessThan(monster.wall.x1);
    }
  });

  it('names a sideways miss first, then the lamp direction at the current duck position', () => {
    for (const t of predictions.slice(1)) {
      const { duckX } = centre(t);
      expect(hint({ lampZ: lamp.min, duckX }, t)).toBe('further');
      expect(hint({ lampZ: lamp.max, duckX }, t)).toBe('closer');
      expect(hint({ lampZ: lamp.min, duckX: duck.min }, t)).toBe('right');
      expect(hint({ lampZ: lamp.max, duckX: duck.max }, t)).toBe('left');
    }
  });

  it('a blind guess succeeds at most 15% of the time for each target', () => {
    // Fixed, stratified sample over both full tracks. The product assumes
    // a new independent guess for each target and no retries.
    let seed = 713;
    const draw = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    const sample = Array.from({ length: 64 * 64 }, (_, n) => ({
      lampZ: lamp.min + (lamp.max - lamp.min) * (Math.floor(n / 64) + draw()) / 64,
      duckX: duck.min + (duck.max - duck.min) * (n % 64 + draw()) / 64,
    }));
    for (const wave of waves) {
      const rates = wave.targets.map(t => sample.filter(p => read(p, t).clean).length / sample.length);
      const all = rates.reduce((a, b) => a * b, 1);
      console.log(wave.id, rates.map(v => (v * 100).toFixed(2) + '%').join(' '), 'whole wave', all.toExponential(3));
      if (wave.id === 'dark') console.log('four dark takes', (all / rates[0]).toExponential(3));
      for (const rate of rates) expect(rate).toBeLessThanOrEqual(0.15);
    }
  });

  it('has exactly one home per occupied window and no sleeper in a lit room', () => {
    for (const wave of waves) for (const t of wave.targets) {
      const homes = [...t.windows, ...t.sleepers].map(homeIndex);
      expect(homes).not.toContain(-1);
      expect(new Set(homes).size).toBe(homes.length);
    }
    expect(new Set(monster.residents.map(r => r.join(':'))).size).toBe(monster.residents.length);
  });
});
