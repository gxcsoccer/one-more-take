import { describe, expect, it } from 'vitest';
import { answers, monster, homeIndex, project, read, SCARE, windowShade, type Target } from './rules';
import { centre, hint } from './aim';
import { lampTravel } from './view';

const { waves, lamp, duck, actors, castFor } = monster;
const predictions = waves[3].targets;

describe('Shadow Monster', () => {
  it('gives every actor a first fright and a bigger one later in the same wave', () => {
    const repeats = new Set<number>();
    let seats = 0;
    for (const wave of waves) {
      const seen = new Set<number>();
      wave.targets.forEach((target, index) => {
        const cast = castFor(wave, index);
        expect(cast).toHaveLength(target.windows.length);
        expect(new Set(cast.map(r => r.actor)).size).toBe(target.windows.length);
        for (const { actor, repeat } of cast) {
          expect(repeat).toBe(seen.has(actor));
          if (repeat) repeats.add(actor);
          seen.add(actor);
          seats++;
        }
      });
    }
    expect(seats).toBe(21);
    expect([...repeats].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('casts a replacement once per wave and keeps both faces stable on retakes', () => {
    const pair = waves[2], available = actors.filter(i => i !== 4);
    const magician = castFor(pair, 0, available)[0];
    expect(magician).toEqual({ actor: 1, repeat: false });
    expect(castFor(pair, 2, available)).toEqual([{ actor: 5, repeat: false }, { actor: 1, repeat: true }]);
    expect(castFor(pair, 0, available)[0]).toEqual(magician);
    expect(castFor(pair, 1, [])).toEqual([{ actor: 0, repeat: true }, { actor: 0, repeat: false }]);
    for (let i = 0; i < 3; i++) expect(castFor(waves[3], 1)[0]).toEqual({ actor: 2, repeat: false });
    expect(castFor(waves[3], 4)[0]).toEqual({ actor: 2, repeat: true });
  });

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

  it('each lit window in a pair independently rules out otherwise correct poses', () => {
    for (const target of waves[2].targets) {
      const matters = (easier: Target) => expect(answers(easier).some(p => !read(p, target).clean), JSON.stringify(easier)).toBe(true);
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

  it('changes height at every cut after free play, with no fixed lamp solving three targets', () => {
    expect(waves[1].targets[0].sleepers).toEqual([]);
    expect(predictions[0].blind).toBeFalsy();
    expect(predictions.slice(1).every(t => t.blind)).toBe(true);
    // Eye height decreases strictly as the lamp recedes and is independent
    // of the duck rail. The maximum overlap of closed intervals occurs
    // at an endpoint, so this covers the continuous track, even between grid points.
    let previous = [0, 0];
    for (const wave of waves.slice(1)) {
      const bands = wave.targets.map(t => t.band!);
      for (const y of bands.flat()) {
        expect(bands.filter(([lo, hi]) => y >= lo && y <= hi).length).toBeLessThanOrEqual(2);
      }
      for (const t of wave.targets) {
        const [low, high] = t.band!;
        expect(high < previous[0] || low > previous[1]).toBe(true);
        previous = [low, high];
        const a = answers(t);
        expect(lampTravel(a.at(-1)!.lampZ) - lampTravel(a[0].lampZ)).toBeGreaterThanOrEqual(40);
        for (const p of a) expect(Math.abs(read(p, t).eye.x)).toBeLessThan(monster.wall.x1);
      }
    }
  });

  it('rejects the old parked-lamp strategy even when the duck is free to slide', () => {
    for (const w of waves.slice(1)) {
      const distances = w.targets.map(t => new Set(answers(t).map(p => p.lampZ)));
      for (const z of [48, 60, 62, 72, 88, 98]) expect(distances.filter(s => s.has(z)).length).toBeLessThanOrEqual(2);
    }
  });

  it('each sleeper and cat catches a specific otherwise successful wrong try', () => {
    // Pairs are [lamp z, duck x]. The first pose hits just sleeper A.
    // The second hits just sleeper B (Shh), or just the cat (wave 3).
    const wrong = [
      [[58, 1], [56, 0]], [[75, -11], [72, -15]], [[56, -5], [56, 3]],
      [[72, -5], [72, 2]], [[56, -5], [56, 0]], [[72, -10], [72, -3]], [[56, 5], [56, -5]],
    ];
    const guarded = [...waves[1].targets.slice(1), ...waves[2].targets];
    for (const [i, t] of guarded.entries()) for (const [j, [lampZ, duckX]] of wrong[i].entries()) {
      const p = { lampZ, duckX };
      const easier = j === t.sleepers.length ? { ...t, catX: undefined }
        : { ...t, sleepers: t.sleepers.filter((_, k) => k !== j) };
      expect(read(p, t).clean).toBe(false);
      expect(read(p, easier).clean).toBe(true);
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
