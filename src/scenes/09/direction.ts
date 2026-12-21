import { dist, tip, type Point } from '../../sim/grow';
import type { CloseUp } from './take';
import { drinking } from './portrait';

// Which thing should the duck indicate, and which gesture would help?
// Hold the reason on screen in active seconds even on a slow device.
export function nightCue(c: CloseUp) {
  if (!c.waitingMoon) return;
  const t = c.idle % 18;
  return t < 3.94 ? 'sun' : t < 8.03 ? 'moon' : 'sit';
}

export function pointAt(c: CloseUp) {
  if (c.photo !== undefined || c.testing || c.exposure?.staging || c.night?.missed) return;
  if (c.hungryPreview && c.active - c.checkedAt >= 4.09) return 'leaf';
  const sky = c.nightCue;
  if (sky === 'sun' || sky === 'moon') return sky;
  if (c.night && (c.night.straight || c.night.moonUp) && c.belowFrame)
    return c.night.canReach(c.plant) ? 'frame' : 'seeds';
  // Shade can interrupt a paid pull just below the brackets. The
  // empty sockets explain the next leaf before the stem can rise.
  if (c.day === 1 && c.flight > 2.85) {
    if (!c.canPose) return 'seeds';
    if (c.belowFrame) return 'frame';
  }
  if (c.heat) {
    if (c.heat.shaded) return 'shade';
    if (c.heat.demand === 0 || c.plant.store < 1) return 'seeds';
  }
}

export function demonstrationTarget(c: CloseUp) {
  if (c.heat) {
    if (c.heat.shaded) return 'shade';
    if (c.heat.detail > 0) return;
    if (c.heat.invitation >= 0) return 'fold';
    if (!c.heat.plan && !c.heat.overdrawn && (c.heat.firstWilt < 4.72 || Math.floor(c.heat.age / 7.4) % 2 === 0))
      return 'root';
    if (c.heat.demand > 1.4 || c.heat.demand === 0) return 'fold';
    if (!c.heat.plan) return 'root';
    if (c.predictionReady) return 'card';
    return;
  }
  if (c.night) {
    if (c.night.missed || c.stranded) return 'slate';
    if (c.elbow > 0.15) return 'kink';
    const blades = c.plant.leaves.filter((l) => l.lit && l.wet && l.open >= 1).length;
    if (blades === 1 && c.plant.store >= 0.5 && c.night.clock < 21) return 'leaf';
    if (c.night.straight && !c.night.fits(c.plant)) return 'stem';
    return;
  }
  if (!drinking(c.plant)) return 'root';
  if ((!c.canPose && c.shade > 0.95) || c.needsLight) return 'leaf';
  return 'stem';
}

export function demo(c: CloseUp, start: Point) {
  if (c.grip || c.photo !== undefined || c.testing || c.shootable || c.exposure?.staging || c.preview) return;
  if (c.day === 1 && c.firstDrag === undefined) {
    const age = c.active - 0.58;
    if (age >= 0 && age <= 3.5 && c.time - c.press > 0.36)
      return {
        from: start,
        to: c.firstTouch === undefined ? tip(c.plant.roots[0].path) : { x: start.x + 6, y: start.y + 23 },
        age,
        via: undefined,
        part: 'root',
      };
  }
  const part = c.demonstrationTarget;
  if (!part) return;
  const stalled = part === 'kink' && c.night ? c.active : c.idle;
  const period = part === 'kink' ? 4 : c.night ? 6.5 : c.heat ? 7.4 : 12;
  const invitation = c.heat?.invitation ?? -1;
  const firstLesson = c.day === 1 && c.firstDrag === undefined && part === 'root' && c.active >= 4.1 && c.active < 7.78;
  if (!firstLesson && invitation < 0 && (stalled < period || stalled % period > 3.68)) return;
  const age = firstLesson ? c.active - 4.1 : invitation >= 0 ? invitation : stalled % period;
  const from = c.heat?.next(c.plant) ?? tip(c.plant.roots[0].path);
  if (c.day === 1 && part === 'root') {
    const [left, , right] = c.plant.water;
    const to = dist(from, left) <= dist(from, right) ? left : right;
    // Pass under the stone instead of demonstrating a blocked stroke.
    const via = to === left ? { x: -57, y: 118 } : { x: 42, y: 146 };
    return { from, via, to, age, part };
  }
  const pocket = c.heat && part === 'root' ? c.plant.water[c.plant.water[1].route ? 2 : 1] : undefined;
  const to = pocket
    ? { x: from.x + 0.58 * (pocket.x - from.x), y: from.y + 0.58 * (pocket.y - from.y) }
    : { x: from.x + 5, y: Math.min(151, from.y + 23) };
  return { from, via: undefined, to, age, part };
}
