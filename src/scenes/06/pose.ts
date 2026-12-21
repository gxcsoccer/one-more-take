import { Machine, rim } from '../../sim/hat';

export const lampDelay = 0.235,
  lampTravel = 0.58,
  secondsPerLamp = 5;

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
  boardVisible: false,
  prize: 0,
  sink: 0,
  homeward: 0,
  winch: 0,
  keyDrop: 0,
  keySpin: 0,
  whistle: 0,
  slip: 0,
  claw: 0,
  jacket: 0,
  slateTap: 0,
  tapAge: -1,
  hanging: false,
  shake: 0,
  arrow: false,
  earned: 0,
  steam: 0,
  reach: 0,
  down: 0,
  hidden: 0,
  lights: 0,
  timer: 0,
  expired: false,
  hoist: 0,
  heat: 0,
  chill: 0,
  fall: 0,
  open: 0,
  unlock: 0,
  gate: 0,
  chime: 0,
  lockShake: 0,
  barShake: 0,
  vent: 0,
  fan: 0,
  raised: 0,
  ready: false,
  point: 0,
  look: 0,
  dip: 0,
  excursion: 0,
  jump: 0,
  pitch: 0,
  jack: 0,
  deck: 9.57,
  ring: 0,
  ball: 0,
  jam: 0,
  puff: 0,
  spray: 0,
  shiver: 0,
  fracture: 0,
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
  rattle: 0,
  returnLift: 0,
});
export type Pose = ReturnType<typeof initial>;

// On the return pass the duck clears the brim before its feet settle
// onto the bellows. The last 21% of the flight lies over the opening.
export function supportHeight(p: Pose) {
  if (p.homeward) return lerp(p.deck, rim, ease(p.stride / 0.21));
  if (p.returnLift > 0) return lerp(p.deck, rim, p.stride);
  return p.stride > 0 ? rim : p.deck;
}

// Lower tangent of the kit duck's four ellipsoidal feet after pitching.
// Yaw does not affect support. Lift just enough to clear the sheet.
export function footClearance(angle: number) {
  const sin = Math.sin(angle),
    cos = Math.cos(angle);
  const ankle = Math.min(-4.4 * sin, 2.2 * sin) + 0.85 * cos;
  return 0.035 + 1.054 * (Math.hypot(1.5 * sin, 0.85 * cos) - ankle);
}
