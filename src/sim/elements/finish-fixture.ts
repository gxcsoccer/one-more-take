import { expect } from 'vitest';
import type { Lab } from './lab';

// Passing a goal is only a checkpoint. Every successful example
// must still be playable and unsaved up to the explicit final tap.
export function finish(p: Lab) {
  expect(p.won).toBeUndefined();
  expect(p.canFinish).toBe(true);
  expect(p.finish()).toBe(true);
  p.step();
  expect(p.canFinish).toBe(false);
  expect(p.won).toBeDefined();
  return p.won!.stars;
}
