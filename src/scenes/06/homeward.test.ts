import { describe, expect, it } from 'vitest';
import { guidanceClock } from '../../kit/guidance';
import { Trick } from './rules';
import { Homeward, stations } from './homeward';
import { decode, fresh, restore, type HomeSave } from './progress';

const saved = (step: HomeSave['step']): HomeSave => ({ step, remaining: 60, misses: 0 });
function play(save: HomeSave = saved('grip'), filming = true) {
  let ms = 0;
  const page = Object.assign(new EventTarget(), { hidden: false });
  const clock = guidanceClock(() => ms, page);
  const events: string[] = [];
  const game = new Trick((event) => events.push(event), clock);
  const s = { ...fresh(32), reel: filming ? ('homeTake' as const) : ('return' as const), home: save };
  expect(decode(s)).not.toBeNull();
  restore(s, game);
  const r = new Homeward(game, save, (e) => events.push(e));
  function advance(seconds: number, fps = 60) {
    const n = Math.ceil(seconds * fps);
    for (let i = 0; i < n; i++) {
      ms += (1000 * seconds) / n;
      r.step(Math.min(0.075, seconds / n), false);
    }
  }
  return { game, r, advance, events, clock, page };
}
describe('The live trip back to the top hat', () => {
  it('starts with one target and no free answers from the hand on the take', () => {
    const a = play(saved('grip'), false);
    expect(a.r.lit).toEqual(['ring']);
    a.advance(2.1);
    expect(a.r.cue).toBeGreaterThan(0);
    a.r.place('pool', 1);
    expect(a.r.pack).toBeUndefined();
    a.r.place('ring', -1);
    a.advance(3.5);
    expect(a.r.lit).toEqual(['key']);
    a.r.place('key', 1);
    a.advance(8.7);
    expect(a.r.lit).toEqual(['pool']);
    expect(a.game.s.ice).toBe(1);
    a.r.place('pool', 1);
    a.advance(18.9);
    expect(a.r.lit).toEqual(['air']);
    a.r.place('air', -1);
    a.advance(10);
    expect(a.game.arrow).toBe(true);
    a.game.next();
    a.advance(5.1);
    expect(a.r.lit).toEqual(stations);
    expect(a.game.final).toBe(true);
    expect(a.r.cue).toBe(-1);
    expect(a.r.misses).toBe(0);
  });
  it.each([6, 15, 30, 60, 120])('makes a full tray reach 100 before losing liquid at %i fps', (fps) => {
    const { r, game, advance, events } = play(saved('boil'));
    r.place('pool', 1);
    const readings = new Set<number>();
    let full = 0,
      boiling = 0,
      prev = 130;
    for (let i = 0; i < 48 * fps && game.journey.leg === 'boil'; i++) {
      advance(1 / fps, fps);
      const s = game.s;
      if (s.ice > 0) expect(s.water).toBe(0);
      if (s.steam > 0) expect(s.water).toBe(100);
      if (s.water === 100) {
        expect(r.zoom).toBe(1);
        expect(r.liquid).toBeLessThanOrEqual(prev);
        prev = r.liquid;
        readings.add(prev);
        if (!s.steam) full += Math.min(1 / fps, 0.075);
        else boiling += Math.min(1 / fps, 0.075);
      }
    }
    expect(full).toBeGreaterThan(0.45);
    expect(boiling).toBeGreaterThan(3.8);
    expect([...readings]).toEqual([130, 129, 128, 127, 126]);
    expect(game.s.steam * 130).toBe(4);
    expect(game.journey.leg).toBe('sail');
    expect(events.filter((x) => x === 'whistle')).toHaveLength(1);
    advance(8, fps);
    expect(game.journey.leg).toBe('lower');
    expect(r.zoom).toBe(0);
    expect(game.s.gas).toBe(20);
    expect(play(r.snapshot()).game.s).toEqual(game.s);
  });
  it.each(['grip', 'melt', 'boil', 'lower'] as const)(
    'demonstrates a wrong power at %s and permits a correction in place',
    (step) => {
      const { r, game, advance, clock } = play(saved(step));
      const station = r.goal!;
      r.place(station, r.need === 1 ? -1 : 1);
      advance(1.42);
      expect(r.fault).toBe(station);
      if (step === 'grip') expect(game.s.ring).toBeGreaterThan(59);
      if (step === 'melt') expect(game.journey.ice).toBe(1);
      if (step === 'boil') expect(game.s.ice).toBe(1);
      if (step === 'lower') expect(game.s.gas).toBeGreaterThan(20);
      expect(r.misses).toBe(1);
      advance(4.8);
      expect(r.available).toBe(true);
      expect(r.cue).toBe(-1);
      clock.pause(true);
      advance(20);
      clock.pause(false);
      expect(r.cue).toBe(-1);
      advance(1.76);
      expect(r.cue).toBe(-1);
      advance(0.08);
      expect(r.cue).toBeGreaterThanOrEqual(0);
      const again = play(r.snapshot());
      again.advance(7.92);
      expect(again.r.cue).toBe(-1);
      again.advance(0.17);
      expect(again.r.cue).toBeGreaterThanOrEqual(0);
      r.place(station, r.need);
      advance(19);
      expect(game.journey.leg).toBe(({ grip: 'melt', melt: 'boil', boil: 'lower', lower: 'home' } as const)[step]);
      expect(r.misses).toBe(1);
      expect(r.cue).toBe(-1);
      expect(r.snapshot().help).toBeUndefined();
    }
  );
  it.each(['key', 'pool'] as const)('cools solid ice on the %s, then warms to zero before losing ice', (site) => {
    const { r, game, advance } = play(saved(site === 'key' ? 'melt' : 'boil'));
    const ice = () => (site === 'key' ? game.journey.ice : game.s.ice);
    const temperature = () => (site === 'key' ? game.journey.temperature : game.s.water);
    r.place(site, -1);
    advance(5);
    expect(ice()).toBe(1);
    expect(temperature()).toBeCloseTo(-5.4);
    r.place(site, 1);
    advance(0.74);
    expect(temperature()).toBeLessThan(0);
    expect(ice()).toBe(1);
    advance(0.17);
    expect(temperature()).toBe(0);
    advance(1);
    expect(ice()).toBeLessThan(1);
    expect(temperature()).toBe(0);
    r.remove();
    const partial = ice();
    advance(2.6);
    expect(ice()).toBe(partial);
    r.place(site, -1);
    advance(1.5);
    expect(ice()).toBeGreaterThan(partial);
    expect(temperature()).toBe(0);
  });
  it('reaches the same stops and restores them after warming the ring and bellows', () => {
    const { r, game, advance } = play();
    for (const site of stations) {
      if (site === 'ring' || site === 'air') {
        for (let n = 0; n < 2; n++) {
          r.place(site, 1);
          advance(5.6);
        }
      }
      r.place(site, r.need);
      advance(21);
      expect(play(r.snapshot()).game.s).toEqual(game.s);
    }
    expect(r.leg).toBe('home');
    expect(r.misses).toBe(4);
    expect(game.s.gas).toBeCloseTo(7.2);
    expect(game.s.ring).toBeCloseTo(14);
  });
  it('keeps the first boiled water separate across a lifted pack and a correction', () => {
    const { r, game, advance, events } = play(saved('boil'));
    r.place('pool', 1);
    advance(12.49);
    expect(game.s.water).toBe(100);
    expect(r.liquid).toBe(128);
    r.remove();
    advance(2.5);
    const lost = game.s.steam;
    expect(r.zoom).toBe(0);
    expect(r.liquid).toBe(128);
    r.place('pool', -1);
    advance(5.5);
    expect(game.s.water).toBeLessThan(100);
    expect(game.s.steam).toBe(lost);
    r.place('pool', 1);
    advance(8.8);
    expect(game.s.steam * 130).toBe(4);
    expect(r.leg).toBe('lower');
    expect(events.filter((x) => x === 'whistle')).toHaveLength(1);
    expect(play(r.snapshot()).game.s).toEqual(game.s);
  });
  it('stays on the same step at zero lamps, with no hint on idle alone', () => {
    const { game, r, advance } = play();
    advance(75);
    expect(game.remaining).toBe(0);
    expect(r.cue).toBe(-1);
    expect(r.misses).toBe(0);
    expect(r.lit).toEqual(stations);
    for (const s of stations) {
      expect(r.goal).toBe(s);
      r.place(s, r.need);
      advance(20);
    }
    expect(game.journey.leg).toBe('home');
    expect(game.arrow).toBe(true);
    game.next();
    expect(game.mode).toBe('plan');
    expect(game.homeScore).toBe(0);
  });
  it('lets an early thaw slip past open jaws and keeps the claw after reload', () => {
    const { game, r, advance } = play();
    r.place('key', 1);
    advance(5.1);
    expect(game.journey.leg).toBe('slip');
    expect(r.misses).toBe(1);
    const again = play(r.snapshot());
    expect(again.game.journey.retrieved).toBe(true);
    expect(again.game.journey.ice).toBe(0);
    again.r.place('ring', -1);
    again.advance(4);
    expect(again.game.journey.leg).toBe('release');
    const release = play(again.r.snapshot());
    release.r.release();
    release.advance(4);
    expect(release.game.journey.leg).toBe('boil');
    expect(release.game.s.ice).toBe(1);
  });
  it.each([1, -1] as const)('lets a throw release the bare key just like a tap (%i)', (dir) => {
    const { r, game, advance } = play({ ...saved('release'), misses: 1, recovered: true });
    r.place('key', dir);
    expect(r.leg).toBe('drop');
    expect(r.pack).toBeUndefined();
    advance(3.8);
    expect(r.leg).toBe('boil');
    expect(r.misses).toBe(1);
    expect(game.s.ice).toBe(1);
  });
  it.each([6, 30, 60, 120])('spends one lamp per five active seconds at %i fps', (fps) => {
    const { r, game, advance } = play();
    advance(10, fps);
    expect(game.remaining).toBeCloseTo(50);
    expect(r.cue).toBe(-1);
  });
  it.each(['grip', 'melt', 'boil', 'lower'] as const)('rewinds an out-of-order shot without losing %s', (step) => {
    for (const chosen of stations) {
      for (const dir of [1, -1] as const) {
        const { game, r, advance } = play(saved(step));
        if (chosen === r.goal || (step === 'grip' && chosen === 'key')) continue;
        const before = game.s;
        r.place(chosen, dir, true);
        advance(0.39);
        expect(r.reading).toEqual(before);
        advance(1.2);
        expect(r.fault).toBe(chosen);
        expect(game.journey.leg).toBe(step);
        if (chosen === 'ring') expect(Math.sign(r.reading.ring - before.ring)).toBe(dir);
        if (chosen === 'air') expect(Math.sign(r.reading.gas - before.gas)).toBe(dir);
        if (chosen === 'key') expect(Math.sign(r.reading.liquid - before.liquid)).toBe(dir);
        advance(4.4);
        expect(r.available).toBe(true);
        expect(game.s).toEqual(before);
        expect(r.reading).toEqual(before);
        expect(r.misses).toBe(1);
      }
    }
  });
  it('keeps invalid home steps and impossible help out of the plan and notebook', () => {
    const s = { ...fresh(24), reel: 'homeTake', home: saved('boil') };
    expect(decode(s)).toEqual(s);
    for (const bad of [
      { step: 'plan' },
      { step: 'release' },
      { remaining: Infinity },
      { remaining: 61 },
      { misses: -1 },
      { help: true },
      { recovered: true, misses: 1 },
      { step: 'home', help: true, misses: 1 },
    ])
      expect(decode({ ...s, home: { ...s.home, ...bad } })).toBeNull();
    expect(decode({ ...s, reel: 'plan' })).toBeNull();
    expect(decode({ ...s, reel: 'take' })).toBeNull();
  });
});
