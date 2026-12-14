import { describe, expect, it } from 'vitest';
import {
  all,
  complete,
  dayAt,
  fit,
  foodAt,
  mounted,
  parts,
  segment,
  setup,
  slots,
  take,
  type DoubleLevel,
  type Part,
  type Verdict,
} from './model';
const levels: DoubleLevel[] = [1, 2, 3, 4, 5, 6];
function shoot(level: DoubleLevel, ...ids: Part[]) {
  const b = setup(level);
  for (const id of ids) expect(fit(b, id, parts[id])).toBe(true);
  return take(b)!;
}
describe('storm double', () => {
  it('accepts only available parts at their own site', () => {
    for (const level of levels) {
      const b = setup(level);
      expect(b.tray).toHaveLength(level < 4 ? 3 : level === 6 ? 6 : 9);
      expect(new Set(b.tray).size).toBe(b.tray.length);
      expect(take(b)).toBeUndefined();
      for (const id of all) {
        const s = parts[id];
        for (const other of slots) if (s !== other) expect(fit(b, id, other)).toBe(false);
        expect(fit(b, id, s)).toBe(b.tray.includes(id));
      }
      expect(complete(b)).toBe(true);
    }
  });
  it('allows a stable swap, a cancelled drop and a real return to the same tray', () => {
    const b = setup(4, () => 0.33),
      tray = [...b.tray];
    fit(b, 'sponge', 'foot');
    fit(b, 'hose', 'trunk');
    fit(b, 'leaves', 'crown');
    const record = take(b)!;
    expect(record.entry).toMatchObject({ verdict: 'loose', more: true });
    expect(fit(b, 'roots')).toBe(false);
    expect(mounted(b, 'sponge')).toBe(true);
    fit(b, 'roots', 'foot');
    expect(mounted(b, 'sponge')).toBe(false);
    expect(take(b)!.entry).toMatchObject({ verdict: 'floppy', more: false });
    expect(record.frame(52).entry.foot).toBe('sponge');
    expect(fit(b, 'hose', 'tray')).toBe(true);
    expect(take(b)).toBeUndefined();
    expect(b.fit).toEqual({ foot: 'roots', crown: 'leaves' });
    fit(b, 'stem', 'trunk');
    expect(take(b)!.passed).toBe(true);
    expect(b.tray).toEqual(tray);
  });
  it('can play every build, including mixed faults, with bounded repeatable frames', () => {
    const counts: Partial<Record<Verdict, number>>[] = [];
    for (const level of levels) {
      const b = setup(level);
      const tally: Partial<Record<Verdict, number>> = {};
      const [bases, rods, tops] = slots.map(s => (b.fit[s] ? [b.fit[s]!] : b.tray.filter(k => parts[k] === s)));
      for (const foot of bases)
        for (const trunk of rods)
          for (const crown of tops) {
            b.fit = { foot, trunk, crown };
            const { entry, frame, end, verdict, passed } = take(b)!;
            tally[verdict] = 1 + (tally[verdict] ?? 0);
            expect(frame(0).phase).toBe('wind');
            expect(frame(end + 100)).toEqual(frame(end));
            expect(frame(end).phase).toBe('result');
            expect(frame(end).water).toBe(!entry.absorbed ? 0 : trunk === 'steel' ? 0.33 : 1);
            expect(frame(end).food).toBe(Number(passed));
            expect(frame(end).bloom).toBe(Number(passed));
            expect(frame(end).dry).toBe(Number(entry.held && !entry.carried));
            if (passed) {
              expect(frame(foodAt).food).toBe(0);
              expect(frame(foodAt + 2.1).food).toBeGreaterThan(0.2);
              expect(frame(9.3).date).toBe(4);
            }
            if (!entry.held) expect(frame(end).lift).toBe(1);
            expect(frame(end / 2)).toEqual(take(b)!.frame(end / 2));
          }
      counts.push(tally);
    }
    expect(counts).toEqual([
      { sealed: 1, bloom: 1, loose: 1 },
      { blocked: 1, floppy: 1, bloom: 1 },
      { counterfeit: 1, bloom: 1, shiny: 1 },
      { loose: 9, floppy: 6, toppled: 3, sail: 1, counterfeit: 3, bloom: 5 },
      { sealed: 9, toppled: 6, covered: 6, blocked: 3, shiny: 1, bloom: 2 },
      { sealed: 3, stranded: 3, blocked: 1, bloom: 2 },
    ]);
  });
  it('lets the head sag in wind and shows water travelling round the bend', () => {
    const cup = shoot(1, 'cup'),
      steel = shoot(2, 'steel'),
      hose = shoot(2, 'hose');
    expect(cup.entry).toMatchObject({ held: true, absorbed: false, test: 1 });
    expect(steel.entry).toMatchObject({ supported: true, carried: false, test: 1 });
    expect(hose.entry).toMatchObject({ carried: true, supported: false, test: 0 });
    expect(hose.frame(dayAt - 0.1).fall).toBeGreaterThan(0.9);
    expect(hose.frame(hose.end)).toMatchObject({ water: 1, fall: 1, dry: 0 });
    expect(segment(hose.frame(dayAt + 1))).not.toBe(segment(steel.frame(dayAt + 1)));
    expect(cup.frame(4.45)).toMatchObject({ dry: 0, date: 2 });
    expect(cup.frame(5).dry).toBeGreaterThan(0);
    for (const id of ['plastic', 'fan'] as const) {
      const s = shoot(3, id);
      expect(s.frame(s.end)).toMatchObject({ water: 1, dry: 0, light: 1, bloom: 0, pale: 0 });
    }
  });
  it('gives the same rig different outcomes under the fan, flat and low water line', () => {
    expect(shoot(4, 'shallow', 'short', 'small').passed).toBe(true);
    expect(shoot(4, 'shallow', 'short', 'leaves').verdict).toBe('sail');
    expect(shoot(4, 'shallow', 'stem', 'small').verdict).toBe('toppled');
    expect(shoot(4, 'roots', 'stem', 'leaves').passed).toBe(true);
    const dark = shoot(5, 'shallow', 'short', 'small');
    expect(dark.entry).toMatchObject({ verdict: 'covered', fault: 'trunk', more: false, lit: false });
    expect(dark.frame(dark.end)).toMatchObject({ water: 1, dry: 0, pale: 1, bloom: 0 });
    expect(shoot(5, 'shallow', 'stem', 'small').verdict).toBe('toppled');
    expect(shoot(5, 'roots', 'stem', 'small').passed).toBe(true);
    expect(shoot(6, 'shallow', 'short').entry).toMatchObject({ held: true, absorbed: false, verdict: 'stranded' });
    expect(shoot(6, 'roots', 'short').passed).toBe(true);
    expect(shoot(6, 'shallow', 'steel').entry).toMatchObject({ more: true, fault: 'foot' });
  });
});
