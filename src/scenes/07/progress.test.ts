import { expect, it } from 'vitest';
import { advance, cut } from './evidence';
import { checkpointOf, fresh } from './progress';
import { belt, final, pulse, seal, tap, undo } from './rules';

it('restores a queued double tap on the belt and requires a real first stamp', () => {
  const s = { ...fresh(75), first: 'can' as const, done: belt, opened: true };
  tap(s, 'out');
  cut(s);
  advance(s);
  tap(s, 'in');
  tap(s, 'in');
  expect(checkpointOf(s)).toEqual(s);
  expect(s.times).toEqual([0, pulse]);
  for (const change of [
    { times: [0, 0] }, { times: [0] }, { elapsed: 9 }, { times: [-1, 0] },
    { plans: [[], ['in', 'in'], []] }, { plans: [['out'], ['in', 'in'], ['out']] },
    { index: 4 }, { first: '' }, { attempt: 1 }, { head: .1 }, { guess: 'up' }, { opened: false },
  ]) expect(checkpointOf({ ...s, ...change })).toBeNull();
});

it('distinguishes the editable second seal from a submitted take, even after undo', () => {
  const s = { ...fresh(76), first: 'bell' as const, done: final, opened: true };
  tap(s, 'in');
  seal(s, 0);
  tap(s, 'out'); tap(s, 'out');
  seal(s, 1);
  expect(checkpointOf(s)).toEqual(s);
  expect(checkpointOf({ ...s, result: 'right' })).toBeNull();
  undo(s);
  expect(checkpointOf(s)).toEqual(s);
  expect(checkpointOf({ ...s, index: 0 })).toBeNull();
  seal(s, 1);
  cut(s);
  expect(checkpointOf(s)).toEqual(s);
  for (const change of [{ head: 12 }, { result: 'wet' }, { attempt: 1 }, { times: [0] },
    { result: '' }, { plans: [['in'], ['out', 'float'], []] }, { index: 1 }]) {
    expect(checkpointOf({ ...s, ...change })).toBeNull();
  }
});

it('never accepts a prediction before the child chooses a dispute', () => {
  const s = { ...fresh(77), done: 1, opened: true };
  expect(checkpointOf(s)).toEqual(s);
  expect(checkpointOf({ ...s, guess: 'same' })).toBeNull();
  expect(checkpointOf({ ...s, first: 'can', guess: 'up' })).toBeNull();
});
