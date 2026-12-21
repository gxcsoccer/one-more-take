import { empty, read, type Cue, type Reading } from '../../sim/hat';

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// A frame of the set. Contact is tested on the real pin and water
// readings. Anticipation, recoil and the duck's acting are visual.
export interface Pose {
  s: Reading;
  cue: Cue;
  time: number;
  slate: number;
  lights: number;
  lit: number;
  heat: number;
  chill: number;
  fall: number;
  fork: number;
  ring: number;
  column: number;
  puff: number;
  bounce: number;
  peck: number;
  stride: number;
  turn: number;
  bow: number;
  moustache: number;
  flight: number;
  curtain: number;
  clock: number;
  wind: number;
}
export const initial = (): Pose => ({
  s: read(empty()),
  cue: 0,
  time: 0,
  slate: -1,
  lights: 12,
  lit: -1,
  heat: 0,
  chill: 0,
  fall: 0,
  fork: 1.584,
  ring: 0,
  column: 0,
  puff: 0,
  bounce: 0,
  peck: 0,
  stride: 0,
  turn: 0,
  bow: 0,
  moustache: 0,
  flight: 0,
  curtain: 0,
  clock: 0,
  wind: 0,
});
