import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import { circulation, via } from './circulation';
import { circuit } from './performance';
import { board, dist, ends, heart, p, pipes } from './model';

describe('Visible circulation', () => {
  const { channels, outlet, display } = circulation(new Group(), p(230, 464));
  it('each gap stops at the incoming mouth, including the two return routes', () => {
    for (const id of pipes) {
      const line = channels[id];
      expect(line.at(1, false)).toEqual(ends(id)[0]);
      expect(line.at(0, false)).toEqual(line.at(0));
    }
    for (const id of ['arm', 'leg'] as const) {
      expect(channels[id].at(0)).toEqual(heart);
      expect(channels[id === 'arm' ? 'armBack' : 'legBack'].at(1)).toEqual(heart);
    }
    expect(channels.air.at(1)).toEqual(heart);
    expect(channels.gut.at(1)).toEqual(heart);
  });
  it('the fitted tube stays on screen for its share of the trip', () => {
    for (const id of pipes) {
      const line = channels[id], [start, end] = ends(id);
      const onTube = Array.from({ length: 101 }, (_, i) => line.at(i / 100))
        .filter(q => Math.abs(dist(q, start) + dist(q, end) - dist(start, end)) < 0.01);
      expect(onTube.length).toBeGreaterThan(17);
      expect(dist(onTube[0], start)).toBeLessThan(4);
      expect(dist(onTube.at(-1)!, end)).toBeLessThan(4);
    }
  });
  it('carries both colours through a shared stem right up to the same tendons', () => {
    const b = board(6);
    const open = circuit(b);
    display(b, open, [], 4, 2);
    for (const id of ['arm', 'leg'] as const) {
      expect(channels[id].root.visible).toBe(false);
      expect(outlet(open, id).at(1)).toEqual(ends('fork')[0]);
    }
    b.parts[3].site = 'fork';
    const flow = circuit(b);
    for (const limb of ['arm', 'leg'] as const) {
      const route = outlet(flow, limb);
      expect(route.at(0)).toEqual(heart);
      expect(dist(route.at(1), channels[limb].at(1))).toBeLessThan(1e-8);
      const samples = Array.from({ length: 101 }, (_, i) => route.at(i / 100));
      expect(Math.min(...samples.map(a => dist(a, ends('fork')[0])))).toBeLessThan(3);
      expect(Math.min(...samples.map(a => dist(a, ends('fork')[1])))).toBeLessThan(3);
    }
  });
  it('passes the hinge at constant speed even for the shortest hook', () => {
    const a = p(0, 0), h = p(10, 0), b = p(10, 30);
    expect(via(a, h, b, 0.25)).toEqual(h);
    expect(via(a, h, b, 0.5)).toEqual(p(10, 10));
    expect(via(a, a, h, 0.5)).toEqual(p(5, 0));
    expect(via(a, h, h, 1)).toEqual(h);
    expect(via(h, h, h, 0)).toEqual(h);
  });
});
