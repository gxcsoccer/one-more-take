import { describe, it, expect } from 'vitest';
import { Machine, bore, sphere, parts, temperatures, bellHeight, rim, type Direction, type Part } from './hat';

function apply(m: Machine, part: Part, dir: Direction, t: number) {
  m.touch(part, dir);
  for (let j = 0; j < Math.round(60 * t); j++) {
    m.touch(part, dir, true);
    m.step(1 / 60);
  }
  return m.read();
}
describe('The magician’s actual working parts', () => {
  it('starts in one room and exchanges heat with it on both sides of ambient', () => {
    const m = new Machine();
    expect(temperatures(m.read())).toEqual([20, 20, 20, 20, 20]);
    for (const i of parts) {
      m.touch(i, i % 2 ? 1 : -1);
    }
    m.step(1);
    const s = m.read();
    expect(s.ring).toBeLessThan(20);
    expect(s.liquid).toBeGreaterThan(20);
    expect(s.gas).toBeLessThan(20);
    expect(s.water).toBeGreaterThan(20);
    expect(s.ball).toBeLessThan(20);
    m.step(120);
    for (const t of temperatures(m.read())) expect(t).toBeCloseTo(20, 4);
  });
  it('passes a smaller ball OR a larger ring, at 50 °C and beyond', () => {
    expect(bore(20)).toBeLessThan(sphere(20));
    expect(bore(20)).toBeGreaterThan(sphere(0));
    for (const t of [40, 50, 60, 70, 80]) expect(bore(t)).toBeGreaterThan(sphere(20));
    const m = new Machine();
    expect(apply(m, 0, 1, 1).fits).toBe(true);
    expect(m.read().ring).toBeGreaterThan(50);
    expect(apply(m, 0, 1, 8).fits).toBe(true);
    expect(apply(new Machine(), 4, -1, 1.45).fits).toBe(true);
    expect(apply(new Machine(), 0, -1, 2).fits).toBe(false);
    expect(apply(new Machine(), 4, 1, 2).fits).toBe(false);
  });
  it('tracks both diameters, including two simultaneous opposing strokes', () => {
    const m = new Machine();
    m.touch(0, 1);
    m.touch(4, -1);
    m.step(0.17);
    expect(m.read().fits).toBe(true);
    expect(m.read().ring).toBeLessThan(35);
    expect(m.read().ball).toBeGreaterThan(5);
  });
  it('compares the column with the bell striker and raises the platform with the gas', () => {
    const m = new Machine();
    const initial = m.read();
    expect(initial.air).toBe(7);
    expect(initial.level).toBeLessThan(bellHeight);
    expect(apply(m, 1, -1, 1).level).toBeLessThan(initial.level);
    expect(apply(m, 1, 1, 1).level).toBeGreaterThan(bellHeight);
    const up = apply(m, 2, 1, 1);
    expect(up.lift).toBeCloseTo(rim, 7);
    expect(up.bellows).toBeGreaterThan(2 * initial.bellows);
    expect(up.air / initial.air).toBeCloseTo((273.15 + up.gas) / 293.15, 6);
    const low = apply(m, 2, -1, 3);
    expect(low.lift).toBeLessThan(initial.lift);
    expect(low.bellows).toBeLessThan(initial.bellows);
  });
  it('keeps 0 °C on both sides of the phase change, never refreezing hot water', () => {
    const m = new Machine();
    const half = apply(m, 3, -1, 3.19);
    expect(half.water).toBe(0);
    expect(half.ice).toBeCloseTo(0.5, 1);
    const ice = apply(m, 3, -1, 1.48);
    expect(ice.ice).toBe(1);
    expect(ice.water).toBe(0);
    m.step(11);
    expect(m.read().ice).toBe(1);
    expect(m.read().thickness).toBe(1);
    const melt = apply(m, 3, 1, 0.16);
    expect(melt.water).toBe(0);
    expect(melt.ice).toBeLessThan(1);
    expect(apply(m, 3, 1, 5.2).water).toBeGreaterThan(60);
    for (let n = 0; n < 100; n++) {
      m.step(0.2);
      expect(m.read().ice).toBe(0);
      expect(m.read().water).toBeGreaterThanOrEqual(20);
    }
  });
  it.each(['bench', 'rehearsal', 'take'] as const)('keeps an insulated sheet until heat is supplied in %s', (rig) => {
    const m = new Machine();
    apply(m, 3, -1, 4.7);
    m.stop(3);
    m.step(150, false, rig);
    expect(m.read()).toMatchObject({ water: 0, ice: 1, thickness: 1 });
    m.touch(3, 1);
    m.step(0.36, false, rig);
    m.stop(3);
    const partial = m.read();
    expect(partial.water).toBe(0);
    expect(partial.ice).toBeGreaterThan(0);
    expect(partial.ice).toBeLessThan(1);
    m.step(35, false, rig);
    expect(m.read().ice).toBe(partial.ice);
    m.step(1.37, true, rig);
    expect(m.read()).toMatchObject({ water: 20, ice: 0 });
  });
  it('cools from 75 through liquid readings, then stays at zero across the front', () => {
    const m = new Machine();
    apply(m, 3, 1, 3.06);
    let prev = m.read().water;
    expect(prev).toBeCloseTo(75, 0);
    for (let i = 0; i < 35; i++) {
      const s = apply(m, 3, -1, 0.25);
      expect(prev - s.water).toBeLessThanOrEqual(4.51);
      if (i < 19) expect(s.ice).toBe(0);
      if (i >= 20) expect(s.water).toBe(0);
      if (i === 24) expect(s.ice).toBeCloseTo(0.5, 1);
      prev = s.water;
    }
    expect(m.read().ice).toBe(1);
  });
  it('holds at 100 while steam leaves the tray and recovers it at the cold plate', () => {
    const m = new Machine();
    expect(apply(m, 3, 1, 4).steam).toBe(0);
    const boil = apply(m, 3, 1, 1.4);
    expect(boil.water).toBe(100);
    expect(boil.steam * 130).toBeCloseTo(1.9, 0);
    const more = apply(m, 3, 1, 2);
    expect(more.water).toBe(100);
    expect((more.steam - boil.steam) * 130).toBeCloseTo(4, 4);
    expect(apply(m, 3, -1, 1.8).steam).toBe(0);
    expect(m.read().water).toBeLessThan(100);
    expect(apply(m, 3, -1, 10).ice).toBe(1);
  });
  it.each([14, 30, 60, 120])(
    'melts the return sheet at zero and loses water throughout the full take at %i Hz',
    (hz) => {
      const m = new Machine();
      m.reset('return');
      let last = 0;
      for (let frame = 1; frame <= 60 * hz; frame++) {
        m.touch(3, 1, true);
        m.step(1 / hz, false, 'return');
        const s = m.read();
        if (frame < 4.49 * hz) expect(s.thickness).toBeGreaterThan(0);
        if (s.thickness > 0) expect(s.water).toBe(0);
        if (s.water > 0) expect(s.ice).toBe(0);
        if (frame % hz === 0 && frame >= 11 * hz) {
          expect(s.boiling).toBe(true);
          expect(s.water).toBe(100);
          expect(s.steam).toBeGreaterThan(last);
          if (last) expect(130 * (s.steam - last)).toBeCloseTo(2, 4);
          last = s.steam;
        }
      }
      expect(130 * (1 - last)).toBeGreaterThan(29);
      expect(130 * (1 - last)).toBeLessThan(31);
      m.stop(3);
      m.step(4, false, 'return');
      expect(m.read().boiling).toBe(false);
      expect(m.read().condensing).toBe(false);
      expect(m.read().steam).toBeCloseTo(last);
    }
  );
  it('stops bubbling when an unlimited rehearsal actually runs dry', () => {
    const m = new Machine();
    const result = apply(m, 3, 1, 78);
    expect(result.steam).toBeCloseTo(1);
    expect(result.boiling).toBe(false);
    m.stop(3);
    m.step(2);
    expect(m.read().condensing).toBe(true);
    expect(m.read().steam).toBeLessThan(1);
  });
  it('cools immediately below the condenser and returns water a little at a time', () => {
    const m = new Machine();
    const full = apply(m, 3, 1, 9.9);
    m.stop(3);
    m.step(0.9);
    const cool = m.read();
    expect(cool.water).toBeLessThan(99);
    expect(cool.condensing).toBe(true);
    expect(cool.steam).toBeGreaterThan(0);
    expect(cool.steam).toBeLessThan(full.steam);
    m.step(9);
    expect(m.read().condensing).toBe(false);
    expect(m.read().steam).toBe(0);
  });
  it('gives the four props different steady readings while only the water boils', () => {
    const m = new Machine();
    for (const i of parts) m.touch(i, 1);
    m.step(0.5);
    expect(new Set(temperatures(m.read())).size).toBe(5);
    for (const i of parts) {
      const up = apply(m, i, 1, 12);
      expect(temperatures(up)[i]).toBeCloseTo([126, 93, 50, 100, 114][i], 1);
      const down = apply(m, i, -1, 12);
      expect(temperatures(down)[i]).toBeCloseTo(0, 1);
    }
  });
  it('opens the same air relief valve during play and filming', () => {
    for (const rig of ['bench', 'rehearsal', 'take', 'return'] as const) {
      const m = new Machine();
      for (let i = 0; i < 240; i++) {
        m.touch(2, 1, true);
        m.step(1 / 60, false, rig);
      }
      expect(m.read()).toMatchObject({ gas: 50, lift: rim });
    }
  });
  it('preserves the same heat input across frame rates', () => {
    const run = (hz: number) => {
      const m = new Machine();
      for (const i of parts) m.touch(i, i % 2 ? -1 : 1);
      for (let f = 0; f < 3 * hz; f++) m.step(1 / hz);
      return m.read();
    };
    expect(run(30)).toEqual(run(120));
    expect(run(60)).toEqual(run(17));
  });
});
