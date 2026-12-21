import { describe, it, expect } from 'vitest';
import { Film } from './film';

function advance(f: Film, s: number, held = false, hz = 60) {
  for (let i = 0; i < Math.round(s * hz); i++) f.step(1 / hz, held);
}
function roll() {
  const f = new Film();
  advance(f, 11);
  f.action();
  return f;
}
function snack(f: Film) {
  for (let i = 0; i < 4; i++) {
    f.food.chew();
    advance(f, 0.33);
  }
  advance(f, 2.55);
  f.food.squeeze(false, 1);
  advance(f, 3.25);
  expect(f.food.part).toBe('stomach');
  for (let i = 0; i < 6; i++) {
    f.food.rock(i % 2 ? -1.63 : 1.63, 0);
    advance(f, 0.37);
  }
  advance(f, 3.4);
  expect(f.food.part).toBe('small');
}
describe('The editor’s first assignment', () => {
  it.each([14, 30, 60, 120])('gives ten seconds of toys at %i Hz and only exposes film after the clapper', (hz) => {
    const f = new Film();
    f.action();
    expect(f.mode).toBe('toy');
    expect(f.expose()).toBeUndefined();
    advance(f, 2.5, false, hz);
    expect(f.food.eaten).toBe(1);
    advance(f, 7, false, hz);
    expect(f.requested).toBe(false);
    expect(f.food.eaten).toBe(0);
    advance(f, 4, true, hz);
    expect(f.requested).toBe(false);
    advance(f, 0.21, false, hz);
    expect(f.mode).toBe('ready');
    f.toyFlash();
    expect(f.exposures).toBe(0);
    f.action();
    expect(f.filming).toBe(true);
    advance(f, 20, false, hz);
    expect(f.food.eaten).toBe(0);
    expect(f.food.part).toBe('mouth');
  });
  it('lets a hand take over the demo. The pictured request leaves that practice alone until Action', () => {
    const f = new Film();
    advance(f, 2.4);
    f.touch();
    f.food.chew();
    advance(f, 14);
    expect(f.food.eaten).toBe(2);
    f.action();
    expect(f.food.eaten).toBe(0);
    expect(f.exposures).toBe(0);
  });
  it('keeps a wrong photo, the outtake, the same bite and a real second exposure', () => {
    const f = roll();
    for (let n = 1; n <= 2; n++) {
      f.food.chew();
      advance(f, 0.4);
      const shot = f.expose();
      expect(shot).toMatchObject({ hit: false, part: 'mouth', number: n });
      expect(f.expose()).toBeUndefined();
      const t = f.time;
      advance(f, 4);
      expect(f.time).toBe(t);
      f.develop();
      advance(f, 1.62);
      expect(f.hat).toBeGreaterThan(0.7);
      advance(f, 5, true);
      expect(f.mode).toBe('flash');
      advance(f, 0.05);
      expect(f.mode).toBe('page');
      expect(f.shot).toBe(shot);
      f.dismiss();
      expect(f.food.eaten).toBe(n);
      expect(f.mode).toBe(n === 1 ? 'rolling' : 'ready');
    }
    f.action();
    expect(f.exposures).toBe(0);
    expect(f.food.eaten).toBe(2);
  });
  it('requires a crossing in the chosen lens, not a camera parked over a quiet intestine', () => {
    const f = roll();
    f.choose('small');
    expect(f.expose()?.hit).toBe(false);
    f.develop();
    advance(f, 4);
    f.dismiss();
    snack(f);
    expect(f.food.proof).toBe(false);
    f.food.brush(1);
    expect(f.food.proof).toBe(false);
    advance(f, 1.32);
    expect(f.food.proof).toBe(true);
    f.choose('stomach');
    expect(f.expose()?.hit).toBe(false);
    expect(f.shot?.part).toBe('stomach');
  });
  it('the crossing can be photographed from the wall to the blood without a deadline', () => {
    const f = roll();
    snack(f);
    f.food.brush(5);
    advance(f, 1.12);
    expect(f.food.small.count).toBe(0);
    expect(f.food.proof).toBe(true);
    advance(f, 160);
    expect(f.food.small.count).toBe(5);
    expect(f.mode).toBe('rolling');
    expect(f.lens).toBe('small');
    expect(f.expose()).toMatchObject({ hit: true, grains: 5, part: 'small', number: 1 });
    f.develop();
    advance(f, 4);
    expect(f.mode).toBe('page');
    expect(f.shot?.hit).toBe(true);
  });
  it('won’t credit the gold shot once the remnant has left for the colon', () => {
    const f = roll();
    snack(f);
    f.food.brush(5);
    advance(f, 7);
    f.food.continue();
    advance(f, 2.71);
    expect(f.food.part).toBe('large');
    f.food.brush(1);
    advance(f, 2.2);
    expect(f.food.large.count).toBe(1);
    f.choose('small');
    expect(f.expose()?.hit).toBe(false);
  });
});
