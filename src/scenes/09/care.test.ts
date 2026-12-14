import { describe, expect, it } from 'vitest';
import { aim, morning, observe, type Care, type Target } from './care';

function day(c: Care, water: Target, light?: Target, panel?: Target) {
  if (c.tray.includes('can')) aim(c, 'can', water);
  if (light) aim(c, 'lamp', light);
  if (panel) aim(c, 'screen', panel);
  return observe(c)!;
}
describe('the living star', () => {
  it('has no removable plant parts and will not take a screen for a lamp', () => {
    const c = morning();
    expect(c.tray).toEqual(['can']);
    expect(aim(c, 'screen', 'left')).toBe(false);
    expect(aim(c, 'can', 'left')).toBe(false);
    expect(observe(c)).toBeUndefined();
    expect(aim(c, 'can', 'soil')).toBe(true);
    expect(aim(c, 'can', 'tray')).toBe(true);
    expect(observe(c)).toBeUndefined();
  });
  it('retains the damp soil and the position of the studio light when the set changes', () => {
    const a = day(morning(), 'soil').entry.note;
    const second = morning([a]);
    expect(a).toMatchObject({ dry: 0, water: 'soil', light: 'window' });
    expect(second.tray).toEqual(['lamp']);
    const b = day(second, 'leaf', 'leaf').entry.note;
    expect(b).toMatchObject({ water: 'moist', dry: 0, light: 'leaf' });
    const third = morning([a, b]);
    expect(third.tray).toEqual(['can', 'lamp', 'screen']);
    expect(third.fit.lamp).toBe('leaf');
    const movie = day(third, 'soil', undefined, 'left');
    expect(movie.entry).toMatchObject({ passed: true, clean: true, verdict: 'star' });
    expect(movie.frame(movie.end).close).toBe(1);
    expect(movie.frame(movie.end + 1)).toEqual(movie.frame(movie.end));
    expect(movie.frame(3).wind).toBeGreaterThan(0.8);
  });
  it('allows recovery after runoff without rewriting earlier observations or awarding a first-take stamp', () => {
    const a = day(morning(), 'leaf');
    expect(a.entry.note).toMatchObject({ dry: 2, water: 'runoff', light: 'window' });
    expect(a.frame(1).dry).toBeLessThan(a.frame(a.end).dry);
    const b = day(morning([a.entry.note]), 'soil', 'soil');
    expect(b.entry.note).toMatchObject({ light: 'pot', dry: 0, dim: 1 });
    expect(b.frame(1).dry).toBeGreaterThan(b.frame(b.end).dry);
    const third = morning([a.entry.note, b.entry.note]);
    expect(third.tray).not.toContain('can');
    const blown = day(third, 'soil', 'leaf', 'right');
    expect(blown.entry).toMatchObject({ passed: false, verdict: 'gust' });
    const star = day(third, 'soil', undefined, 'left');
    expect(star.entry).toMatchObject({ passed: true, clean: false, verdict: 'star' });
    expect(blown.entry.note.wind).toBe('exposed');
    expect(third.notes[0].water).toBe('runoff');
  });
  it('shows the first of multiple misses on the last day and waits until the final take for the close-up', () => {
    const a = day(morning(), 'leaf').entry.note;
    const b = day(morning([a]), 'leaf', 'soil').entry.note;
    const c = day(morning([a, b]), 'leaf', 'soil', 'right');
    expect(c.entry).toMatchObject({ fault: 'can', more: true, passed: false });
    expect(c.frame(c.end)).toMatchObject({ close: 0, dry: 1, pale: 1 });
  });
});
