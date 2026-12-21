import { describe, it, expect } from 'vitest';
import { Crossing, closeUpEnd, firstHold, rescueTime, sites, unlock } from './crossing';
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
    expect(g.showReading).toBe(true);
    expect(g.s.water).toBe(20);
    const before = g.cue;
    g.step(0.05);
    expect(g.cue).toBe(before);
    clock.time += 2.1;
    g.step(0.04);
    expect(g.cue).toBeGreaterThan(3);
  });
  it.each([false, true])('shows the full room-temperature pool before any contact, take %s', (filming) => {
    const { g, advance } = play(saved('pool', filming));
    advance(3.6);
    expect(g.showReading).toBe(true);
    expect([g.s.water, g.liquid, g.frozenWater]).toEqual([20, 130, 0]);
    g.place(-1);
    advance(4.8);
    expect(g.s.water).toBe(0);
    expect(g.frozenWater).toBeGreaterThan(0);
    expect(g.frozenWater + g.liquid).toBe(130);
    advance(3);
    expect([g.liquid, g.frozenWater]).toEqual([0, 130]);
  });
  it('keeps the untouched pool in shot before the stagehand lifts the duck back out', () => {
    const { g, advance, sounds } = play();
    g.send();
    g.send();
    expect(g.fault).toBe('wet');
    expect(g.misses).toBe(1);
    expect(g.showReading).toBe(true);
    advance(1.29);
    const wet = action(g);
    expect(wet.show).toBe(1);
    expect([g.s.water, g.liquid]).toEqual([20, 130]);
    advance(3.18);
    expect(action(g).show).toBe(1);
    expect(action(g).dip).toBe(1);
    expect(g.available).toBe(false);
    advance(closeUpEnd + rescueTime / 2 - 4.47);
    expect(action(g).y).toBeGreaterThan(wet.y + 3);
    expect(g.pack).toBeUndefined();
    advance(rescueTime / 2 + 0.12);
    expect(g.available).toBe(true);
    expect(g.misses).toBe(1);
    expect(sounds.filter((s) => s === 'splash')).toHaveLength(1);
  });
  it('waits for a flying pack to land, then keeps working after the finger has gone', () => {
    const { g, advance } = play();
    g.place(-1, 0.8, true);
    advance(0.3);
    expect(g.flight).toBeLessThan(1);
    expect(g.s.water).toBe(20);
    advance(1);
    expect(g.s.water).toBeLessThan(20);
    expect(g.pack).toBe(-1);
    advance(13);
    expect(g.phase).toBe('ice');
    const again = play(g.snapshot());
    again.advance(90);
    expect(again.g.liquid).toBe(0);
    expect(again.g.phase).toBe('ice');
    expect(again.g.s.ice).toBe(1);
    again.g.send();
    expect(again.g.phase).toBe('walk');
    expect(again.g.misses).toBe(0);
  });
  it.each([0.02, 0.38, 0.92])(
    'grows ice out from %s, keeps the wet patch and cannot round a partial sheet to solid',
    (pos) => {
      const { g, advance, clock } = play();
      g.place(-1, pos);
      expect(g.showReading).toBe(true);
      advance(2.1);
      expect([g.s.water, g.liquid, g.s.ice]).toEqual([0, 130, 0]);
      advance(1);
      expect(g.s.water).toBe(0);
      expect(g.left).toBeLessThan(pos);
      expect(g.right).toBeGreaterThan(pos);
      expect(g.s.ice).toBeGreaterThan(0);
      g.send();
      const left = g.left,
        right = g.right,
        liquid = g.liquid;
      expect(g.fault).toBe('wet');
      expect(g.wetAt < left || g.wetAt > right).toBe(true);
      advance(1.28, 6);
      expect(action(g).show).toBe(1);
      g.place(1);
      expect(g.pack).toBeUndefined();
      advance(3.03, 6);
      expect(action(g).show).toBe(1);
      expect(g.liquid).toEqual(liquid);
      expect(g.left).toBe(left);
      expect(g.right).toBe(right);
      expect(g.available).toBe(false);
      advance(1.79, 6);
      expect(action(g).rescue).toBeGreaterThan(0);
      expect(action(g).rescue).toBeLessThan(1);
      expect(g.canSend).toBe(false);
      advance(1.44, 6);
      expect(g.cue).toBeGreaterThanOrEqual(0);
      g.place(-1, g.wetAt);
      while (g.phase === 'pool' && clock.time < 17) {
        expect(g.liquid).toBeGreaterThan(0);
        advance(1 / 60);
      }
      expect(g.phase).toBe('ice');
      expect(g.pack).toBeUndefined();
      expect(g.canSend).toBe(true);
      advance(12);
      expect(g.phase).toBe('ice');
      expect(action(g).p.look).toBeGreaterThan(0.4);
      g.send();
      expect(g.phase).toBe('walk');
      expect(g.liquid).toBe(0);
      expect(g.s.ice).toBe(1);
      expect(g.snapshot().step).toBe('piston');
      g.send();
      expect(g.fault).toBeUndefined();
      expect(g.misses).toBe(1);
    }
  );
  it('stops when dragged off, keeps the ice, accepts another touch and never unlocks a covered part', () => {
    const { g, advance } = play();
    g.place(-1);
    advance(5.27);
    g.remove();
    const ice = g.s.ice;
    advance(6);
    expect(ice).toBeGreaterThan(0.5);
    expect(g.s.ice).toBe(ice);
    expect(g.misses).toBe(0);
    expect(g.fault).toBeUndefined();
    g.place(-1);
    advance(2);
    g.place(1);
    expect(g.pack).toBeUndefined();
    expect(g.phase).toBe('ice');
    g.send();
    advance(2.14);
    expect(g.phase).toBe('walk');
    expect(g.s.ball).toBe(20);
    advance(1.53);
    expect(g.phase).toBe('piston');
    expect(g.available).toBe(false);
    g.place(1);
    expect(g.pack).toBeUndefined();
  });
  it.each([4.3, 6.1])('shows thawing ice without a hot reaction after %s seconds of cooling', (seconds) => {
    const { g, advance } = play(saved('pool', true));
    g.place(-1);
    advance(seconds);
    const left = g.liquid;
    expect(g.s.ice).toBeGreaterThan(0);
    g.place(1);
    advance(2.2);
    expect(g.liquid).toBeGreaterThan(left);
    expect(g.s.water).toBeLessThan(20);
    expect(g.fault).toBe('warm');
    expect(action(g).fan).toBe(0);
    expect(action(g).probe).toBeGreaterThan(0);
    advance(4.1);
    g.place(-1);
    advance(7);
    expect(g.phase).toBe('ice');
  });
  it('tests warm water with a foot, recoils, fans and looks out in order', () => {
    const { g, advance, sounds } = play(saved('pool', true));
    g.place(1);
    advance(1.4);
    expect(g.warmWater).toBe(true);
    expect(action(g).dip).toBeCloseTo(1);
    expect(action(g).yelp).toBe(0);
    advance(0.67);
    expect(action(g).yelp).toBeGreaterThan(0.95);
    expect(sounds.at(-1)).toBe('squeak');
    advance(1.01);
    expect(action(g).dip).toBe(0);
    expect(action(g).fan).toBeGreaterThan(0.5);
    advance(1.45);
    expect(action(g).p.look).toBeGreaterThan(0.44);
    expect(g.s.steam).toBe(0);
    expect(g.liquid).toBe(130);
    advance(1.75);
    expect(g.available).toBe(true);
    expect(sounds.filter((x) => x === 'squeak')).toHaveLength(1);
  });
  it('answers a misplaced heater with warmth, cannot empty the pool and lets the same player freeze it', () => {
    const { g, advance } = play();
    for (let i = 0; i < 8; i++) {
      g.place(1);
      advance(0.82);
      expect(g.s.water).toBeGreaterThan(30);
      expect(g.s.steam).toBe(0);
      expect(g.fault).toBe('warm');
      advance(1.5);
      expect(action(g).fan).toBeGreaterThan(0);
      advance(firstHold);
      expect(g.fault).toBe('warm');
      advance(0.4);
    }
    g.place(-1);
    advance(10);
    expect(g.s.ice).toBe(1);
    expect(g.liquid).toBe(0);
  });
  it('expands a heated pin, holds the jam, then lets it fall as soon as the collar clears', () => {
    const { g, advance } = play(saved('piston'));
    advance(1.4);
    g.place(1);
    advance(0.91);
    expect(g.s.ball).toBeGreaterThan(40);
    expect(g.fault).toBe('jam');
    expect(g.s.fits).toBe(false);
    advance(3.7);
    expect(g.fault).toBe('jam');
    expect(g.s.ice).toBe(1);
    advance(1.4);
    g.place(-1);
    advance(0.15);
    g.remove();
    const partial = g.s.ball;
    expect(g.fault).toBeUndefined();
    advance(5.3);
    expect(g.s.ball).toBe(partial);
    g.place(-1);
    advance(3.56);
    expect(g.phase).toBe('unlock');
    expect(g.s.fits).toBe(true);
    expect(g.snapshot().step).toBe('air');
    expect(g.s.gas).toBe(20);
    const fresh = play(saved('piston'));
    fresh.advance(1.44);
    fresh.g.place(-1);
    fresh.advance(0.55);
    expect(fresh.g.progress).toBeGreaterThan(0);
    expect(fresh.g.progress).toBeLessThan(1);
    expect(fresh.g.s.fits).toBe(false);
    fresh.advance(0.69);
    expect(fresh.g.phase).toBe('piston');
    expect(fresh.g.metalView).toBe(1);
    expect(fresh.g.s.fits).toBe(false);
    fresh.advance(1.17);
    fresh.g.remove();
    expect(fresh.g.phase).toBe('unlock');
    expect(fresh.g.fault).toBeUndefined();
  });
  it('shows a short bellows, earns the second shot, then the clapper resets the apparatus in view', () => {
    const { g, advance, sounds } = play(saved('air'));
    advance(1.5);
    g.place(-1);
    advance(0.9);
    expect(action(g).rise).toBeLessThan(0);
    expect(g.fault).toBe('low');
    advance(3.55);
    expect(g.fault).toBe('low');
    advance(1.6);
    g.place(1);
    advance(0.12);
    g.remove();
    const partial = g.s.gas;
    expect(g.fault).toBeUndefined();
    advance(5.4);
    expect(g.s.gas).toBe(partial);
    g.place(1);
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
    g.place(-1);
    advance(17, fps);
    expect(g.phase).toBe('ice');
    g.send();
    advance(13, fps);
    expect(g.phase).toBe('piston');
    g.place(1);
    advance(2, fps);
    expect(g.fault).toBe('jam');
    advance(6, fps);
    g.place(-1);
    advance(11, fps);
    advance(9, fps);
    expect(g.phase).toBe('air');
    expect(g.s.ice).toBe(1);
    g.place(1);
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
      live.g.place(1);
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
    expect(decode({ ...s, opening: { ...opening, help: true } })?.opening?.help).toBe(true);
    for (const change of [
      { step: 'bad' },
      { filming: false },
      { elapsed: Infinity },
      { misses: -1 },
      { help: 'yes' },
      { help: true, misses: 0 },
      { help: true, step: 'bow' },
    ]) {
      expect(decode({ ...s, opening: { ...opening, ...change } })).toBeNull();
    }
    expect(decode({ ...s, reel: 'return' })).toBeNull();
  });
});

describe('A choice on the real set', () => {
  it.each([6, 30, 60, 120])('shows zero before the first crystal, then a real plateau at %i fps', (fps) => {
    const { g, advance } = play();
    g.place(-1);
    let full = 0,
      both = 0,
      previous = 130;
    const seen = new Set<number>();
    for (let i = 0; i < 20 * fps && g.phase === 'pool'; i++) {
      advance(1 / fps, fps);
      if (g.s.water === 0 && !g.s.ice) full += 1 / fps;
      if (g.s.ice > 0 && g.s.ice < 1) {
        expect(g.s.water).toBe(0);
        expect(g.liquid).toBeLessThanOrEqual(previous);
        expect(g.liquid).toBeGreaterThan(0);
        expect(g.right - g.left).toBeCloseTo(g.s.ice);
        expect(g.liquid + g.frozenWater).toBe(130);
        both += 1 / fps;
        seen.add(g.liquid);
      }
      previous = g.liquid;
    }
    expect(full).toBeGreaterThanOrEqual(0.5);
    expect(both).toBeGreaterThan(4.3);
    expect(seen.size).toBeGreaterThan(48);
    expect([g.phase, g.s.water, g.s.ice, g.liquid]).toEqual(['ice', 0, 1, 0]);
  });
  it.each([6, 15, 30, 60, 120])('ends each pulse on its physical tick at %i fps', (fps) => {
    for (const step of ['pool', 'piston', 'air'] as const) {
      const slow = play(saved(step, true));
      const fast = play(saved(step, true));
      for (const [take, rate] of [
        [slow, fps],
        [fast, 60],
      ] as const) {
        take.g.place(take.g.need === -1 ? 1 : -1);
        take.advance(2.15, rate);
        expect(take.g.misses).toBe(1);
      }
      expect(slow.g.s).toEqual(fast.g.s);
    }
    const { g, advance } = play(saved('piston', true));
    g.place(-1);
    advance(6, fps);
    expect(g.s.fits).toBe(true);
    expect(play(g.snapshot()).g.s).toEqual(g.s);
    const hot = play(saved('piston', true));
    hot.g.place(1);
    hot.advance(6.99, fps);
    expect(hot.g.misses).toBe(1);
    hot.g.place(-1);
    hot.advance(9, fps);
    expect(hot.g.s.fits).toBe(true);
    expect(play(hot.g.snapshot()).g.s).toEqual(hot.g.s);
  });
  it.each([15, 30, 60, 120])('keeps the cold insert as long as the hot one at %i fps', (fps) => {
    const { g, advance } = play(saved('piston', true));
    g.place(-1);
    let zoom = 0,
      clear = 0;
    for (let i = 0; i < 7 * fps && g.phase !== 'air'; i++) {
      advance(1 / fps, fps);
      if (g.metalView > 0) zoom += 1 / fps;
      if (g.s.fits && !action(g).p.fall) clear += 1 / fps;
    }
    expect(Math.abs(zoom - closeUpEnd)).toBeLessThan(0.19);
    expect(clear).toBeGreaterThan(0.77);
    expect(g.phase).toBe('air');
  });
  it('shows the narrowing pin, clearance, drop and bolt in that order, with the lid still shut', () => {
    const { g, advance, sounds } = play(saved('piston'));
    advance(1.45);
    g.place(-1);
    advance(0.45);
    expect(g.metalView).toBe(1);
    const wide = g.s.diameter;
    advance(1.26);
    expect(g.s.diameter).toBeLessThan(wide);
    expect(g.s.diameter).toBeGreaterThan(g.s.opening);
    expect(action(g).p.fall).toBe(0);
    advance(0.67);
    expect(g.s.fits).toBe(true);
    expect(action(g).p.fall).toBe(0);
    advance(0.52);
    expect(g.narrowing).toBe(1);
    expect(action(g).p.fall).toBe(0);
    expect(g.metalView).toBe(1);
    advance(0.51);
    expect(action(g).p.fall).toBeGreaterThan(0);
    expect(action(g).slide).toBe(0);
    advance(0.71);
    expect(g.metalView).toBe(1);
    expect(action(g).slide).toBeGreaterThan(0);
    expect(action(g).open).toBe(0);
    expect(sounds.slice(-2)).toEqual(['catch', 'tick']);
    advance(0.5);
    expect(g.age).toBeGreaterThan(unlock.open);
    expect(action(g).slide).toBe(1);
    expect(action(g).open).toBeGreaterThan(0);
    expect(sounds.at(-1)).toEqual('chime');
  });
  it.each(['pool', 'ice', 'piston', 'air'] as const)(
    'waits for both an error and eight active seconds at %s',
    (step) => {
      const { g, advance, clock } = play(saved(step, true));
      advance(18, 6);
      expect(g.cue).toBe(-1);
      const test = play(saved(step, true));
      const wrong = step === 'pool' ? 'piston' : 'pool';
      test.g.place(1, 0.57, false, wrong);
      test.advance(6.07);
      expect(test.g.fault).toBeUndefined();
      expect(test.g.misses).toBe(1);
      expect(test.g.cue).toBe(-1);
      const reloaded = play(test.g.snapshot());
      expect(reloaded.g.cue).toBe(-1);
      test.advance(1.91);
      expect(test.g.cue).toBe(-1);
      test.clock.time += 0.08;
      expect(test.g.cue).toBeGreaterThanOrEqual(0);
      for (let i = 0; i < 300; i++) reloaded.g.step(1 / 30);
      expect(reloaded.g.cue).toBe(-1);
      reloaded.clock.time += 8.02;
      expect(reloaded.g.cue).toBeGreaterThanOrEqual(0);
      clock.time += 11;
      expect(g.cue).toBe(-1);
    }
  );
  it.each(['pool', 'ice', 'piston', 'air'] as const)('lets either pack land elsewhere without losing %s', (step) => {
    for (const site of sites)
      for (const dir of [-1, 1] as const) {
        if (site === step) continue;
        const { g, advance } = play(saved(step, true));
        const before = g.s;
        g.place(dir, 0.7, true, site);
        advance(0.36);
        expect(g.s).toEqual(before);
        expect(g.canSend).toBe(false);
        advance(1);
        expect(g.site).toBe(site);
        expect(g.fault).toBe('order');
        expect(g.misses).toBe(1);
        expect(g.pack).toBeUndefined();
        if (site === 'air') {
          expect(Math.sign(g.s.gas - before.gas)).toBe(dir);
          if (step === 'pool' || step === 'ice') expect(action(g).p.jump).toBe(0);
        }
        if (site === 'piston') expect(Math.sign(g.s.ball - before.ball)).toBe(dir);
        if (site === 'pool' && dir === 1) expect(g.s.ice).toBeLessThan(1);
        advance(5.2);
        expect(g.available).toBe(true);
        expect(g.phase).toBe(step);
        expect(g.s).toEqual(before);
        expect(g.machine.read()).toEqual(before);
        if (step === 'ice') g.send();
        else g.place(g.need);
        advance(10);
        expect(g.phase).toBe(({ pool: 'ice', ice: 'piston', piston: 'air', air: 'bow' } as const)[step]);
        expect(g.misses).toBe(1);
        expect(g.cue).toBe(-1);
        expect(g.snapshot().help).toBeUndefined();
      }
  });
  it('keeps partial ice through a detour and a cancelled experiment', () => {
    const { g, advance } = play(saved('pool', true));
    g.place(-1, 0.86);
    advance(4);
    g.remove();
    const { left, right, s } = g;
    expect(s.ice).toBeGreaterThan(0);
    g.place(1, 0.5, false, 'air');
    advance(0.37);
    expect(g.s.gas).toBeGreaterThan(s.gas);
    g.remove();
    expect([g.left, g.right, g.s, g.misses]).toEqual([left, right, s, 0]);
    g.place(-1, 0.5, false, 'piston');
    advance(7.5);
    expect([g.left, g.right, g.s, g.misses]).toEqual([left, right, s, 1]);
    g.place(-1);
    advance(6);
    expect(g.phase).toBe('ice');
    expect(g.cue).toBe(-1);
  });
  it('tugs at a jam, sits down, falls in headfirst on cold bellows and earns no crown', () => {
    const m = play(saved('piston', true));
    m.g.place(1);
    m.advance(1.9);
    expect(action(m.g).p.lockShake).toBeGreaterThan(0.5);
    expect(action(m.g).sit).toBe(0);
    m.advance(1.21);
    expect(action(m.g).sit).toBe(1);
    expect(action(m.g).open).toBe(0);
    const a = play(saved('air', true));
    a.g.place(-1);
    a.advance(3);
    expect(action(a.g).rise).toBeLessThan(0);
    expect(action(a.g).tumble).toBe(1);
    expect(action(a.g).pitch).toBeLessThan(-2.6);
    expect(action(a.g).crown).toBe(0);
    a.advance(3.21);
    expect(action(a.g).tumble).toBe(0);
    expect(a.g.phase).toBe('air');
    expect(a.g.available).toBe(true);
  });
});
