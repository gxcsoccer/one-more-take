/** A silent opening has its own clock. Play the hazard, wind it backwards,
 * then demonstrate one safe gesture and press. All outputs are fractions. */
const ramp = (x: number) => Math.max(0, Math.min(1, x));
export function moveCue(age: number, start: number, duration: number) {
  const x = ramp((age - start) / duration);
  return x * x * (3 - 2 * x);
}
export function rehearsal(age: number) {
  if (age < 0 || age >= 10) return null;
  return {
    danger: ramp((age - 0.36) / 3.08) * (1 - ramp((age - 3.79) / 0.89)),
    rewinding: age >= 3.79 && age < 4.68,
    drag: moveCue(age, 5.08, 1.18),
    hand: age >= 4.72 && age < 6.6 ? 'move' : age >= 6.76 && age < 7.82 ? 'press' : null,
    pressed: age >= 7.4,
    safe: ramp((age - 7.4) / 1.83),
  };
}

/** Idle time can call attention to the tools, never supply a move.
 * Only a demonstration has a destination. A second miss can point
 * at an already marked cause, with the fingertip resting there. */
export function idleCue(seconds: number, misses: number, reviewing: boolean) {
  const beat = (seconds - 12) % 6;
  // Hold each lift for a moment, so a glance between beats still catches it.
  const t = beat % 1.5;
  return {
    pulse: reviewing || seconds < 12 || beat >= 3 ? 0 : moveCue(t, 0, 0.44) * (1 - moveCue(t, 1.06, 0.44)),
    point: reviewing && misses >= 2 && seconds >= 0.48,
  };
}
