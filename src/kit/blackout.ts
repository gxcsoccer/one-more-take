/** A light that is itself on can be seen in its own compartment.
 * A reflector needs incoming light. The switch closes all the spill shutters. */
export function visibleByLight(emits: boolean, illuminated: boolean, isolated = false) {
  return emits || (illuminated && !isolated);
}

/** A fresh tray has no duplicates, no all-on/all-off answer and at least one
 * different prop from the preceding shoot. One draw, no rejection loop. */
export function tray<T>(pool: readonly T[], emits: (item: T) => boolean, size: number, last: readonly T[], random = Math.random) {
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const set = shuffled.slice(0, size);
  if (set.every(p => emits(p) === emits(set[0]))) set[0] = shuffled.find(p => emits(p) !== emits(set[0]))!;
  if (set.every(p => last.includes(p))) {
    const other = shuffled.find(p => !last.includes(p))!;
    set[set.findIndex(p => emits(p) === emits(other))] = other;
  }
  return set;
}

export function battery(charge: number, on: boolean, dt: number, seconds: number) {
  return Math.max(0, Math.min(1, charge + (on ? -dt : dt * 2) / seconds));
}
