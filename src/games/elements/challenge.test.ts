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
          expect(q.nudge?.[l].length).toBeGreaterThan(0);
          expect(q.nudge?.[l]).not.toBe(q.why[l]);
          for (const a of [q.ask, q.caption, q.why, ...q.options]) expect(a[l].trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
  it('specifies the jar and leaves room for exceptions to expansion in both languages', () => {
    const q = questions.heat[4];
    expect(q.ask.en).toContain('glass jar');
    expect(q.ask.zh).toContain('玻璃罐');
    expect(q.why.en).toMatch(/^Most things/);
    expect(q.why.zh).toMatch(/^大多数/);
    const glass = questions.matter[0];
    expect(glass.options[2].en).not.toContain('pass through glass');
    expect(glass.options[2].zh).not.toContain('进入玻璃');
  });
  it('matches the quantities, apparatus and observations available during play', () => {
    expect(questions.heat[1].ask.en).toMatch(/small cup.*large pail/);
    const m = questions.matter;
    expect(m[0].ask.en).toContain('paper boat');
    expect(m[0].nudge?.en).not.toContain('tipped');
    expect(m[2].options[0].zh).toContain('房间');
    expect(m[3].options[0].en).not.toContain('a little');
  });
  it('draws an increasing temperature either side of the physical melting plateau', () => {
    const samples = curve();
    expect(samples[0]).toBe(-10);
    expect(samples.slice(10, 38)).toEqual(Array(28).fill(0));
    expect(samples.at(-1)).toBe(13);
  });
});
