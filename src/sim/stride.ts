import { clamp, ground, heel, jump, lane, lerp, origin, ready, smooth, type Part, type Pose, type V } from './stunt';

/** The belt slows to put the last stripe under the take-off shoe.
 * The planted half of a gait cycle moves with the felt. */
const speed = 14.8;
export const mark = origin - 11.147;
export const stride = 1.76;
export const open = 13, shut = 15;
export const inTime = (seconds: number) => seconds >= open && seconds < shut;
export function belt(t: number) {
  const u = clamp(t - 10);
  return speed * Math.min(t, 10) + speed * u - (speed - stride) * u * u / 2 + stride * Math.max(0, t - 11);
}
export function stripe(t: number) { return mark + belt(14) - belt(t); }
function foot(sign: number, t: number): V {
  const u = (t + (sign === 1 ? .5 : 0)) % 1;
  const swing = clamp(2 * u - 1);
  const dx = u <= .5 ? 3.7 - speed * u : -3.7 + 7.4 * smooth(swing);
  return [origin - 4.75 + sign * 4.56 + dx, ground + heel + 3.49 * Math.sin(Math.PI * swing) ** 2, lane - sign * 1.68];
}
export function interpolate(a: Pose, b: Pose, f: number): Pose {
  const mix = (u: V, v: V): V => [lerp(u[0], v[0], f), lerp(u[1], v[1], f), lerp(u[2], v[2], f)];
  return { centre: mix(a.centre, b.centre), turn: mix(a.turn, b.turn), hands: [mix(a.hands[0], b.hands[0]), mix(a.hands[1], b.hands[1])],
    feet: [mix(a.feet[0], b.feet[0]), mix(a.feet[1], b.feet[1])],
    angles: [lerp(a.angles[0], b.angles[0], f), lerp(a.angles[1], b.angles[1], f)],
    nod: lerp(a.nod, b.nod, f), droop: lerp(a.droop, b.droop, f) };
}
function jog(t: number): Pose {
  const u = Math.cos(t * Math.PI * 2), p = ready();
  p.centre = [origin - 4.75, 20.33 + .96 * (1 - u * u), lane];
  p.turn[2] = -.084 - .054 * u;
  p.feet = [foot(-1, t), foot(1, t)];
  p.hands = [[-16.25, 1 + 5.42 * u, 1.32], [16.25, 1 - 5.42 * u, 1.35]];
  p.nod = .03 * u;
  return p;
}
/** The right shoe goes up before the box slides under it. There is a
 * planted interval on the deck before the shoe lifts to release it. */
export function climb(t: number) {
  return { box: smooth((t - 8.42) / .29) - smooth((t - 10.52) / .34),
    up: smooth((t - 8) / .4) - smooth((t - 10.88) / .48),
    touch: smooth((t - 8.78) / .27) - smooth((t - 10.16) / .28) };
}
export function race(t: number, step: boolean): Pose {
  const r = jump(0, 0);
  if (step && t >= 7) {
    const { up, touch } = climb(t), p = ready();
    p.feet[1][1] += up * 7.19 - touch * (7.19 - 7.69 * .768);
    p.centre[1] += 1.04 * touch;
    p.hands[1][1] += up * 4;
    if (t < 8) {
      // Keep the panel at a steady sideways speed for the same one-second
      // step. A half-second aim at the pump would otherwise land on the grinder.
      const from = jog(t), stepPose = interpolate(from, p, smooth(t - 7));
      stepPose.centre[0] = lerp(from.centre[0], p.centre[0], t - 7);
      return stepPose;
    }
    return interpolate(p, r, smooth((t - 11.39) / 1.11));
  }
  return interpolate(jog(t), r, smooth((t - 10.25) / 2.25));
}

/** Body language is the call for help. No name or colour is drawn over
 * the mechanism the child needs to work. */
export function signal(p: Pose, cue: Part | undefined, time: number, beltTime?: number) {
  const wobble = Math.sin(time * 19), breathing = .5 - .5 * Math.cos(time * 8);
  if (cue === 'air') {
    p.hands = [[-12.3, -3.98, 1.21], [12.27, -4.42, 1.53]];
    p.nod = .09 - .38 * breathing;
    p.centre[1] += .46 * breathing;
  }
  if (cue === 'food') {
    p.hands[0] = [-8.85, -4.55 + .74 * Math.sin(time * 6), 6.44];
    p.hands[1] = [7.18, 10.55 + .35 * Math.cos(time * 4), 5.42];
    p.nod = .29 + .053 * wobble;
  }
  if (cue === 'pump') {
    p.hands[1] = [13.88 + .383 * Math.sin(time * 4), -6.918, 1.319];
    p.turn[2] -= .088;
    p.nod = .26;
    p.turn[1] += .14;
  }
  if (cue === 'frame') {
    // Until the frame takes his weight he can only shuffle, even at
    // the stripe. Each planted shoe still travels with the belt.
    if (beltTime != null) {
      p = jog(belt(beltTime) / speed);
      for (const shoe of p.feet) shoe[1] = lerp(ground + heel, shoe[1], .33);
    }
    const sag = .5 - .5 * Math.cos(3.7 * time);
    p.centre[0] = origin + .91;
    // Let the chest sag about the white bone so the grip stays under the finger.
    p.centre[1] = 18.06 - .47 * sag;
    p.turn[0] = .117;
    p.turn[2] = -.146 - .086 * sag;
    p.nod = .466 + .178 * sag;
    p.droop = .91 + .09 * sag;
  }
  if (cue === 'reel') {
    p.nod = .32;
    p.hands[1] = [12.9, -3.8 + 5 * breathing, 2.06];
    p.centre[1] -= 1.39 * (1 - breathing);
  }
  return p;
}
