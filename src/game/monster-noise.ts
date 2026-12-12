import { HOLD, WAKE, type Reading, type Target } from './monster';

const quiet = () => ({ meter: 0, calm: 0, woken: false });
export const newNoise = (target: Target) => ({ beds: target.sleepers.map(quiet), cat: quiet(), grace: 0 });

/** Each neighbour can wake once per target. Give a full second to pick up
 * the other grip before any other sleeper starts accumulating noise. */
export function stir(noise: ReturnType<typeof newNoise>, now: Reading, dt: number) {
  const meters = [...noise.beds, noise.cat];
  const grace = noise.grace > 0;
  noise.grace = Math.max(0, noise.grace - dt);
  for (const m of meters) m.calm = Math.max(0, m.calm - dt);
  if (grace) return false;
  for (const [i, m] of meters.entries()) {
    const cat = m === noise.cat, hit = cat ? now.cat : now.sleepers[i] >= WAKE;
    if (m.woken) { m.meter = hit ? 1 : 0; continue; }
    const hold = HOLD.wake * (cat ? 0.8 : 1);
    m.meter = Math.max(0, m.meter + (hit ? 1 : -1.6) * dt / hold);
    if (m.meter < 1) continue;
    m.woken = true;
    m.calm = 2.4;
    noise.grace = 1;
    for (const other of meters) other.meter = 0;
    return true;
  }
  return false;
}
