import { clamp, dist, tip, type Oval, type Point } from '../../sim/grow';
import type { CloseUp } from './take';
import { bud, drinking } from './portrait';
import { daylight, larder, nightPrice } from './exposure';
import { fullSeeds } from './meter';
import { firstFrame, chin } from './days';

// The first pull has to clear the chin and leave Grow's protected
// reserve. Showing the hand as soon as the first leaf lights would
// teach a short, unfunded lift even on a perfect run.
function savingForLift(c: CloseUp) {
  if (c.day !== 1 || !c.belowFrame || c.needsWater || c.needsLight || c.shade > 0.95) return false;
  const gap = tip(c.plant.shoots[0].path).y - c.frame.y - firstFrame.halfHeight + chin;
  return c.plant.store < c.keep + 1.4 + Math.max(0, gap) * c.plant.level.stemCost;
}

// Which thing should the duck indicate, and which gesture would help?
// Hold the reason on screen in active seconds even on a slow device.
export function nightCue(c: CloseUp) {
  if (!c.waitingMoon) return;
  const t = c.idle % 18;
  return t < 3.94 ? 'sun' : t < 8.03 ? 'moon' : 'sit';
}

export function pointAt(c: CloseUp) {
  if (c.photo !== undefined || c.testing || c.exposure?.staging || c.night?.missed) return;
  if (c.showSeedCost) return c.liftAge < 1 ? 'seeds' : 'leaf';
  if (c.hungryPreview && c.active - c.checkedAt >= 4.09 && !c.night?.afterDark) return 'leaf';
  if (savingForLift(c)) return 'seeds';
  const sky = c.nightCue;
  if (sky === 'sun' || sky === 'moon') return sky;
  if (c.night?.moonUp && c.belowFrame)
    return fullSeeds(c.plant.store) >= nightPrice && c.night.canReach(c.plant) ? 'frame' : 'seeds';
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
    if (c.night.missed) return c.receipt && c.receipt.age >= 4.55 ? 'leaf' : undefined;
    if (c.stranded) return 'leaf';
    if (!c.night.straight) return c.elbow > 0.15 ? 'kink' : undefined;
    if (c.elbow > 0.12) return;
    if (c.needsWater && !c.night.afterDark) return 'root';
    if (!c.night.afterDark && c.plant.store < larder) return 'leaf';
    if (c.night.moonUp && c.belowFrame && fullSeeds(c.plant.store) >= nightPrice) return 'stem';
    return;
  }
  if (c.showSeedCost) return 'leaf';
  if (!drinking(c.plant)) return 'root';
  if ((!c.canPose && c.shade > 0.95) || c.needsLight) return 'leaf';
  if (!c.belowFrame || savingForLift(c)) return;
  return 'stem';
}

// Test the entire stroke against Grow's six-unit stone clearance. A tip
// stopped on the near face needs a different turn from a nursery root.
function clear(a: Point, b: Point, stone: Oval) {
  const x = (a.x - stone.x) / (stone.rx + 6),
    y = (a.y - stone.y) / (stone.ry + 6);
  const dx = (b.x - a.x) / (stone.rx + 6),
    dy = (b.y - a.y) / (stone.ry + 6);
  const k = clamp(-(x * dx + y * dy) / Math.max(1e-6, dx * dx + dy * dy));
  return (x + dx * k) ** 2 + (y + dy * k) ** 2 > 1;
}
export function rootHint(c: CloseUp) {
  const p = c.plant;
  const [left, , right] = p.water;
  for (const from of [tip(p.roots[0].path), bud(p)]) {
    const wells = dist(from, left) <= dist(from, right) ? [left, right] : [right, left];
    for (const to of wells) {
      const bends =
        to === left
          ? [
              { x: -57, y: 118 },
              { x: -122, y: 26 },
              { x: -30, y: 123 },
              { x: -116, y: 130 },
            ]
          : [
              { x: 30, y: 146 },
              { x: 120, y: 51 },
              { x: 6, y: 143 },
              { x: 111, y: 152 },
            ];
      for (const via of bends) {
        if (p.level.rocks.every((rock) => clear(from, via, rock) && clear(via, to, rock))) return { from, via, to };
      }
    }
  }
  return { from: bud(p), via: { x: -57, y: 118 }, to: left };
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
  const root = part === 'root' && !c.heat && (c.firstDrag !== undefined || c.parched !== undefined);
  const stalled = part === 'kink' && c.night ? c.active : c.idle;
  const firstRepeat = root || part === 'leaf' || part === 'stem' ? 6 : 12;
  const period = part === 'kink' ? 4 : c.night ? 5.9 : c.heat ? 7.4 : firstRepeat;
  const invitation = c.heat?.invitation ?? -1;
  const firstLesson = c.day === 1 && c.firstDrag === undefined && part === 'root' && c.active >= 4.1 && c.active < 7.78;
  const receipt = c.receipt;
  let age = stalled % period;
  if (c.showSeedCost) age = c.liftAge - 1;
  else if (c.night?.moonUp && part === 'stem') age = Math.min(c.idle, c.night.rig - daylight - 1.45) % period;
  else if (receipt) age = (receipt.age - 4.55) % period;
  else if (firstLesson) age = c.active - 4.1;
  else if (invitation >= 0) age = invitation;
  else if (stalled < period) return;
  if (age < 0 || age > 3.85) return;
  const from = c.heat?.next(c.plant) ?? tip(c.plant.roots[0].path);
  if (!c.heat && part === 'root') return { ...rootHint(c), age, part };
  const pocket = c.heat && part === 'root' ? c.plant.water[c.plant.water[1].route ? 2 : 1] : undefined;
  const to = pocket
    ? { x: from.x + 0.58 * (pocket.x - from.x), y: from.y + 0.58 * (pocket.y - from.y) }
    : { x: from.x + 5, y: Math.min(151, from.y + 23) };
  return { from, via: undefined, to, age, part };
}
