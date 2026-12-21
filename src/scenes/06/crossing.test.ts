import { describe, it, expect } from 'vitest';
import { Crossing, firstHold } from './crossing';
import { action } from './walk';
import { decode, fresh, type FirstSave } from './progress';

function play(saved?: FirstSave) {
  const clock = { time: 0 };
  const sounds: string[] = [];
  const g = new Crossing(clock, (event) => sounds.push(event), saved);
  const advance = (seconds: number, fps = 60) => {
    const n = Math.ceil(seconds * fps);
    for (let i = 0; i < n; i++) {
      clock.time += seconds / n;
      g.step(Math.min(0.075, seconds / n));
    }
  };
  return { g, clock, sounds, advance };
}
const saved = (step: FirstSave['step'], filming = false) => ({ step, filming, elapsed: 0, misses: 0 });

describe('The first two pictures', () => {
  it('dips a foot, recoils and looks out before the real-time hand reaches the water, even at six fps', () => {
    const { g, sounds, advance, clock } = play();
    advance(1.23, 6);
    expect(action(g).dip).toBeGreaterThan(0.9);
    expect(sounds).toEqual(['splash']);
    advance(1.19, 6);
    expect(action(g).p.look).toBeGreaterThan(0.4);
    expect(g.cue).toBe(-1);
    advance(3.54, 6);
    expect(g.cue).toBeGreaterThan(1.15);
    expect(g.s.ice).toBe(0);
    expect(g.showReading).toBe(false);
    const before = g.cue;
    g.step(0.05);
    expect(g.cue).toBe(before);
    clock.time += 2.1;
    g.step(0.04);
    expect(g.cue).toBeGreaterThan(3);
  });
  it.each([0.02, 0.38, 0.92])(
    'grows ice out from %s, keeps the wet patch and cannot round a partial sheet to solid',
    (pos) => {
      const { g, advance, clock } = play();
      g.hold(-1, pos);
      expect(g.showReading).toBe(true);
      advance(2.36);
      expect(g.s.water).toBe(0);
      expect(g.left).toBeLessThan(pos);
      expect(g.right).toBeGreaterThan(pos);
      expect(g.s.ice).toBeGreaterThan(0);
      g.release();
      const left = g.left,
        right = g.right,
        liquid = g.liquid;
      expect(g.fault).toBe('wet');
      expect(g.wetAt < left || g.wetAt > right).toBe(true);
      advance(1.28, 6);
      expect(action(g).show).toBe(1);
      g.hold(1);
      expect(g.holding).toBeUndefined();
      advance(3.03, 6);
      expect(action(g).show).toBe(1);
      expect(g.liquid).toEqual(liquid);
      expect(g.left).toBe(left);
      expect(g.right).toBe(right);
      expect(g.available).toBe(false);
      advance(0.99, 6);
      expect(g.cue).toBeGreaterThanOrEqual(0);
      g.hold(-1, g.wetAt);
      while (g.phase === 'pool' && clock.time < 14) {
        expect(g.liquid).toBeGreaterThan(0);
        advance(1 / 60);
      }
      expect(g.phase).toBe('walk');
      expect(g.liquid).toBe(0);
      expect(g.s.ice).toBe(1);
      expect(g.snapshot().step).toBe('piston');
      g.release();
      expect(g.fault).toBeUndefined();
      expect(g.misses).toBe(1);
    }
  );
  it('stops on a cancelled drag, keeps the ice, accepts another touch and never unlocks a covered part', () => {
    const { g, advance } = play();
    g.hold(-1);
    advance(3.5);
    g.release(true);
    const ice = g.s.ice;
    advance(6);
    expect(ice).toBeGreaterThan(0.5);
    expect(g.s.ice).toBe(ice);
    expect(g.misses).toBe(0);
    expect(g.fault).toBeUndefined();
    g.hold(-1);
    advance(2);
    g.hold(1);
    expect(g.holding).toBeUndefined();
    advance(1.12);
    expect(g.phase).toBe('walk');
    expect(g.s.ball).toBe(20);
    advance(1.53);
    expect(g.phase).toBe('piston');
    expect(g.available).toBe(false);
    g.hold(1);
    expect(g.holding).toBeUndefined();
  });
  it('answers even a flick with warmth, cannot empty the pool and lets the same player freeze it', () => {
    const { g, advance } = play();
    for (let i = 0; i < 8; i++) {
      g.hold(1);
      g.release();
      expect(g.s.water).toBeGreaterThan(30);
      expect(g.s.steam).toBe(0);
      expect(g.fault).toBe('warm');
      advance(1.5);
      expect(action(g).fan).toBeGreaterThan(0);
      advance(firstHold);
      expect(g.fault).toBe('warm');
      advance(0.4);
    }
    g.hold(-1);
    advance(8);
    expect(g.s.ice).toBe(1);
    expect(g.liquid).toBe(0);
  });
  it('expands a heated pin, holds the jam, then lets it fall as soon as the collar clears', () => {
    const { g, advance } = play(saved('piston'));
    advance(1.4);
    g.hold(1);
    advance(0.91);
    expect(g.s.ball).toBeGreaterThan(40);
    expect(g.fault).toBe('jam');
    expect(g.s.fits).toBe(false);
    advance(3.7);
    expect(g.fault).toBe('jam');
    expect(g.s.ice).toBe(1);
    advance(0.7);
    g.hold(-1);
    advance(0.15);
    g.release();
    expect(g.fault).toBe('jam');
    advance(5.3);
    g.hold(-1);
    advance(2.57);
    expect(g.phase).toBe('unlock');
    expect(g.s.fits).toBe(true);
    expect(g.snapshot().step).toBe('air');
    expect(g.s.gas).toBe(20);
    const fresh = play(saved('piston'));
    fresh.advance(1.44);
    fresh.g.hold(-1);
    fresh.advance(0.55);
    expect(fresh.g.progress).toBeGreaterThan(0);
    expect(fresh.g.progress).toBeLessThan(1);
    expect(fresh.g.s.fits).toBe(false);
    fresh.advance(0.69);
    fresh.g.release();
    expect(fresh.g.phase).toBe('unlock');
    expect(fresh.g.fault).toBeUndefined();
  });
  it('shows a short bellows, earns the second shot, then the clapper resets the apparatus in view', () => {
    const { g, advance, sounds } = play(saved('air'));
    advance(1.5);
    g.hold(-1);
    advance(0.9);
    expect(action(g).rise).toBeLessThan(0);
    expect(g.fault).toBe('low');
    advance(3.55);
    expect(g.fault).toBe('low');
    advance(1);
    g.hold(1);
    advance(0.12);
    g.release();
    expect(g.fault).toBe('low');
    advance(5.4);
    g.hold(1);
    advance(0.92);
    expect(g.phase).toBe('leap');
    expect(g.snapshot().step).toBe('bow');
    expect(g.s.fits).toBe(true);
    expect(g.s.gas).toBe(50);
    expect(g.arrow).toBe(false);
    advance(4.5);
    expect(g.arrow).toBe(true);
    expect(action(g).crown).toBe(1);
    expect(sounds.filter((s) => s === 'applause')).toHaveLength(1);
    expect(g.clap()).toBe(false);
    expect(g.phase).toBe('reset');
    expect(g.snapshot()).toEqual(saved('pool', true));
    advance(1.53);
    expect(action(g).retreat).toBeGreaterThan(0.3);
    advance(2);
    expect(g.available).toBe(true);
    expect(g.s.ice).toBe(0);
    expect(g.s.ball).toBe(20);
    expect(g.s.gas).toBe(20);
  });
  it.each([6, 30, 60])('has no take timeout at %i fps, and retries only the missed step', (fps) => {
    const { g, advance } = play(saved('pool', true));
    advance(75, fps);
    expect(g.lamps).toBe(0);
    expect(g.available).toBe(true);
    g.hold(-1);
    advance(11, fps);
    g.release();
    advance(13, fps);
    expect(g.phase).toBe('piston');
    g.hold(1);
    advance(2, fps);
    g.release();
    expect(g.fault).toBe('jam');
    advance(6, fps);
    g.hold(-1);
    advance(11, fps);
    g.release();
    advance(9, fps);
    expect(g.phase).toBe('air');
    expect(g.s.ice).toBe(1);
    g.hold(1);
    advance(11, fps);
    expect(g.misses).toBe(1);
    expect(g.lamps).toBe(0);
    expect(g.clap()).toBe(true);
  });
  it.each([6, 15, 30, 60, 120])(
    'restores the bow after a continuous lift at %i fps without an extra heating pulse',
    (rate) => {
      const live = play(saved('air', true));
      live.advance(1.3);
      live.g.hold(1);
      live.advance(8, rate);
      expect(live.g.phase).toBe('bow');
      const again = play(live.g.snapshot());
      expect(again.g.s).toEqual(live.g.s);
      expect(again.g.s.gas).toBe(50);
      expect(again.g.s.fits).toBe(true);
      expect(again.g.elapsed).toBe(live.g.elapsed);
    }
  );
  it('resumes a completed step, rejects impossible checkpoints, accepts previous saves', () => {
    const s = fresh(2);
    expect(decode(s)).toEqual(s);
    s.reel = 'take';
    const opening = { ...saved('air', true), elapsed: 23, misses: 1 };
    s.opening = opening;
    const { g } = play(decode(s)!.opening);
    expect(g.phase).toBe('air');
    expect(g.s.ice).toBe(1);
    expect(g.s.fits).toBe(true);
    expect(g.lamps).toBe(7);
    expect(g.snapshot()).toEqual(opening);
    for (const change of [{ step: 'bad' }, { filming: false }, { elapsed: Infinity }, { misses: -1 }]) {
      expect(decode({ ...s, opening: { ...opening, ...change } })).toBeNull();
    }
    expect(decode({ ...s, reel: 'return' })).toBeNull();
  });
});
