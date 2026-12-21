import { fittings, type Rig } from './rules';

export const deadline = 13;
const ease = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

/** Both the shutter and the puppets take their cue from this same pose.
 * Hold the bow through the last flash. Freeze both actors on the reshoots. */
export function blocking(index: number, clock: number, elapsed: number) {
  const { actor } = fittings[index];
  const still = index > 1;
  const step = still ? 1 : ease(clock / 1.04);
  const bow = ease((clock - .47) / .61) - ease((clock - 2.42) / .86);
  const leave = ease((elapsed - deadline + .86) / .84);
  const bend = still ? Number(actor === 'bull') : actor === 'bear' ? Math.max(bow, leave) : ease((clock - 1) / .95) * (1 - leave);
  const aligned = step === 1 && bend === Number(actor === 'bull');
  return { actor, step, bend, still, aligned };
}

export function actorFrame(index: number, clock: number, elapsed: number, rig: Rig) {
  return { ...blocking(index, clock, elapsed), rig: { ...rig } };
}
