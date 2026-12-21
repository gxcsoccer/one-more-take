import { describe, expect, it } from 'vitest';
import { canClap, choose, expose, keep, retake, snap } from './evidence';
import { book, checkpointOf, exact, fresh, guided, type Save } from './progress';
import { fittings, looks, materials, straight } from './rules';

const shape = { outlineXY: [[-1.189, -.47], [0, .422], [1.189, -.47]], depthCm: .064 };
function dress(s: Save) {
  for (const fit of fittings) {
    s.rig[fit.move] = fit.goal;
    s.rig.turn = straight(fit);
    s.moved = true;
    s.clock = 4;
    expect(snap(shape, s).hit).toBe(true);
    expect(checkpointOf(structuredClone(s))).toEqual(s);
  }
}

describe('the costume notebook', () => {
  it('keeps the missed bow, the retake and independent lamp and screen measurements', () => {
    const s = fresh(101);
    s.clock = 1.6;
    s.moved = true;
    s.rig.trolley = fittings[0].goal;
    const missed = snap(shape, s);
    expect(missed).toMatchObject({ reason: 'pose', bend: 1, step: 1, hit: false });
    expect(checkpointOf(structuredClone(s))).toEqual(s);
    retake(s);
    expect(s.rig.trolley).toBe(fittings[0].goal);
    expect(s.clock).toBe(0);
    dress(s);
    const [bow, retry, bull, lamp, screen] = book.forRun(s.run).map(e => e.data!);
    expect(bow.width).toBe(retry.width);
    expect(retry).toMatchObject({ attempt: 2, reason: '', hit: true });
    expect(bull.angle).toBe(Math.PI);
    expect(lamp).toMatchObject({ part: 'lamp', toScreen: lamp.fromScreen });
    expect(screen).toMatchObject({ part: 'screen', toProp: screen.fromLamp });
    expect(lamp.toProp).toBeLessThan(+lamp.fromLamp);
    expect(screen.toScreen).toBeGreaterThan(+screen.fromScreen);
    for (const data of [lamp, screen]) expect(data.width).toBeGreaterThan(+data.was);
  });

  it('preserves the blank slots, order and locked shutter across reloads, then assists after two misses', () => {
    const s = fresh(102);
    dress(s);
    for (const attempt of [1, 2]) {
      const last = s.wanted;
      expect(guided(s)).toBe(false);
      for (let i = 0; i < 3; i++) {
        expect(canClap(s)).toBe(false);
        expect(s.picks[i]).toBeNull();
        choose(s, 'card');
        expect(checkpointOf(structuredClone(s))).toEqual(s);
      }
      expect(canClap(s)).toBe(true);
      expect(exact(s)).toBe(false);
      expose(s);
      choose(s, 'clear');
      expose(s);
      expect(s.picks).toEqual(['card', 'card', 'card']);
      expect(s.stats.shots).toBe(attempt);
      expect(checkpointOf(structuredClone(s))).toEqual(s);
      expect(guided(s)).toBe(false);
      retake(s);
      expect(s.wanted).not.toEqual(last);
      expect(new Set([...last, ...s.wanted]).size).toBe(3);
      expect(s.stats.done).toBe(4);
    }
    expect(guided(s)).toBe(true);
    for (let i = 0; i < 3; i++) choose(s, 'clear');
    expect(canClap(s)).toBe(false);
    s.wanted.forEach((goal, i) => {
      s.slot = i;
      choose(s, materials[looks.indexOf(goal)]);
    });
    expect(canClap(s)).toBe(true);
    expose(s);
    expect(checkpointOf(s)).toBe(s);
    keep(s);
    expect(s.stats).toMatchObject({ done: 5, first: 0, shots: 3 });
    expect(checkpointOf(s)).toBe(s);
    const rows = book.forRun(s.run).filter(e => e.shot === 'wardrobe-mask');
    expect(rows).toHaveLength(9);
    expect(rows.slice(-3).every(e => e.data?.assisted && e.data.correct)).toBe(true);
  });

  it('keeps a perfect first roll locked until the pictures have been compared', () => {
    const s = fresh(103);
    dress(s);
    for (const goal of s.wanted) choose(s, materials[looks.indexOf(goal)]);
    expose(s);
    expect(s.stats).toMatchObject({ first: 1, done: 4, shots: 1 });
    retake(s);
    expect(checkpointOf(s)?.exposed).toBe(true);
    keep(s);
    expect(checkpointOf(s)?.stats.done).toBe(5);
  });

  it('rejects damaged checkpoints including moved locked pieces and impossible evidence', () => {
    for (const corrupt of [
      { rig: { ...fresh(1).rig, screen: .1 } }, { rig: { ...fresh(1).rig, turn: 1.6 } },
      { wanted: ['dim', 'dim', 'dim'] }, { wanted: ['bright', 'hidden', 'lit'] }, { wanted: null },
      { picks: [null, null, false] }, { slot: 3 }, { clock: Infinity }, { elapsed: -1 }, { miss: true },
      { exposed: true }, { moved: 1 }, { run: -1 }, { stats: { ...fresh(1).stats, done: 5 } },
    ]) expect(checkpointOf({ ...fresh(1), ...corrupt })).toBeNull();
    const s = fresh(104);
    dress(s);
    s.stats.shots = 3;
    expect(checkpointOf(s)).toBeNull();
  });
});
