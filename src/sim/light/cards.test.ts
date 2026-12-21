import { describe, expect, it } from 'vitest';
import { levels } from '../../games/light/levels';
import { Trial } from './trial';
import { selection, materials, setMaterial } from './cards';
import { cast, expose, match, project } from './optics';

describe('the shape of the shadow', () => {
  it('includes the edge of a real card as a disc turns to 90 degrees', () => {
    const f = levels[3].stages[0].goal;
    const flat = cast(f, { ...f.pieces[0], yaw: 0 }),
      edge = cast(f, { ...f.pieces[0], yaw: Math.PI / 2 });
    const width = (p: typeof edge) => Math.max(...p.shadow.map((q) => q.x)) - Math.min(...p.shadow.map((q) => q.x));
    expect(width(edge)).toBeGreaterThan(10);
    expect(width(edge)).toBeLessThan(width(flat) * 0.1);
    for (const { through, end, d } of edge.rays!) {
      expect((through.x - f.lamp.z) * f.screen).toBeCloseTo((end.x - f.lamp.z) * d);
      expect((through.y - f.lamp.h) * f.screen).toBeCloseTo((end.y - f.lamp.h) * d);
    }
  });
  it('cannot substitute either other silhouette at any step of the turn', () => {
    for (const stage of levels[3].stages) {
      const p = new Trial({ ...levels[3], stages: [stage] });
      for (const [i, m] of selection.entries()) {
        if (m.sprite === stage.goal.pieces[0].sprite) continue;
        p.select(i);
        for (let degree = 0; degree <= 90; degree++) {
          p.move(degree / 90);
          expect(p.matched, m.sprite + ' at ' + degree).toBe(false);
        }
      }
    }
  });
  it('judges the union of two overlapping shadows and needs both', () => {
    for (const [i, stage] of levels[4].stages.entries()) {
      const casts = project(stage.goal),
        goal = expose(casts);
      const left = expose(casts.slice(0, 1)),
        right = expose(casts.slice(1));
      if (i === 1) expect(match(left, right)).toBe(0);
      else expect(match(left, right)).toBeGreaterThan(0.02);
      const p = new Trial({ ...levels[4], stages: [stage] });
      for (const j of [0, 1]) {
        p.move(p.destination(j), j);
        expect(p.frame.pieces[j].d).toBe(stage.start.pieces[j].d);
        expect(p.matched).toBe(j === 1);
      }
      expect(match(left, goal)).toBeLessThan(0.89);
      expect(match(right, goal)).toBeLessThan(0.89);
    }
  });
  it('multiplies transmittance and reverses from the current density on a rapid tap', () => {
    const f = levels[5].stages[0].goal;
    const a = project(f)[0];
    a.opacity = 0.46;
    expect(Math.max(...expose([a, a])) / 255).toBeCloseTo(1 - 0.54 ** 2, 2);
    const p = new Trial(levels[5]);
    p.predict(0);
    p.begin();
    p.cycle(0);
    for (let i = 0; i < 4; i++) p.tick();
    const x = p.frame.pieces[0].opacity;
    expect(x).toBeGreaterThan(0.145);
    expect(x).toBeLessThan(0.99);
    p.cycle(0);
    expect(p.frame.pieces[0].opacity).toBe(x);
    for (let i = 0; i < 10; i++) p.tick();
    expect(p.frame.pieces[0].opacity).toBeCloseTo(0.46);
  });
  it('requires an actual turn on every stage and keeps all three cards within the screen', () => {
    for (const stage of levels[3].stages) {
      const p = new Trial({ ...levels[3], stages: [stage] });
      for (let i = 0; i < 3; i++) {
        p.select(i);
        expect(p.matched).toBe(false);
        p.move(1);
        expect(p.matched).toBe(false);
      }
      p.select(p.prediction.key);
      p.move(p.position(0, stage.goal));
      expect(p.matched).toBe(true);
    }
    for (const card of selection)
      for (let d = 0; d <= 90; d += 2) {
        const c = cast(levels[3].stages[0].start, { ...card, yaw: (d * Math.PI) / 180 });
        expect(c.rays!.every(({ end: q }) => Math.abs(q.x) <= 159 && q.y >= 0 && q.y <= 400)).toBe(true);
      }
  });
  it('shows a faint glass shadow, less dense than frost and the opaque card', () => {
    for (const piece of levels[5].stages[0].start.pieces) {
      const densities = materials.map((_, i) => {
        const q = { ...piece };
        setMaterial(q, i);
        return Math.max(...expose([cast(levels[5].stages[0].start, q)])) / 255;
      });
      expect(densities[0]).toBeGreaterThan(densities[1]);
      expect(densities[1]).toBeGreaterThan(densities[2]);
      expect(densities[2]).toBeGreaterThanOrEqual(0.12);
      expect(densities[2]).toBeLessThanOrEqual(0.15);
    }
  });
  it('waits for a tap and a settled half second on either pane, including the second one', () => {
    const p = new Trial(levels[5]);
    const see = (n: number) => {
      for (let i = 0; i < n; i++) p.tick(true);
    };
    see(90);
    p.predict(0);
    see(90);
    expect(p.observed).toEqual([false, false, false]);
    p.begin();
    p.cycle(1); // opaque to frost
    see(37);
    expect(p.observed.some(Boolean)).toBe(false);
    see(1);
    expect(p.observed).toEqual([false, true, false]);
    p.cycle(1);
    see(45);
    expect(p.observed).toEqual([false, true, true]);
    p.cycle(0); // glass to opaque
    see(45);
    expect(p.compared).toBe(true);
  });
  it('waits for the asked material even when a quick double tap skips it', () => {
    const p = new Trial({ ...levels[5], stages: [levels[5].stages[1]] });
    p.predict(p.prediction.key);
    p.begin();
    p.cycle(0);
    p.cycle(0);
    p.cycle(1);
    for (let i = 0; i < 12; i++) p.tick();
    expect(p.matched).toBe(false);
    expect(p.guesses).toEqual([]);
    expect(p.demonstrated).toBe(false);
    p.cycle(0);
    p.cycle(0);
    for (let i = 0; i < 12; i++) p.tick();
    expect(p.ready).toBe(true);
    expect(p.guesses).toEqual([true]);
  });
  it('does not award a face on selection and carries the angle across a card swap', () => {
    for (const stage of levels[3].stages) {
      const p = new Trial({ ...levels[3], stages: [stage] });
      p.predict(0);
      p.begin();
      p.select(p.prediction.key);
      for (let i = 0; i < 60; i++) p.tick(true);
      expect(p.observed).toEqual([false, false]);
      p.move(0.65);
      p.select((p.cardIndex + 1) % 3);
      expect(p.position()).toBeCloseTo(0.65);
    }
  });
  it('requires a visible change of separation on the last distance stage', () => {
    const p = new Trial({ ...levels[2], stages: [levels[2].stages[2]] });
    p.predict(0);
    p.begin();
    p.move(p.position() - 3 / p.travel);
    for (let i = 0; i < 60; i++) p.tick(true);
    expect(p.observed).toEqual([false, false]);
  });
  it('asks about a pane missing from the current pair and gives every stage a different goal', () => {
    const targets = new Set();
    for (const stage of levels[5].stages) {
      expect(stage.start.pieces.every((q) => !q.sprite.endsWith(stage.ask))).toBe(true);
      expect(stage.goal.pieces.some((q) => q.sprite.endsWith(stage.ask))).toBe(true);
      targets.add(stage.goal.pieces.map((q) => q.sprite).join());
    }
    expect(targets.size).toBe(3);
  });
  it('never counts a starting pose or the first few pixels, but accepts every card on edge', () => {
    for (const l of [levels[1], levels[4]]) {
      const p = new Trial(l);
      p.predict(0);
      p.begin();
      p.move(p.position() + 3 / p.travel);
      for (let i = 0; i < 80; i++) p.tick(true);
      expect(p.observed.some(Boolean)).toBe(false);
    }
    selection.forEach((_, j) => {
      const p = new Trial(levels[3]);
      p.predict(0);
      p.begin();
      p.select(j);
      p.move(1);
      for (let i = 0; i < 29; i++) p.tick(true);
      expect(p.observed[1]).toBe(false);
      p.tick(true);
      expect(p.observed[1]).toBe(true);
    });
  });
});
