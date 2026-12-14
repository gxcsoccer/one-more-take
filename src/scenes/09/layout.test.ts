import { planDays, tools } from './care';
import { describe, expect, it } from 'vitest';
import { arrival, view, changeTime, grips, centre, pocket, propAt, seatAt, seats, placeItem, toolAt } from './layout';
import { all, fit, mounted, open, parts, setup, slots, take, type DoubleLevel } from './model';
import { along, bottom, length } from './parts';
import { opening } from './opening';

describe('hands and props', () => {
  it('gives both pick and drop a usable area at compact landscape scale', () => {
    for (const n of [1, 2, 3, 4, 5, 6] as DoubleLevel[]) {
      const b = setup(n, () => 0.71);
      for (const { prop, at } of grips(b)) {
        for (const dx of [-40, 40])
          for (const dy of [-40, 40]) {
            expect(propAt(b, { x: at.x + dx, y: at.y + dy })).toBe(prop);
          }
      }
      for (const site of slots)
        if (open(n, site)) {
          const at = centre(b)[site];
          for (const dx of [-40, 40])
            for (const dy of [-40, 40]) {
              expect(seatAt({ x: at.x + dx, y: at.y + dy }, b)).toBe(site);
            }
        }
    }
  });
  it('never picks a fixed part or a duplicate left in a pocket', () => {
    for (const n of [1, 2, 3, 4, 5, 6] as DoubleLevel[]) {
      const b = setup(n);
      for (const s of slots) expect(propAt(b, centre(b)[s])).toBe(open(n, s) ? b.fit[s] : undefined);
      for (const id of all)
        if (b.tray.includes(id)) {
          fit(b, id, parts[id]);
          expect(propAt(b, centre(b)[parts[id]])).toBe(id);
          expect(propAt(b, pocket(b, b.tray.indexOf(id)))).toBeUndefined();
          expect(grips(b).filter(g => g.prop === id)).toHaveLength(1);
        }
    }
  });
  it('moves the leaf grips with a shorter stem and leaves the actor intact', () => {
    const b = setup(4);
    fit(b, 'short', 'trunk');
    for (const { at, site } of seats(b)) {
      for (const dx of [-40, 40]) for (const dy of [-40, 40]) expect(seatAt({ x: at.x + dx, y: at.y + dy }, b)).toBe(site);
    }
    const c = planDays();
    expect(placeItem(c, 'roots', 'foot')).toBe(false);
    expect(placeItem(c, 'can', 'soil')).toBe(true);
    expect(propAt(c, toolAt('can', 'soil'))).toBe('can');
    expect(propAt(c, { x: 512, y: 455 })).toBeUndefined();
    for (const k of tools)
      for (const { site, at } of seats(c, k)) {
        for (const dx of [-40, 40])
          for (const dy of [-40, 40]) expect(seatAt({ x: at.x + dx, y: at.y + dy }, c, k)).toBe(site);
      }
  });
  it('keeps the fan in the frame and restores the board projection after a pan', () => {
    for (const n of [4, 5, 6] as const) {
      const a = arrival(n, changeTime).view(4 / 3);
      expect(a).toMatchObject(view(4 / 3));
      if (n === 4)
        for (let i = 0; i < 25; i++) {
          const k = arrival(4, i * 0.1).view(4 / 3);
          expect(k.centreX - k.width / 2).toBeLessThan(-45);
        }
    }
    const c = planDays();
    expect(seatAt({ x: 512, y: 228 }, c, 'lamp')).toBe('face');
    expect(seatAt({ x: 512, y: 228 }, c, 'can')).toBeUndefined();
    expect(seatAt({ x: 880, y: 470 }, c, 'can')).toBe('floor');
    expect(seatAt({ x: 520, y: 448 }, c, 'can')).toBe('soil');
  });
  it('keeps a placed can and a narrow lamp clear of either screen', () => {
    const near = toolAt('screen', 'left').x,
      far = toolAt('screen', 'right').x;
    for (const k of ['leaf', 'soil', 'face'] as const) {
      const head = toolAt('lamp', k);
      expect(head.x - 52).toBeGreaterThan(near + 28);
      expect(head.x + 52).toBeLessThan(far - 28);
    }
    for (const k of ['leaf', 'soil', 'floor'] as const) {
      const can = toolAt('can', k);
      expect(Math.abs(can.x - near)).toBeGreaterThan(82);
      expect(Math.abs(can.x - far)).toBeGreaterThan(82);
    }
  });
  it('returns to the wide view before revealing the sides of a close shot', () => {
    for (const level of [5, 6] as const) {
      for (let i = 0; i <= 228; i++) {
        const a = arrival(level, i / 100),
          v = a.view(4 / 3);
        // Include the hub's forward projection and the guard ring.
        if (a.sides) expect(v.centreX - v.width / 2).toBeLessThan(((-34.2 - 13 * a.sides) * 300) / 291);
      }
      expect(arrival(level, changeTime)).toMatchObject({ roll: 1, lever: 1, sides: 1, zoom: 0 });
    }
  });
  it('bends the flowing hose without retracting its tip into the stem', () => {
    for (const bend of [0, 0.001, 0.14, 0.8, 1]) {
      const p = along(0, bend, false);
      expect(p.x).toBeCloseTo(0);
      expect(p.y).toBeCloseTo(bottom);
      let arc = 0;
      for (let i = 0; i < 40; i++) {
        const a = along(i / 40, bend, false),
          b = along((i + 1) / 40, bend, false);
        arc += Math.hypot(a.x - b.x, a.y - b.y);
      }
      expect(arc).toBeCloseTo(length, 2);
    }
    expect(along(1, 1, false).y).toBeLessThan(bottom + length / 2);
  });
  it('calls every check and rewinds the failed water test without giving away a prop', () => {
    const demo = opening();
    expect(setup(1).tray).not.toContain('bolt');
    expect(demo(1.8).drag?.prop).toBe('bolt');
    expect(mounted(demo(4).board, 'bolt')).toBe(true);
    expect(demo(6.8).frame?.entry.verdict).toBe('sealed');
    expect([4, 6, 8.7].map(t => demo(t).step)).toEqual([0, 1, 2]);
    expect(demo(9.46).frame).toMatchObject({ dry: 1, water: 0, bloom: 0 });
    expect(demo(11.24).board.fit).toEqual(demo(0).board.fit);
    expect(take(demo(11.24).board)).toBeUndefined();
  });
});
