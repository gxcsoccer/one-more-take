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
  type Level,
  type Part,
  type Verdict,
} from './model';

const levels: Level[] = [1, 2, 3, 4];
describe('storm double', () => {
  it('keeps the live actor and fixed sections out of the tray, with three guesses per job', () => {
    for (const level of levels) {
      const b = setup(level);
      expect(b.tray).toHaveLength(level === 4 ? 9 : 3);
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
    fit(b, 'steel', 'trunk');
    fit(b, 'leaves', 'crown');
    const record = take(b)!;
    expect(record.verdict).toBe('loose');
    expect(fit(b, 'roots')).toBe(false);
    expect(mounted(b, 'sponge')).toBe(true);
    fit(b, 'roots', 'foot');
    expect(mounted(b, 'sponge')).toBe(false);
    expect(take(b)!.verdict).toBe('blocked');
    expect(record.frame(52).entry.foot).toBe('sponge');
    expect(fit(b, 'steel', 'tray')).toBe(true);
    expect(take(b)).toBeUndefined();
    expect(b.fit).toEqual({ foot: 'roots', crown: 'leaves' });
    fit(b, 'stem', 'trunk');
    expect(take(b)!.passed).toBe(true);
    expect(b.tray).toEqual(tray);
  });
  it('has a single winning forecast of 27, with earlier failures taking priority', () => {
    const b = setup(4);
    const tally: Partial<Record<Verdict, number>> = {};
    for (const x of all.filter(k => parts[k] === 'foot'))
      for (const y of all.filter(k => parts[k] === 'trunk'))
        for (const z of all.filter(k => parts[k] === 'crown')) {
          b.fit = { foot: x, trunk: y, crown: z };
          const shot = take(b)!;
          const { entry, frame, end, verdict } = shot;
          tally[verdict] = 1 + (tally[verdict] ?? 0);
          expect(shot.passed).toBe(x === 'roots' && y === 'stem' && z === 'leaves');
          expect(frame(0).phase).toBe('wind');
          expect(frame(end + 100)).toEqual(frame(end));
          expect(frame(end).phase).toBe('result');
          expect(frame(end).water).toBe(x !== 'roots' ? 0 : y === 'steel' ? 0.33 : 1);
          expect(frame(end).food).toBe(Number(shot.passed));
          expect(frame(end).bloom).toBe(Number(shot.passed));
          expect(frame(end).dry).toBe(Number(entry.held && !entry.carried));
          if (entry.madeFood) expect(frame(foodAt).food).toBe(0);
          if (x === 'sponge') expect(frame(end).lift).toBe(1);
          expect(frame(end / 2)).toEqual(take(b)!.frame(end / 2));
        }
    expect(tally).toEqual({ loose: 9, sealed: 9, blocked: 3, floppy: 3, covered: 1, shiny: 1, bloom: 1 });
  });
  it('shows both half truths and keeps shade separate from lack of water', () => {
    const one = (n: Level, id: Part) => {
      const b = setup(n);
      fit(b, id, parts[id]);
      return take(b)!;
    };
    const cup = one(1, 'cup'),
      steel = one(2, 'steel'),
      hose = one(2, 'hose');
    expect(cup.entry.held).toBe(true);
    expect(cup.entry.absorbed).toBe(false);
    expect(steel.entry.supported).toBe(true);
    expect(steel.entry.carried).toBe(false);
    expect(hose.entry.carried).toBe(true);
    expect(hose.frame(hose.end)).toMatchObject({ water: 1, fall: 1, dry: 0 });
    expect(segment(hose.frame(dayAt + 1))).not.toBe(segment(steel.frame(dayAt + 1)));
    for (const id of ['shade', 'fan'] as const) {
      const s = one(3, id);
      expect(s.frame(s.end)).toMatchObject({ water: 1, dry: 0, light: 1, bloom: 0 });
      expect(s.entry.lit).toBe(id !== 'shade');
    }
  });
});
