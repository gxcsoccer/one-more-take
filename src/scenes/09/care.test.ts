import { describe, it, expect } from 'vitest';
import {
  aim,
  bowAt,
  choices,
  days,
  dayLength,
  gustAt,
  noTools,
  observe,
  planDays,
  ready,
  tools,
  verdictAt,
  type Aim,
} from './care';

function film(...plans: Aim[]) {
  const c = planDays();
  for (const day of days) {
    c.day = day;
    noTools(c);
    for (const k of tools) {
      const placement = plans[day - 1]?.[k];
      if (placement) aim(c, k, placement);
    }
  }
  return observe(c)!;
}
const soil: Aim = { can: 'soil' },
  green: Aim = { lamp: 'leaf' },
  shield: Aim = { screen: 'left' };
describe('the living star', () => {
  it('requires a decision for each day and keeps untouched days when a prop moves', () => {
    const c = planDays();
    expect(ready(c)).toBe(false);
    expect(aim(c, 'can', 'face')).toBe(false);
    expect(aim(c, 'lamp', 'floor')).toBe(false);
    expect(aim(c, 'screen', 'soil')).toBe(false);
    noTools(c);
    c.day = 2;
    aim(c, 'can', 'soil');
    aim(c, 'lamp', 'leaf');
    expect(observe(c)).toBeUndefined();
    c.day = 3;
    aim(c, 'screen', 'left');
    const movie = observe(c)!;
    expect(movie.passed).toBe(true);
    expect(c.fit).toEqual(shield);
    c.day = 2;
    aim(c, 'lamp', 'off');
    aim(c, 'can', 'tray');
    expect(c.fit).toEqual({});
    expect(movie.entry.notes[1]).toMatchObject({ water: 'soil', light: 'leaf' });
    expect(movie.frame(dayLength + 1).aim).toEqual({ ...green, ...soil });
    expect(observe(c)?.passed).toBe(false);
  });
  it('keeps a sunny window, retained moisture and one dim day out of the failure count', () => {
    const take = film(soil, {}, { ...shield, ...green });
    expect(take.passed).toBe(true);
    expect(take.entry.notes.map(n => n.light)).toEqual(['window', 'off', 'leaf']);
    expect(take.entry.notes.map(n => n.wet)).toEqual([true, true, false]);
    expect(take.frame(dayLength * 2 - 0.11).pale).toBeCloseTo(0.5);
    expect(take.frame(take.end).pale).toBe(0);
    expect(film(soil, green, shield).passed).toBe(true);
    expect(film(soil, green, { ...shield, lamp: 'face' }).entry.notes.map(n => n.light)).toEqual(['window', 'off', 'face']);
    expect(film(soil, { lamp: 'face' }, { ...shield, lamp: 'soil' }).verdict).toBe('dark');
  });
  it('distinguishes runoff, a spill on the floor, late recovery and a timely soak', () => {
    const late = film({}, green, { ...soil, ...shield });
    expect(late.verdict).toBe('parched');
    expect(late.entry.notes[2].recovering).toBe(true);
    expect(late.frame(dayLength * 2).dry).toBeGreaterThan(0.8);
    expect(late.frame(verdictAt).dry).toBeCloseTo(0.46);
    expect(late.frame(late.end).dry).toBeGreaterThan(0);
    const early = film({}, soil, { ...green, ...shield });
    expect(early.passed).toBe(true);
    expect(early.frame(dayLength).dry).toBeGreaterThan(0.24);
    expect(early.frame(dayLength * 2).dry).toBe(0);
    for (const can of ['leaf', 'floor'] as const) {
      const oops = film({ can }, green, shield);
      expect(oops.entry.spill).toBe(1);
      expect(oops.frame(2.34).slip).toBeGreaterThan(0.8);
      expect(oops.frame(dayLength).slip).toBe(0);
    }
  });
  it('moves each tool once, preserves other tools that share the day and rejects cloned equipment', () => {
    const c = planDays();
    aim(c, 'can', 'soil');
    aim(c, 'lamp', 'leaf');
    c.day = 2;
    expect(aim(c, 'can', 'face')).toBe(false);
    expect(c.plan[0].can).toBe('soil');
    aim(c, 'can', 'floor');
    expect(c.plan).toEqual([{ lamp: 'leaf' }, { can: 'floor' }, {}]);
    c.day = 3;
    noTools(c);
    expect(ready(c)).toBe(true);
    c.fit.can = 'soil';
    expect(observe(c)).toBeUndefined();
  });
  it('reveals the wind verdict after the gust and leaves a close-up and bow for a win', () => {
    const fail = film(soil, green, { screen: 'right' });
    expect(fail.verdict).toBe('gust');
    expect(fail.frame(gustAt - 0.12)).toMatchObject({ wind: 0, reaction: 0, recorded: 2 });
    expect(fail.frame(gustAt + 0.91)).toMatchObject({ wind: 1, reaction: 0, recorded: 2 });
    expect(fail.frame(verdictAt + 0.74).recorded).toBe(3);
    expect(fail.frame(verdictAt + 1.37).close).toBeGreaterThan(0);
    expect(fail.frame(fail.end)).toMatchObject({ close: 0, bow: 0, parade: 0 });
    const win = film(soil, green, shield);
    expect(win.frame(verdictAt + 1.01).close).toBe(1);
    expect(win.frame(bowAt + 1.41).bow).toBe(1);
    expect(win.frame(win.end)).toMatchObject({ phase: 'result', parade: 1, curtain: 1 });
    expect(win.frame(win.end + 4)).toEqual(win.frame(win.end));
  });
  it('checks all 700 one-use plans, including unused tools and a three-tool day', () => {
    const options = (k: (typeof tools)[number]) => [
      undefined,
      ...days.flatMap(day =>
        choices(k)
          .filter(p => p !== 'off')
          .map(site => ({ day, site }))
      ),
    ];
    let total = 0,
      hits = 0;
    for (const can of options('can'))
      for (const lamp of options('lamp'))
        for (const screen of options('screen')) {
          const c = planDays();
          c.scheduled.fill(true);
          for (const k of tools) {
            const next = { can, lamp, screen }[k];
            if (next) {
              c.day = next.day;
              aim(c, k, next.site);
            }
          }
          const shot = observe(c)!;
          const drink = can?.site === 'soil' && can.day < 3;
          const light = lamp?.site === 'leaf' && lamp.day > 1;
          const sheltered = screen?.site === 'left' && screen.day === 3;
          expect(shot.passed).toBe(!!(drink && light && sheltered));
          if (shot.passed) hits++;
          expect(shot.end).toBeLessThanOrEqual(15);
          expect(shot.end).toBeGreaterThanOrEqual(12);
          total++;
        }
    expect([total, hits]).toEqual([700, 4]);
    for (const d of days) {
      const c = planDays();
      c.scheduled.fill(true);
      c.day = d;
      aim(c, 'can', 'soil');
      aim(c, 'lamp', 'leaf');
      aim(c, 'screen', 'left');
      expect(observe(c)?.passed).toBe(false);
    }
  });
});
