import { describe, expect, it } from 'vitest';
import { grips, mark, pocket, propAt, seatAt } from './layout';
import { all, fit, mounted, open, parts, setup, slots, take, type Level } from './model';
import { along, bottom, length } from './parts';
import { opening } from './opening';

describe('hands and props', () => {
  it('gives both pick and drop a usable area at compact landscape scale', () => {
    for (const n of [1, 2, 3, 4] as Level[]) {
      const b = setup(n, () => 0.71);
      for (const { prop, at } of grips(b)) {
        for (const dx of [-40, 40])
          for (const dy of [-40, 40]) {
            expect(propAt(b, { x: at.x + dx, y: at.y + dy })).toBe(prop);
          }
      }
      for (const site of slots)
        if (open(n, site)) {
          const at = mark[site];
          for (const dx of [-40, 40])
            for (const dy of [-40, 40]) {
              expect(seatAt({ x: at.x + dx, y: at.y + dy })).toBe(site);
            }
        }
    }
  });
  it('never picks a fixed part or a duplicate left in a pocket', () => {
    for (const n of [1, 2, 3, 4] as Level[]) {
      const b = setup(n);
      for (const s of slots) expect(propAt(b, mark[s])).toBeUndefined();
      for (const id of all)
        if (b.tray.includes(id)) {
          fit(b, id, parts[id]);
          expect(propAt(b, mark[parts[id]])).toBe(id);
          expect(propAt(b, pocket(b, b.tray.indexOf(id)))).toBeUndefined();
          expect(grips(b).filter(g => g.prop === id)).toHaveLength(1);
        }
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
  it('rewinds the sponge demonstration to a completely empty base', () => {
    const demo = opening();
    expect(demo(1.8).drag?.prop).toBe('sponge');
    expect(mounted(demo(4).board, 'sponge')).toBe(true);
    expect(demo(6.8).frame?.entry.verdict).toBe('loose');
    expect(demo(9.5).board.fit).toEqual(demo(0).board.fit);
    expect(take(demo(9.5).board)).toBeUndefined();
  });
});
