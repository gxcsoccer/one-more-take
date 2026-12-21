import { expect, it } from 'vitest';
import { guidanceClock } from './guidance';

function fixture(hidden = false) {
  let ms = 1500;
  const page = Object.assign(new EventTarget(), { hidden });
  const clock = guidanceClock(() => ms, page);
  return {
    clock,
    wait(seconds: number) { ms += seconds * 1000; },
    hide(value: boolean) {
      page.hidden = value;
      page.dispatchEvent(new Event('visibilitychange'));
    },
  };
}

it('measures a long gap between paints and only restarts idle on progress', () => {
  const { clock, wait } = fixture();
  wait(8);
  expect(clock.idle).toBe(8);
  clock.progress();
  for (let i = 0; i < 72; i++) wait(1 / 6);
  expect(clock.idle).toBeCloseTo(12);
  expect(clock.time).toBeCloseTo(20);
  clock.dispose();
});

it('excludes overlapping game and tab pauses in either order', () => {
  const { clock, wait, hide } = fixture();
  wait(2);
  clock.progress();
  wait(3);
  clock.pause(true);
  wait(9);
  hide(true);
  wait(11);
  clock.pause(false);
  wait(7);
  expect(clock.idle).toBe(3);
  hide(false);
  wait(1);
  hide(true);
  clock.pause(true);
  hide(false);
  wait(60);
  expect(clock.idle).toBe(4);
  clock.pause(false);
  wait(8);
  expect(clock.idle).toBe(12);
  expect(clock.time).toBe(14);
  clock.dispose();
});

it('can start hidden and mark a new cue during a pause', () => {
  const { clock, wait, hide } = fixture(true);
  wait(20);
  expect(clock.time).toBe(0);
  hide(false);
  wait(4);
  clock.pause(true);
  clock.progress();
  wait(10);
  clock.pause(false);
  wait(3);
  expect([clock.time, clock.idle]).toEqual([7, 3]);
  clock.dispose();
});
