import { Machine } from '../../sim/hat';

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const initial = () => ({
  s: new Machine().read(),
  time: 0,
  slate: -1,
  lights: 0,
  timer: 0,
  clock: 0,
  hoist: 0,
  heat: 0,
  chill: 0,
  fall: 0,
  fork: 2,
  catch: 0,
  forkSet: 0,
  jack: 0,
  deck: 9.57,
  ring: 0,
  ball: 0,
  jam: 0,
  puff: 0,
  spray: 0,
  blow: 0,
  shiver: 0,
  bounce: 0,
  peck: 0,
  stride: 0,
  turn: 0,
  bow: 0,
  moustache: 0,
  flight: 0,
  curtain: 0,
  wind: 0,
  star: 0,
  twirl: 0,
  applause: 0,
  spin: 0,
  burst: 0,
  loose: 0,
  rattle: 0,
  returnLift: 0,
});
export type Pose = ReturnType<typeof initial>;
