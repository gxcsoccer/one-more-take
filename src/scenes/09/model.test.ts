import { describe, it, expect } from 'vitest';
import {
  all,
  complete,
  dayAt,
  fit,
  foodAt,
  mounted,
  open,
  parts,
  playbackRate,
  segment,
  setup,
  slots,
  smallRig,
  splitAt,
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
describe('the double', () => {
  it('accepts only the parts in the current tray at their own site', () => {
    for (const level of levels) {
      const b = setup(level);
      expect(b.tray).toHaveLength(level <= 3 ? 3 : level === 4 ? 4 : 6);
      expect(new Set(b.tray).size).toBe(b.tray.length);
      expect(complete(b)).toBe(level >= 5);
      for (const id of all) {
        const site = parts[id];
        for (const s of slots) if (s !== site) expect(fit(b, id, s)).toBe(false);
        expect(fit(b, id, site)).toBe(b.tray.includes(id));
      }
      expect(complete(b)).toBe(true);
    }
  });
  it('groups the late trays by job without dealing a solution in first position', () => {
    for (const level of [4, 5, 6] as const)
      for (let i = 0; i < 64; i++) {
        let j = i;
        const b = setup(level, () => ((j++ * 23) % 64) / 64);
        const order = b.tray.map(k => slots.indexOf(parts[k]));
        expect(order).toEqual([...order].sort());
        for (const s of slots) {
          const key = b.tray.find(id => parts[id] === s);
          if (key) fit(b, key, s);
        }
        expect(take(b)?.passed).toBe(false);
      }
  });
  it('replays an immutable build, supports a swap and a real return', () => {
    const b = setup(4),
      tray = [...b.tray];
    expect(fit(b, 'roots', 'foot')).toBe(false);
    fit(b, 'stem', 'trunk');
    fit(b, 'leaves', 'crown');
    const before = take(b)!;
    expect(before.entry).toMatchObject({ verdict: 'toppled', more: true });
    expect(fit(b, 'short')).toBe(false);
    expect(mounted(b, 'stem')).toBe(true);
    fit(b, 'short', 'trunk');
    expect(mounted(b, 'stem')).toBe(false);
    expect(take(b)?.entry).toMatchObject({ verdict: 'sail', more: false });
    expect(before.frame(30).entry.trunk).toBe('stem');
    fit(b, 'leaves', 'tray');
    expect(take(b)).toBeUndefined();
    fit(b, 'small', 'crown');
    expect(take(b)?.passed).toBe(true);
    expect(b.tray).toEqual(tray);
  });
  it('checks every legal combination in all six takes including multi-fault retakes', () => {
    const counts: Partial<Record<Verdict, number>>[] = [];
    for (const level of levels) {
      const b = setup(level),
        tally: Partial<Record<Verdict, number>> = {};
      const [feet, stems, leaves] = slots.map(s => (open(level, s) ? b.tray.filter(k => parts[k] === s) : [b.fit[s]!]));
      for (const foot of feet)
        for (const trunk of stems)
          for (const crown of leaves) {
            b.fit = { foot, trunk, crown };
            const { entry, frame, end, verdict, passed } = take(b)!;
            tally[verdict] = (tally[verdict] ?? 0) + 1;
            expect(frame(0).phase).toBe(level === 6 ? 'day' : 'wind');
            expect(frame(end + 100)).toEqual(frame(end));
            expect(frame(end).phase).toBe('result');
            expect(frame(end).water).toBe(!entry.absorbed ? 0 : trunk === 'steel' ? 0.33 : 1);
            expect(frame(end).food).toBe(Number(passed));
            expect(frame(end).bloom).toBe(Number(passed));
            expect(frame(end).dry).toBe(Number(entry.held && !entry.carried));
            if (passed) {
              expect(frame(foodAt).food).toBe(0);
              expect(frame(splitAt + 1.1).food).toBeGreaterThan(0.2);
              expect(frame(end).date).toBe(4);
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
      { toppled: 2, sail: 1, bloom: 1 },
      { toppled: 2, covered: 4, bloom: 2 },
      { stranded: 4, buckled: 2, sail: 1, bloom: 1 },
    ]);
  });
  it('keeps the half-truths and lets water go round the sagging hose', () => {
    const cup = shoot(1, 'cup'),
      pole = shoot(2, 'steel'),
      hose = shoot(2, 'hose');
    expect(cup.entry).toMatchObject({ held: true, absorbed: false, test: 1 });
    expect(pole.entry).toMatchObject({ supported: true, carried: false, test: 1 });
    expect(hose.entry).toMatchObject({ carried: true, supported: false, test: 0 });
    expect(hose.frame(dayAt - 0.23).fall).toBe(1);
    expect(hose.frame(hose.end)).toMatchObject({ water: 1, fall: 1, dry: 0 });
    expect(segment(hose.frame(dayAt + 1))).not.toBe(segment(pole.frame(dayAt + 1)));
    expect(cup.frame(5.17)).toMatchObject({ dry: 0, date: 2 });
    expect(cup.frame(6).dry).toBeGreaterThan(0);
  });
  it('shows three arrivals at each leaf surface and only feeds the real one', () => {
    for (const x of ['leaves', 'plastic', 'fan'] as const) {
      const shot = shoot(3, x),
        real = x === 'leaves';
      expect(shot.frame(splitAt)).toMatchObject({ water: 1, light: 1, arrive: 1, food: 0 });
      expect(shot.frame(splitAt + 1.5)).toMatchObject({ lens: 1, absorb: +real, bounce: +!real });
      const section = segment(shot.frame(foodAt + 0.61));
      expect(playbackRate(section, new Set(), false)).toBe(1);
      expect(playbackRate(section, new Set([section]), true)).toBe(1);
      expect(playbackRate(section, new Set([section]), false)).toBeGreaterThan(1);
    }
  });
  it('rolls the actual storm winner under the awning and rewards both orders of repair', () => {
    const winning = shoot(4, 'short', 'small');
    expect(winning.passed).toBe(true);
    const next = setup(5);
    expect(next.fit).toEqual(smallRig);
    expect(winning.entry).toMatchObject(next.fit);
    const shadow = take(next)!;
    expect(shadow.frame(shadow.end)).toMatchObject({ water: 1, dry: 0, pale: 1, food: 0 });
    expect(shoot(5, 'stem').verdict).toBe('toppled');
    expect(shoot(5, 'roots').verdict).toBe('covered');
    expect(shoot(5, 'roots', 'stem').passed).toBe(true);
    expect(shoot(5, 'stem', 'roots', 'leaves').passed).toBe(true);
  });
  it('moves the exact shed winner to the roof and keeps the root job visible', () => {
    for (const crown of ['leaves', 'small'] as const) {
      const b = setup(5);
      for (const id of ['roots', 'stem', crown] as const) fit(b, id, parts[id]);
      const roof = setup(6, () => 0.3, b.fit);
      expect(roof.fit).toEqual(b.fit);
      const shot = take(roof)!;
      expect(shot.verdict).toBe('buckled');
      expect(shot.frame(shot.windAt - 0.2)).toMatchObject({ wind: 0, sunshine: 1, water: 1, fall: 0 });
      expect(shot.frame(shot.end)).toMatchObject({ lift: 0, fall: 1, water: 1 });
      fit(roof, 'short', 'trunk');
      expect(take(roof)?.verdict).toBe(crown === 'small' ? 'bloom' : 'sail');
    }
    expect(shoot(6, 'shallow', 'short', 'small').entry).toMatchObject({ verdict: 'stranded', more: false });
    expect(shoot(6, 'roots', 'short', 'small').passed).toBe(true);
  });
});
