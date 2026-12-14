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
  type Target,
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
    expect(film(soil, green, { ...shield, lamp: 'face' }).passed).toBe(true);
    expect(film(soil, { lamp: 'face' }, { ...shield, lamp: 'soil' }).verdict).toBe('dark');
  });
  it('distinguishes runoff, a spill on the floor, late recovery and a timely soak', () => {
    const shot = film({ can: 'leaf' }, { can: 'floor', ...green }, { ...shield, ...soil });
    expect(shot.verdict).toBe('parched');
    expect(shot.entry.notes.map(n => n.water)).toEqual(['runoff', 'floor', 'soil']);
    expect(shot.entry.notes[2].recovering).toBe(true);
    expect(shot.frame(dayLength).dry).toBeLessThan(0.25);
    expect(shot.frame(dayLength * 2).dry).toBeGreaterThan(0.7);
    expect(shot.frame(shot.end).dry).toBeCloseTo(0.52);
    expect(film({}, soil, { ...shield, ...green }).passed).toBe(true);
    expect(film(soil, soil, { ...shield, ...green }).frame(dayLength + 1.99).drain).toBe(1);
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
    expect(win.frame(verdictAt + 1.52).close).toBe(1);
    expect(win.frame(bowAt + 1.68).bow).toBe(1);
    expect(win.frame(win.end)).toMatchObject({ phase: 'result', parade: 1, curtain: 1 });
    expect(win.frame(win.end + 4)).toEqual(win.frame(win.end));
  });
  it('admits several real plans and rejects repeated spills and portrait lighting alone', () => {
    const plans: Aim[] = [];
    for (const can of [undefined, ...choices('can')])
      for (const lamp of choices('lamp'))
        for (const screen of [undefined, ...choices('screen')]) plans.push({ can, lamp, screen });
    let passes = 0,
      contradictions = 0;
    const c = planDays();
    c.scheduled.fill(true);
    const watered = (d: Aim) => d.can === 'soil',
      lit = (d: Aim) => d.lamp === 'leaf';
    for (const a of plans)
      for (const b of plans)
        for (const d of plans) {
          c.plan = [a, b, d];
          const take = observe(c)!;
          if (take.passed) passes++;
          const enough = (watered(a) || watered(b)) && (lit(b) || lit(d)) && d.screen === 'left';
          if (take.passed !== enough) contradictions++;
        }
    expect(plans.length ** 3).toBe(110592);
    expect(contradictions).toBe(0);
    expect(passes).toBe(7056);
    const tempt: Target = 'face';
    expect(film({ can: 'leaf' }, { can: 'leaf', lamp: tempt }, { can: 'leaf', lamp: tempt }).entry).toMatchObject({
      more: true,
      passed: false,
    });
  });
});
