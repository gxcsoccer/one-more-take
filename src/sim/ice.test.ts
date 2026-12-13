import { describe, expect, it } from 'vitest';
import {
  advance,
  burn,
  duration,
  pulse,
  reach,
  routes,
  spoon,
  travel,
  woodCost,
  type Board,
  type Material,
} from './ice';

function line(...materials: Material[]): Board {
  return {
    nodes: Array.from({ length: materials.length + 1 }, (_, i) => ({ x: i, z: 0 })),
    links: materials.map((_, i) => ({ a: i, b: i + 1, length: 1, slot: i })),
    stoves: [0],
    actors: [{ at: materials.length, thaw: true }],
    start: materials,
  };
}

describe('One stove pulse', () => {
  it('travels through adjacent metal, in either direction, with a finite budget', () => {
    const b = line('steel', 'steel', 'steel');
    expect(routes(b, b.start)).toEqual([0, 1, 2, 3]);
    b.stoves = [3];
    b.actors[0].at = 0;
    expect(routes(b, b.start)).toEqual([3, 2, 1, 0]);
    const run = pulse(b, b.start),
      hands = b.start.map(spoon);
    advance(b, hands, run, (travel / reach) * 0.45);
    expect(hands[2].surface.at(-1)).toBeGreaterThan(0.9);
    expect(hands[2].surface[0]).toBe(0);
    expect(run.hits[0]).toBe(Infinity);
    advance(b, hands, run, burn);
    expect(run.hits[0]).toBeCloseTo((3 * travel) / reach);
  });
  it('warms a wooden tip without reaching the far end during this burn', () => {
    const b = line('wood', 'steel'),
      run = pulse(b, b.start),
      hands = b.start.map(spoon);
    expect(run.path[1]).toBe(woodCost);
    expect(woodCost).toBeGreaterThan(reach);
    advance(b, hands, run, burn);
    expect(hands[0].surface[0]).toBeGreaterThan(0.42);
    expect(hands[0].surface.at(-1)).toBeLessThan(0.001);
    expect(Math.max(...hands[1].surface)).toBe(0);
    expect(run.hits).toEqual([Infinity]);
    expect(duration(b, b.start, run)).toBeLessThan(travel);
  });
  it('clears both contact fronts when a real hot spoon is moved onto a tray', () => {
    const b = line('steel');
    const metal = spoon('steel'),
      maple = spoon('wood');
    const cook = (m: Material) => pulse(b, [m]);
    advance(b, [metal, maple], cook('steel'), burn);
    expect(Math.min(...metal.surface)).toBeGreaterThan(0.9);
    advance(b, [maple, metal], cook('wood'), burn);
    expect(Math.max(...metal.surface)).toBe(0);
    expect(maple.surface[0]).toBeGreaterThan(0);
    advance(b, [metal, maple], cook('steel'), 0);
    expect(Math.max(...maple.surface, ...metal.surface)).toBe(0);
    expect([maple.a, maple.b]).toEqual([0, 0]);
  });
  it('takes the shorter of two metal routes and never feeds a pipe back from a plate', () => {
    const b = line('steel', 'steel');
    b.links.push({ a: 2, b: 0, length: 8, slot: -1 });
    const run = pulse(b, b.start);
    advance(b, b.start.map(spoon), run, burn);
    expect(run.path[2]).toBe(2);
    expect(run.pipes[2].a).toBe(0);
    expect(run.pipes[2].b).toBe(reach);
  });
  it('replays a frame exactly while rewinding, independent of step size', () => {
    const b = line('steel', 'steel', 'steel'),
      run = pulse(b, b.start),
      pieces = b.start.map(spoon);
    advance(b, pieces, run, 1.72);
    const half = structuredClone([pieces, run]);
    advance(b, pieces, run, burn);
    expect(Number.isFinite(run.hits[0])).toBe(true);
    advance(b, pieces, run, 1.72);
    expect([pieces, run]).toEqual(half);
    advance(b, pieces, run, 0);
    expect(run.contacts.some(Boolean)).toBe(false);
    expect(pieces.every((p) => p.surface.every((x) => x === 0))).toBe(true);
  });
  it('lets an exact arrival finish thawing but stops one instant short on a longer route', () => {
    const b = line('steel');
    b.links[0].length = reach;
    const run = pulse(b, b.start);
    advance(b, b.start.map(spoon), run, burn);
    expect(run.hits[0]).toBe(travel);
    expect(duration(b, b.start, run)).toBeGreaterThanOrEqual(travel + 0.78);
    b.links[0].length = reach + 0.001;
    const late = pulse(b, b.start);
    advance(b, b.start.map(spoon), late, 100);
    expect(late.hits[0]).toBe(Infinity);
  });
});
