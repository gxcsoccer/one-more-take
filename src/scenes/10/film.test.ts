import { describe, it, expect } from 'vitest';
import { guidanceClock } from '../../kit/guidance';
import { Film } from './film';
import { closeUp } from './insert';
import { organs } from './meal';

function advance(f: Film, s: number, held = false, hz = 60) {
  for (let i = 0; i < Math.round(s * hz); i++) f.step(1 / hz, held);
}
function roll() {
  const f = new Film();
  for (const part of organs.slice(0, 3)) f.discover(part);
  advance(f, 11);
  f.action();
  return f;
}
function snack(f: Film) {
  for (let i = 0; i < 4; i++) {
    f.food.chew();
    advance(f, 0.33);
  }
  f.food.swallow();
  advance(f, 2.55);
  f.food.squeeze(false, 1);
  advance(f, 4.24);
  expect(f.food.part).toBe('stomach');
  for (let i = 0; i < 6; i++) {
    f.food.rock(i % 2 ? -1.63 : 1.63, 0);
    advance(f, 0.37);
  }
  f.food.pour();
  advance(f, 3.4);
  expect(f.food.part).toBe('small');
}
describe('Two briefs, two plates and one bite', () => {
  it('brings the next biscuit from the duck after the clap, without delaying a bite', () => {
    const f = roll();
    expect(f.food.hiccup).toBe(0);
    expect(f.newBite).toBe(0);
    advance(f, 1.15);
    expect(f.newBite).toBeCloseTo(0.43, 1);
    advance(f, 1.25);
    expect(f.newBite).toBe(1);
    const early = roll();
    early.food.chew();
    advance(early, 0.34);
    expect(early.food.eaten).toBe(1);
    expect(early.newBite).toBe(1);
  });
  it.each([14, 30, 60, 120])('only offers Action after three actual discoveries and a lift at %i Hz', (hz) => {
    const f = new Film();
    advance(f, 2.5, false, hz);
    expect(f.food.eaten).toBe(0);
    advance(f, 11, false, hz);
    expect(f.food.eaten).toBe(0);
    expect(f.action()).toBe(false);
    f.touch();
    f.food.chew();
    f.discover('mouth');
    f.discover('mouth');
    f.discover('large');
    advance(f, 42, false, hz);
    expect(f.mode).toBe('toy');
    f.discover('stomach');
    advance(f, 4, true, hz);
    expect(f.mode).toBe('toy');
    advance(f, 0.13, false, hz);
    expect(f.mode).toBe('ready');
    expect(f.requested).toBe(false);
    expect(f.food.eaten).toBe(1);
    expect(f.expose()).toBeUndefined();
    expect(f.action()).toBe(true);
    advance(f, 25);
    expect(f.mode).toBe('rolling');
    expect(f.exposures).toBe(0);
    expect(f.food.eaten).toBe(1);
    expect(f.newBite).toBe(1);
  });
  it('keeps an unfinished chew and follows the swallow across the clap', () => {
    const f = new Film();
    f.enter('ready');
    const meal = f.food;
    meal.chew();
    advance(f, 0.05);
    f.action();
    advance(f, 0.34);
    expect(f.food).toBe(meal);
    expect(meal.eaten).toBe(1);
    const g = new Film();
    g.enter('ready');
    for (let i = 0; i < 4; i++) {
      g.food.chew();
      advance(g, 0.36);
    }
    g.food.swallow();
    g.food.squeeze(false, 1);
    advance(g, 0.41);
    g.action();
    expect(g.lens).toBe('gullet');
    advance(g, 6);
    expect([g.need, g.food.eaten, g.exposures]).toEqual(['stomach', 4, 0]);
  });
  it('keeps the same stirring, pouring and proof when filming begins', () => {
    for (const stage of ['stir', 'pour', 'cross', 'proof'] as const) {
      const f = new Film();
      const m = closeUp(stage === 'stir' || stage === 'pour' ? 'stomach' : 'small', undefined, 5);
      f.food = m;
      f.enter('ready');
      if (stage === 'stir') m.slosh();
      else if (stage === 'pour') {
        for (let i = 0; i < 6; i++) m.rock(1.5, 0);
        m.pour();
      } else m.brush(2);
      advance(f, stage === 'proof' ? 5 : 0.56);
      const before = [m.time, m.stomach.progress, m.small?.count, m.pressing];
      f.choose('mouth');
      f.action();
      expect(f.food).toBe(m);
      expect(f.lens).toBe(m.part);
      expect([m.time, m.stomach.progress, m.small?.count, m.pressing]).toEqual(before);
      expect(f.exposures).toBe(0);
      expect(f.shutterLit).toBe(stage === 'proof');
      advance(f, 6);
      if (stage === 'pour') expect(f.need).toBe('small');
      if (stage === 'cross') expect(f.shutterLit).toBe(true);
    }
  });
  it('reopens the last gold close-up if rehearsal has moved on, without granting a photograph', () => {
    for (const stage of ['moving', 'large', 'ended']) {
      const f = new Film();
      f.enter('ready');
      f.food = closeUp('small', undefined, 6);
      f.food.brush(1);
      advance(f, 4);
      f.food.continue();
      if (stage !== 'moving') advance(f, 12);
      if (stage === 'ended') {
        f.food.brush(5);
        advance(f, 9);
        f.food.wrap();
        advance(f, 9);
        expect(f.food.ended).toBe(true);
      }
      f.action();
      expect([f.wave, f.need, f.food.eaten, f.exposures, f.shutterLit]).toEqual([1, 'small', 6, 0, true]);
      expect(f.expose()).toMatchObject({ brief: 'gold', hit: true, number: 1 });
    }
  });
  it('shakes and points on an early press, and lifts the cap only for a counted shot', () => {
    const f = new Film();
    f.toy('cap');
    f.toy('camera');
    f.toyFlash();
    advance(f, 0.52);
    expect(f.hat).toBe(0);
    f.enter('ready');
    f.action();
    f.expose();
    advance(f, 0.36);
    expect(f.shakeHead).toBeLessThan(-0.5);
    expect(f.directing).toBe(true);
    expect(f.hat).toBe(0);
    advance(f, 0.23);
    expect(f.shakeHead).toBeGreaterThan(0.3);
    f.pointOut(false);
    advance(f, 0.36);
    expect(f.shakeHead).toBe(0);
    expect(f.exposures).toBe(0);
    snack(f);
    f.food.brush(1);
    advance(f, 4);
    f.expose();
    f.develop();
    advance(f, 1.49);
    expect(f.hat).toBeGreaterThan(0.8);
    expect(f.shakeHead).toBe(0);
  });
  it('keeps the cue after six seconds without progress despite taps and a long hold', () => {
    const f = roll();
    for (let i = 0; i < 13; i++) {
      f.touch();
      f.discover('stomach');
      advance(f, 1, true);
    }
    expect(f.cueAge).toBeGreaterThan(6);
    f.food.chew();
    advance(f, 0.36);
    expect(f.stalled).toBeLessThan(0.36);
  });
  it('waits for the child before the hand-offs in rehearsal, including the last exit', () => {
    const f = new Film();
    snack(f);
    f.food.brush(2);
    advance(f, 26);
    expect(f.need).toBe('small');
    expect(f.food.small.count).toBe(2);
    f.food.continue();
    advance(f, 24);
    expect(f.need).toBe('large');
    expect(f.food.large.count).toBe(0);
    for (let i = 0; i < 5; i++) {
      f.food.wring(false);
      advance(f, 2.2);
    }
    advance(f, 18);
    expect(f.food.ended).toBe(false);
    f.food.wrap();
    advance(f, 18);
    expect(f.food.ended).toBe(true);
    expect(f.food.inTransit).toBe(false);
    expect(f.stalled).toBeGreaterThan(12);
  });
  it('tracks real foreground time through wrong taps even at six frames per second', () => {
    let ms = 0;
    const page = Object.assign(new EventTarget(), { hidden: false });
    const clock = guidanceClock(() => ms, page);
    const f = new Film(undefined, clock);
    for (const part of organs.slice(0, 3)) f.discover(part);
    ms += 10100;
    f.step(0.075);
    expect(f.action()).toBe(true);
    f.choose('stomach');
    for (let i = 0; i < 66; i++) {
      f.touch();
      ms += 1000 / 6;
      f.step(0.075);
    }
    expect(f.stalled).toBeGreaterThan(10.7);
    expect(f.lens).toBe('mouth');
    expect(f.time).toBeLessThan(5.1);
    const before = f.stalled;
    clock.pause(true);
    ms += 32000;
    clock.pause(false);
    expect(f.stalled).toBeCloseTo(before);
    f.food.chew();
    advance(f, 0.34);
    expect(f.stalled).toBeLessThan(0.34);
    clock.dispose();
  });
  it.each([6, 60])('counts the swallow towards the next gesture at %i fps', (hz) => {
    let ms = 0;
    const clock = guidanceClock(() => ms, Object.assign(new EventTarget(), { hidden: false }));
    const f = new Film(undefined, clock);
    const run = (seconds: number) => {
      for (let i = 0; i < Math.round(hz * seconds); i++) {
        ms += 1000 / hz;
        f.step(Math.min(0.075, 1 / hz));
      }
    };
    for (let i = 0; i < 4; i++) {
      f.food.chew();
      run(1);
    }
    run(2);
    expect(f.food.ready).toBe(true);
    f.food.swallow();
    run(6);
    expect(f.need).toBe('gullet');
    expect(f.cueAge).toBeLessThan(0);
    run(0.5);
    expect(f.cueAge).toBeGreaterThan(0);
    run(8);
    expect(f.cueAge).toBeGreaterThan(8);
    f.food.squeeze(false);
    run(0.34);
    expect(f.cueAge).toBeLessThan(0);
    clock.dispose();
  });
  it('does not shorten play for a quick explorer or switch while holding', () => {
    const f = new Film();
    f.touch();
    for (const part of organs) f.discover(part);
    advance(f, 9.8);
    expect(f.slate).toBe(false);
    advance(f, 7, true);
    expect(f.slate).toBe(false);
    advance(f, 0.14);
    expect(f.slate).toBe(true);
  });
  it('freezes on touch, prints one burp, and re-takes from the mouth with no old frame', () => {
    const f = roll();
    for (let n = 0; n < 2; n++) {
      snack(f);
      f.choose('small');
      f.food.brush(3);
      advance(f, 1.5);
      expect(f.expose()).toMatchObject({ hit: false, part: 'small', number: 1 });
      expect(f.expose()).toBeUndefined();
      const clock = f.time;
      advance(f, 9);
      expect(f.time).toBe(clock);
      f.develop();
      advance(f, 0.82, true);
      // A missed shot can still make a gust. The hat stays on.
      expect(f.wind).toBeCloseTo(0, 8);
      expect(f.hat).toBe(0);
      advance(f, 3.45, true);
      expect(f.wind > 0.7).toBe(n === 0);
      expect(f.hat).toBe(0);
      advance(f, 5, true);
      expect(f.mode).toBe('flash');
      advance(f, 24);
      expect(f.mode).toBe('flash');
      f.openPrint();
      advance(f, 0.1);
      expect(f.enlarged).toBe(0);
      expect(f.mode).toBe('flash');
      advance(f, 1.2);
      expect(f.enlarged).toBeUndefined();
      expect(f.mode).toBe('page');
      f.dismiss();
      expect(f.exposures).toBe(0);
      expect(f.food.part).toBe('mouth');
      expect(f.mode).toBe('rolling');
      expect(f.action()).toBe(false);
    }
  });
  it('accepts gold on the spare plate and gives the water assignment its own frame', () => {
    const f = roll();
    snack(f);
    expect(f.expose()?.hit).toBe(false);
    f.develop();
    f.openPrint();
    advance(f, 6);
    f.keepShooting();
    expect(f.exposures).toBe(1);
    f.food.brush(6);
    advance(f, 7);
    expect(f.expose()?.hit).toBe(true);
    f.develop();
    f.openPrint();
    advance(f, 9);
    f.keepShooting();
    expect(f.mode).toBe('page');
    expect(f.firstPhoto).toBe(true);
    expect(f.won).toBe(false);
    expect(f.expose()).toBeUndefined();
    f.dismiss();
    expect(f.roll).toEqual([expect.objectContaining({ hit: true, number: 1, brief: 'gold' })]);
    expect(f.wave).toBe(2);
    expect(f.need).toBe('large');
    expect(f.action()).toBe(true);
    expect(f.expose()).toMatchObject({ number: 2, brief: 'water', hit: false });
  });
  it('parks the second slate with the first photo and the original remnant until a new clap', () => {
    const f = roll();
    snack(f);
    f.food.brush(1);
    advance(f, 2.72);
    expect(f.food.proof).toBe(false);
    advance(f, 0.75);
    expect(f.food.proof).toBe(true);
    const m = f.food;
    expect(f.expose()).toMatchObject({ hit: true, brief: 'gold', number: 1 });
    f.develop();
    advance(f, 23);
    expect(f.mode).toBe('flash');
    expect(f.food.part).toBe('small');
    expect(f.shot?.grains).toBe(1);
    expect(f.food.small.count).toBe(5);
    f.openPrint();
    advance(f, 3);
    expect(f.food.loose).toBe(0);
    expect(f.mode).toBe('page');
    f.dismiss();
    expect(f.mode).toBe('second');
    advance(f, 23);
    expect(f.food).toBe(m);
    expect(f.exposures).toBe(1);
    f.action();
    advance(f, 12);
    expect(f.need).toBe('large');
    expect(f.food).toBe(m);
    expect(f.food.large.count).toBe(0);
    f.food.brush(4);
    advance(f, 10);
    expect(f.food.waterProof).toBe(false);
    expect(f.shutterLit).toBe(false);
    f.food.brush(1);
    advance(f, 112);
    expect(f.need).toBe('large');
    expect(f.food.ended).toBe(false);
    expect(f.shutterLit).toBe(true);
    expect(f.expose()).toMatchObject({ brief: 'water', hit: true, number: 2 });
    f.develop();
    advance(f, 8);
    expect(f.won).toBe(true);
    expect(f.food.ended).toBe(true);
    expect(f.mode).toBe('flash');
    f.openPrint(0);
    advance(f, 0.52);
    expect(f.enlarged).toBe(0);
    expect(f.mode).toBe('flash');
    advance(f, 0.8);
    f.dismiss();
    expect(f.mode).toBe('plan');
    expect(f.action()).toBe(false);
  });
  it('shows the sample for three active seconds and never spends a frame before the food arrives', () => {
    let ms = 0;
    const clock = guidanceClock(() => ms, Object.assign(new EventTarget(), { hidden: false }));
    const f = new Film(undefined, clock);
    f.enter('rolling');
    f.slot = 1;
    for (const p of organs) {
      f.choose(p);
      expect(f.shutterLit).toBe(false);
      expect(f.expose()).toBeUndefined();
      expect(f.frozen || f.burped || f.waste).toBe(false);
      expect([f.slot, f.exposures, f.directing, f.flash]).toEqual([1, 0, true, 0]);
      ms += 3000;
      clock.pause(true);
      ms += 30000;
      clock.pause(false);
      expect(f.directing).toBe(true);
      ms += 300;
      expect(f.directing).toBe(false);
      expect(f.sampleVisible).toBe(true);
    }
    clock.dispose();
  });
  it('lights only for evidence and redirects a misplaced manual lens without taking the photograph', () => {
    const f = roll();
    snack(f);
    f.food.brush(5);
    advance(f, 7);
    f.choose('gullet');
    expect(f.shutterLit).toBe(false);
    expect(f.expose()).toBeUndefined();
    expect([f.exposures, f.lens, f.directing]).toEqual([0, 'small', true]);
    expect(f.shutterLit).toBe(true);
    expect(f.expose()).toMatchObject({ part: 'small', hit: true, number: 1 });
  });
  it('photographs all 25 pairs at their actual stations and leaves the very first drawing intact', () => {
    for (const gold of organs)
      for (const water of organs) {
        const f = new Film();
        f.enter('plan');
        f.wave = 3;
        f.place('gold', gold);
        expect(f.action()).toBe(false);
        f.place('water', water);
        expect(f.action()).toBe(true);
        let previous = -10;
        for (let i = 0; i < 15 * 30 && f.mode !== 'flash'; i++) {
          f.step(1 / 30);
          if (f.pending) {
            const n = f.expose()!;
            expect(n.part).toBe(f.pins[n.brief]);
            expect(f.time - previous).toBeGreaterThan(2.5);
            previous = f.time;
            if (n.part === 'small' && n.brief === 'water') {
              expect(f.food.small.count).toBeGreaterThan(0);
              expect(n.hit).toBe(false);
            }
            f.develop();
          }
        }
        expect(f.mode).toBe('flash');
        expect(f.time).toBeLessThan(15);
        expect(f.time - previous).toBeGreaterThan(2.5);
        advance(f, 15);
        expect(f.mode).toBe('flash');
        f.openPrint(1);
        expect(f.enlarged).toBe(1);
        advance(f, 1.3);
        const expected = gold === 'small' && water === 'large';
        expect([f.mode, f.exposures, f.won], gold + ' / ' + water).toEqual(['page', 2, expected]);
        expect(f.tilted.gold).toBe(gold === 'small' ? undefined : gold);
        expect(f.tilted.water).toBe(water === 'large' ? undefined : water);
        f.dismiss();
        expect(f.mode).toBe(expected ? 'press' : 'plan');
        f.place('water', 'large');
        expect(f.first).toEqual({ gold, water });
      }
  });
});
