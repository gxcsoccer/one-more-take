import { describe, expect, it } from 'vitest';
import kit from '../../../public/assets/body/kit.json';
import { Intestine, type Particle } from './absorption';
import { dt, between, distance, type Pair } from '../body';
import { nutrients, water } from '../../games/body/levels';
import { Demonstration } from '../../games/body/demonstrate';

const tracks = Object.fromEntries(Object.entries(kit.paths).map(([k, ps]) => [k, ps.map(([x, y]): Pair => [x, y])]));
function run(p: Intestine, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) p.step();
}
function absorb(p: Intestine, q: Particle) {
  expect(p.down(q.pos)).toBe(true);
  p.move(q.goal.point);
  p.up();
  expect(q.pass?.entered).toBe(false);
  run(p, 0.2);
  expect(q.pass?.entered).toBe(true);
}
describe.each([nutrients, water])('$region intestine', (level) => {
  it('reaches a visible destination at the inlet, bends, folds and exit', () => {
    const p = new Intestine({ ...level, fractions: [0] }, tracks);
    p.started = true;
    // Sample a single moving parcel through the entire path, including
    // the first bend where a hidden stretch of blood vessel is closest.
    for (let s = 0; s < p.tube.length - 10; s += 10) {
      const item = p.particles[0];
      item.s = s;
      run(p, 0.1);
      const pos = item.pos;
      expect(distance(item.centre, item.goal.point)).toBeGreaterThan(70);
      expect(p.down(pos)).toBe(true);
      p.move(item.goal.point);
      p.up();
      expect(item.pass).toBeDefined();
      item.pass = undefined;
      item.pos = pos;
    }
  });
  it('counts once on arrival in the receiving system, never on press, cancellation or a partial pull', () => {
    const p = new Intestine(level, tracks),
      q = p.particles[1];
    const start = q.pos;
    expect(p.down(start)).toBe(true);
    p.up();
    run(p, 0.35);
    expect(p.count).toBe(0);
    p.down(q.pos);
    p.move(between(q.pos, q.goal.point, 0.18));
    run(p, 0.3);
    p.up(true);
    run(p, 0.27);
    expect(p.count).toBe(0);
    expect(q.back).toBeUndefined();
    p.down(q.pos);
    const goal = q.goal.point;
    p.move(goal);
    run(p, 0.13);
    expect(p.count).toBe(0);
    run(p, 0.05);
    expect(p.count).toBe(1);
    p.move(start);
    p.move(goal);
    p.up();
    run(p, 1.5);
    expect(p.count).toBe(1);
    expect(q.pass?.entered).toBe(true);
    if (!p.water) expect(distance(q.pos, q.pass!.goal.track!.nearest(q.pos))).toBeLessThan(0.01);
    else expect(q.pos).toMatchObject({ x: 138, y: 409 });
  });
  it('allows a miss to leave with the meal and never awards a star for waiting', () => {
    const p = new Intestine(level, tracks);
    run(p, 100);
    expect(p.missed).toBe(0);
    const q = p.particles[0];
    p.down(q.pos);
    p.up();
    run(p, (p.tube.length / level.flow) * 0.85);
    expect(p.missed).toBeGreaterThan(0);
    run(p, 75);
    expect(p.retried).toBeGreaterThan(100);
    expect(p.count).toBe(0);
    expect(p.available.length).toBe(p.total);
    expect(p.started).toBe(false);
    expect(p.count).toBe(0);
    expect(p.won).toBeUndefined();
    expect(p.available.length).toBeGreaterThan(0);
  });
  it('can finish at the visible minimum, after a held press releases', () => {
    const p = new Intestine(level, tracks);
    for (let i = 0; i < level.needed; i++) absorb(p, p.available.at(-1)!);
    expect(p.ready).toBe(true);
    p.down(p.exit);
    p.up(true);
    expect(p.ending).toBe(false);
    p.pressed = true;
    p.down(p.exit);
    p.up();
    run(p, 3);
    expect(p.won).toBeUndefined();
    p.pressed = false;
    run(p, 0.3);
    expect(p.won?.stars).toEqual([true, false, false]);
  });
  it('earns all three stars by collecting every particle on the first pass', () => {
    const p = new Intestine(level, tracks);
    for (const q of p.particles.slice().reverse()) absorb(p, q);
    run(p, 3);
    expect(p.count).toBe(p.total);
    expect(p.missed).toBe(0);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('guides one real transfer on a separate model', () => {
    const p = new Intestine(level, tracks),
      guide = new Demonstration(p);
    while (!guide.done) guide.step();
    expect(p.count).toBe(1);
    expect(p.won).toBeUndefined();
  });
});
