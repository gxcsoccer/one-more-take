import { previousDay } from './test-plant';
import { describe, expect, it } from 'vitest';
import { dt, inside, tip } from '../../sim/grow';
import { CloseUp, bud } from './take';
import { cutting, viable, rootLimit } from './continuity';
import { fresh, checkpoint } from './progress';

function run(c: CloseUp, t: number) {
  for (let i = 0; i < Math.ceil(t / dt); i++) c.update(dt, false);
}
const zero = { x: 0, y: 0 };
function tap(c: CloseUp, role: 'leaf' | 'sun' | 'camera', side = 0) {
  c.down(role, zero, side);
  c.up();
}

describe('The same actor from one scene change to the next', () => {
  it('bounds hard scribbles without losing a contact at the edge of a well', () => {
    const c = new CloseUp(2, previousDay());
    const p = c.plant;
    const path = p.roots[0].path;
    const w = p.water[0];
    const contact = { x: w.x + w.rx * 0.6 - 0.002, y: w.y + w.ry * 0.8, s: tip(path).s + 7 };
    path.push(contact);
    for (let i = 0; i < 27200; i++) path.push({ x: (i % 6) * 0.13459, y: 39.12846, s: tip(path).s + 1.7 });
    const stored = cutting(p);
    const root = stored.roots[0];
    expect(viable(stored)).toBe(true);
    expect(root.path.length).toBeLessThanOrEqual(rootLimit);
    expect(JSON.stringify(root).length).toBeLessThan(6900);
    expect(tip(root.path).y).toBe(39.13);
    const edge = root.path.find((q) => Math.abs(q.s - contact.s) < 0.01)!;
    expect(inside(edge, w)).toBe(true);
    expect(cutting(new CloseUp(2, stored).plant)).toEqual(stored);
    expect(path.length).toBeGreaterThan(27200);
  });
  it('uses the same saved wood and joints on every retake, including after JSON', () => {
    const yesterday = new CloseUp(2, previousDay());
    const props = cutting(yesterday.plant);
    const save = fresh(9);
    save.done = 2;
    save.plant = props;
    const stored = checkpoint(JSON.parse(JSON.stringify(save)))!;
    expect(viable(stored.plant!)).toBe(true);
    const today = new CloseUp(3, stored.plant);
    expect(cutting(today.plant)).toEqual(props);
    const branch = bud(today.plant);
    today.down('root', zero, 0, branch);
    for (const point of [
      { x: 4, y: 99 },
      { x: -65, y: 129 },
      { x: -119, y: 135 },
    ])
      today.drag(point, point);
    today.up();
    expect(today.plant.roots).toEqual(props.roots);
    run(today, 2.1);
    expect(today.plant.roots).toEqual(props.roots);
    run(today, 1.4);
    expect(today.newTips).toHaveLength(0);
    const small = tip(today.plant.roots[props.roots.length].path);
    run(today, 2.6);
    expect(today.newTips).toHaveLength(2);
    expect(today.newTips[0].y).toBeGreaterThan(small.y);
    expect(today.plant.roots.length).toBe(props.roots.length + 2);
    expect(today.plant.roots.slice(0, props.roots.length)).toEqual(props.roots);
    const q = today.plant.water[1];
    today.down('root', zero, 0, today.newTips[0]);
    today.drag(q, q);
    today.up();
    expect(today.plant.water[1].contact).toBeDefined();
    expect(stored.plant).toEqual(props);
    expect(cutting(new CloseUp(3, stored.plant).plant)).toEqual(props);
    save.plant = { ...props, stalk: [tip(props.stalk)] };
    expect(checkpoint(save)).toBeNull();
  });
  it('uses more water with both blades, and shade interrupts the production of food', () => {
    const hot = new CloseUp(3, previousDay()),
      cool = new CloseUp(3, previousDay()),
      single = new CloseUp(3, previousDay());
    for (const c of [hot, cool, single]) {
      const [left, , , right] = c.plant.water;
      run(c, 2);
      for (const well of [left, right]) {
        expect(well.stock).toBeLessThan(well.seconds);
        expect(well.stock).toBeGreaterThan(0);
      }
      run(c, 18);
      expect(Math.min(left.stock, right.stock)).toBeGreaterThan(0);
      run(c, 6);
      expect(left.stock + right.stock).toBe(0);
      const target = c.plant.water[1];
      c.down('root', zero, 0, c.newTips[0]);
      c.drag(target, target);
      c.up();
    }
    tap(cool, 'sun');
    tap(single, 'leaf', -1);
    for (const c of [hot, cool, single]) run(c, 3.78);
    expect(hot.plant.water[1].stock).toBeLessThan(single.plant.water[1].stock);
    expect(hot.plant.water[1].stock).toBeLessThan(cool.plant.water[1].stock);
    expect(hot.plant.store).toBeGreaterThan(cool.plant.store);
    expect(hot.plant.store).toBeGreaterThan(single.plant.store);
    expect(single.plant.leaves[1].open).toBe(0);
    tap(single, 'leaf', -1);
    run(single, 1);
    expect(single.plant.leaves[1].open).toBe(1);
    tap(cool, 'sun');
    expect(cool.heat?.shaded).toBe(false);
  });
  it('curls a blade with the first dry pocket and leaves manual folds alone', () => {
    const c = new CloseUp(3, previousDay());
    const h = c.heat!;
    run(c, 20.3);
    expect(h.detail).toBe(1);
    expect(h.loss(1)).toBe(1);
    expect(c.plant.water[0].stock).toBeGreaterThan(0);
    run(c, 0.6);
    expect(c.plant.water[0].stock).toBe(0);
    expect(h.detail).toBe(1);
    expect(h.example).toBe(1);
    expect(h.loss(1)).toBe(0);
    expect(c.plant.leaves[1].open).toBe(0);
    expect(h.demand).toBe(1);
    run(c, 3.17);
    expect(c.plant.water[3].stock).toBe(0);
    expect(h.dryAge(3)).toBeGreaterThan(2.35);
    expect(h.detail).toBe(1);
    expect(h.loss(1)).toBe(0);
    run(c, 0.7);
    expect(h.dryAge(3)).toBeGreaterThan(3);
    expect(h.detail).toBe(1);
    run(c, 1.37);
    expect(h.detail).toBe(0);
    expect(h.fan).toBeGreaterThan(0);
    expect(c.demo?.part).toBe('fold');
    expect(h.suggest(c.plant)).toBe(0);
    expect(h.demand).toBe(2);
    expect(c.plant.leaves[1].open).toBe(1);
    const manual = new CloseUp(3, previousDay());
    tap(manual, 'leaf', 1);
    run(manual, 22);
    expect(manual.heat!.detail).toBe(0);
    expect(manual.heat!.loss(0)).toBe(0);
    expect(manual.heat!.loss(1)).toBe(1);
  });
  it('takes a drag on the sun as well as a tap and lets a cancelled drag go', () => {
    const c = new CloseUp(3, previousDay());
    const q = { x: -78, y: -14 };
    for (const cancel of [true, false]) {
      c.down('sun', zero);
      c.drag(q, q);
      c.up(cancel);
      run(c, 0.2);
      expect(c.heat!.shaded).toBe(!cancel);
    }
    expect(c.heat!.loss(0)).toBeCloseTo(0.19);
    expect(c.heat!.demand).toBeCloseTo(0.38);
  });
  it('drains stored food with every blade folded on the carried plant', () => {
    const c = new CloseUp(3, previousDay());
    run(c, 0.45);
    for (const [i, leaf] of c.plant.leaves.entries()) {
      c.down('leaf', zero, leaf.side, undefined, i);
      c.up();
    }
    run(c, 1);
    const food = c.plant.store;
    run(c, 6);
    expect(c.plant.leaves.every((l) => l.open === 0)).toBe(true);
    expect(c.heat!.demand).toBe(0);
    expect(c.plant.gold).toEqual([]);
    expect(c.plant.store).toBeCloseTo(food - 2);
  });
  it('never takes the last photograph or advances into a prediction while held', () => {
    const c = new CloseUp(3, previousDay());
    const start = c.plant.water[1].stock;
    c.down('leaf', zero, 1);
    run(c, 20);
    expect(c.plant.water[1].stock).toBe(start);
    c.up(true);
    expect(c.heat!.folded.size).toBe(0);
    run(c, 40);
    expect(c.sag).toBe(1);
    tap(c, 'camera');
    expect(c.photo).toBeUndefined();
    expect(c.proof).toBeUndefined();
  });
});
