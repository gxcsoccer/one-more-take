import { describe, expect, it } from 'vitest';
import { silhouette } from '../../sim/projection';
import { blocking, deadline } from './blocking';
import { questions, rounds } from './questions';
import { clamps, fitting, fittings, initial, look, looks, materials, order, path, project, results,
  slide, straight, total, transmission, travel, validOrder, waves, type Look } from './rules';

// The two tips are the extreme vertices at both detents. Exercise the
// detailed meshes separately in the rendered playthrough.
const shape = { outlineXY: [[-1.189, -.473222], [0, .422], [1.189, -.473222]], depthCm: .064 };

describe('Shadow Wardrobe', () => {
  it('projects both faces of thick card and swaps the tips when the dial turns', () => {
    const optical = { toProp: 10, toScreen: 20, incidence: 0 };
    const thin = silhouette({ ...shape, depthCm: 0 }, optical, 0);
    expect(thin.width).toBeCloseTo(3 * 2.378, 8);
    const thick = silhouette(shape, optical, 0);
    expect(thick.width).toBeCloseTo(30 * 2.378 / (10 - .032), 8);
    const p = path(initial(1));
    const a = silhouette(shape, p, 0), b = silhouette(shape, p, Math.PI);
    expect(a.width).toBeCloseTo(b.width, 8);
    expect(a.faces[0][0].y).toBeCloseTo(-b.faces[0][0].y, 8);
    expect(a.faces[0][0].x).toBeLessThan(a.faces[1][0].x);
  });

  it('leaves a stable finger interval, rejects both stops and limits a uniform guess on every rail', () => {
    expect(waves.map(w => w.targets.length)).toEqual([2, 2, 1]);
    expect(waves.flatMap(w => w.targets)).toHaveLength(total);
    for (const [i, fit] of fittings.entries()) {
      const [lo, hi] = clamps[fit.move], turn = straight(fit), rig = initial(i);
      const at = (n: number) => fitting(shape, i, { ...rig, turn, [fit.move]: n }, true);
      slide(fit, rig, hi + 1);
      expect(rig[fit.move]).toBe(hi);
      slide(fit, rig, lo - 1);
      expect(rig[fit.move]).toBe(lo);
      for (const stop of [lo, hi, fit.start[fit.move]]) expect(at(stop).hit).toBe(false);
      for (const dx of [-20, 0, 20]) expect(at(fit.goal + dx * (hi - lo) / travel(1180, 820)).hit).toBe(true);
      let count = 0;
      for (let j = 0; j < 10000; j++) if (at(lo + (hi - lo) * (j + .5) / 10000).hit) count++;
      expect(count / 10000).toBeGreaterThan(.1);
      expect(count / 10000).toBeLessThan(.15);
      expect(at(fit.goal).width).toBeGreaterThan(at(fit.start[fit.move]).width);
    }
  });

  it('misses a real bow and a late shutter even at the right width, and freezes the two reshoots', () => {
    for (const [i, fit] of fittings.entries()) {
      const rig = { ...fit.start, turn: straight(fit), [fit.move]: fit.goal };
      const timed = (t: number) => fitting(shape, i, rig, blocking(i, t, t).aligned);
      expect(timed(4).hit).toBe(true);
      if (i < 2) {
        expect(timed(1.45).reason).toBe('pose');
        expect(timed(deadline).reason).toBe('pose');
        expect(fitting(shape, i, { ...rig, turn: Math.PI - rig.turn }, true).reason).toBe('turn');
      } else expect(blocking(i, 0, 0)).toEqual(blocking(i, 90, 90));
    }
    expect(blocking(0, 1.45, 0)).toMatchObject({ step: 1, bend: 1, aligned: false });
  });

  it('gives exactly one success in 27 choices for each possible sequence, changes it after a miss and rules out constant answers', () => {
    const all = looks.flatMap(a => looks.flatMap(b => looks.map((c): Look[] => [a, b, c]))).filter(validOrder);
    expect(all.length).toBe(24);
    expect(materials.map(m => look(transmission[m]))).toEqual(looks);
    for (const wanted of all) {
      for (let i = 0; i < 24; i++) {
        const again = order(wanted, () => (i + .5) / 24);
        expect(again).not.toEqual(wanted);
        expect(validOrder(again)).toBe(true);
        expect(new Set([...wanted, ...again]).size).toBe(3);
      }
      let passes = 0;
      for (const a of materials) for (const b of materials) for (const c of materials) {
        if (!results(wanted, [a, b, c]).every(r => r.correct)) continue;
        expect(new Set([a, b, c]).size).toBeGreaterThan(1);
        passes++;
      }
      expect(passes).toBe(1);
    }
  });

  it('makes every reporter choice an experiment, with one outcome meeting all the stated conditions', () => {
    const bank = questions(shape);
    for (const round of rounds) expect(bank.filter(q => q.round === round)).toHaveLength(2);
    for (const q of bank) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map(m => JSON.stringify(m.to))).size).toBe(4);
      const start = q.from.rig;
      q.options.forEach(({ to, observation }, i) => {
        if (i) for (const note of Object.values(observation)) expect(note.length).toBeGreaterThan(0);
        if (q.round === 'mask') {
          expect(transmission[to.mask!] === (q.id.endsWith('hide') ? 0 : .5)).toBe(i === 0);
          return;
        }
        const fit = fittings[q.round === 'lamp' ? 2 : 3];
        const delta = project(shape, to.rig).width - project(shape, start).width;
        const grow = q.id.endsWith('wide') || q.id.endsWith('back');
        const fixed = start.trolley === to.rig.trolley &&
          (fit.move === 'lamp' ? start.screen === to.rig.screen : start.lamp === to.rig.lamp);
        expect(fixed && (grow ? delta > 0 : delta < 0)).toBe(i === 0);
      });
    }
  });
});
