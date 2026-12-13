import { describe, expect, it } from 'vitest';
import { couple, deliver, exchange, materials, melted, start, support, visit, type Leg, type Pair } from './ice';

const cold: Leg = { liner: 'steel', station: 4, stop: false };
const hot: Leg = { liner: 'wood', station: 38, stop: false };

describe('The ice duck', () => {
  it('makes the first swap count, and neither liner lasts the full carpet without a stamp', () => {
    const wood = deliver([cold, hot], true);
    const metal = deliver([cold, { ...hot, liner: 'steel' }], true);
    expect(wood.first.tray).toBeCloseTo(15.55, 2);
    expect(Math.round(wood.second.tray)).toBe(16);
    expect(Math.round(metal.second.tray)).toBe(21);
    expect(wood.end.melt).toBeCloseTo(2.493, 3);
    expect(metal.end.melt).toBeCloseTo(3.102, 3);
    expect([wood.result, metal.result]).toEqual(['right', 'slip']);
    for (const second of [wood, metal]) expect(exchange(second.second, 8).melt).toBeGreaterThan(support);
  });

  it('integrates every leg and both orders independently of the clock rate', () => {
    for (const station of [4, 38] as const) for (const liner of ['steel', 'wood'] as const) {
      for (const last of ['wood', 'steel'] as const) for (const stop of [true, false]) {
        const legs: Pair<Leg> = [{ station, liner, stop }, { station: station === 4 ? 38 : 4, liner: last, stop: !stop }];
        const { end } = deliver(legs);
        let tray = 20, melt = 0;
        for (const leg of [...legs, null]) {
          const k = !leg ? 0 : leg.liner === 'wood' ? .04 : .30;
          const pad = leg?.station ?? 0;
          const steps = (!leg ? 8 : leg.stop ? 4 : 1) * 10000;
          for (let n = 0; n < steps; n++) {
            melt += .02 * tray / 10000;
            tray += (k * (pad - tray) - .02 * tray) / 10000;
          }
        }
        expect(Math.abs(tray - end.tray)).toBeLessThan(.00015);
        expect(Math.abs(melt - end.melt)).toBeLessThan(.00004);
        expect(melt > 2.88).toBe(end.melt > support);
      }
    }
  });

  it('two trays can both read 8°C and finish with different crowns', () => {
    const stop = { ...cold, stop: true };
    const stays = deliver([stop, hot]), gone = deliver([{ ...hot, liner: 'steel' }, stop]);
    expect([stays.end.tray, gone.end.tray].map(Math.round)).toEqual([8, 8]);
    expect([stays.result, gone.result, deliver([hot, stop]).result]).toEqual(['right', 'slip', 'right']);
    const before = visit(start, { ...hot, liner: 'steel' });
    for (let i = 0; i < 100; i++) {
      const a = visit(before, stop, i / 100), b = visit(before, stop, (i + 1) / 100);
      expect(a.tray > b.tray && b.melt > a.melt).toBe(true);
    }
  });

  it('keeps the equal trays isolated, then stops at 21°C in both orientations', () => {
    for (const left of [true, false]) {
      expect(couple(left, 0)).toEqual(left ? [38, 4] : [4, 38]);
      for (let i = 0; i < 100; i++) {
        const [a, b] = couple(left, i / 100);
        expect(a + b).toBeCloseTo(42, 12);
        expect(a > b).toBe(left);
      }
      expect(couple(left, 1)).toEqual([21, 21]);
    }
  });

  it('the clap starts five equal cubes together over one warm rail', () => {
    const finish = materials.map(m => {
      expect(melted(m, 0)).toBe(0);
      expect(melted(m, 11)).toBe(1);
      let t = 0;
      while (t < 11 && melted(m, t) < 1) t += .01;
      return [m, t] as const;
    }).sort((a, b) => a[1] - b[1]);
    expect([finish[0][0], finish[4][0]]).toEqual(['steel', 'air']);
    expect(finish[1][1]).toBeGreaterThan(2 * finish[0][1]);
  });
});
