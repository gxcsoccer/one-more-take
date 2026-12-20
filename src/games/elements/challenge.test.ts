import { describe, expect, it } from 'vitest';
import { curve, questions } from './challenge';
describe('Element questions', () => {
  it('has a complete bilingual bank independent of display order', () => {
    for (const [world, bank] of Object.entries(questions)) {
      expect(bank).toHaveLength(6);
      expect(new Set(bank.map((q) => q.id)).size).toBe(6);
      for (const q of bank) {
        expect(q.round).toBe(world);
        expect(q.options).toHaveLength(4);
        for (const l of ['en', 'zh'] as const) {
          expect(new Set(q.options.map((o) => o[l])).size).toBe(4);
          for (const a of [q.ask, q.caption, q.why, ...q.options]) expect(a[l].trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
  it('draws an increasing temperature either side of the physical melting plateau', () => {
    const samples = curve();
    expect(samples[0]).toBe(-10);
    expect(samples.slice(10, 38)).toEqual(Array(28).fill(0));
    expect(samples.at(-1)).toBe(13);
  });
});
