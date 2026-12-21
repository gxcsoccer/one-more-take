import type { Grip, Loading } from './load';

// The can, falling drops and cylinder use the same interval in a retake.
export const refill = { start: 1.72, pour: 3.18, end: 5.64 };

// A drag names the receiving tank. A reading names the line the driver
// expects to reach. Neither changes the amount actually in the glass.
export function liftJug(c: Loading, g: Grip) {
  if (c.lesson) {
    if (c.read === undefined) {
      c.reading = true;
      c.level = 0;
    } else if (g.displaced && (g.hover === 'tall' || g.hover === 'low')) {
      c.pour(g.hover === 'tall' ? 0 : 1);
    } else c.reject('rim', g.at, 'jug');
    return;
  }
  if (g.hover === 'grams') {
    c.glass = true;
    c.weightAt = c.time;
    c.sound('hit', 1.16);
    return;
  }
  if (c.glass) {
    c.glass = false;
    if (!g.displaced || g.hover === 'table') return;
  }
  if (c.pouring) {
    c.drain();
    return;
  }
  if (g.hover === 'duck') {
    c.pour('duck');
    return;
  }
  if (g.displaced) {
    if (g.hover !== 'tall' && g.hover !== 'low') return c.reject('rim', g.at, 'jug');
    const bay = g.hover === 'tall' ? 0 : 1;
    if (c.breeze?.bay === bay) return c.reject('rim', g.at, 'bag');
    if (c.read !== undefined) return c.pour(bay);
    c.aimed = bay;
  }
  c.read = undefined;
  c.reading = true;
  c.level = 0;
}

export function readMark(c: Loading, g: Grip) {
  if (!c.reading) return;
  if (g.displaced) {
    c.level = c.level >= 0.48 ? 1 : 0;
    if (c.level !== g.level) c.sound('wake', 1.25);
    if (c.lesson && c.level === 1) c.lesson.read();
    else if (c.lesson) c.reject('measure', g.at, 'jug');
    return;
  }
  if (g.mark === 'outside') {
    c.reading = false;
    c.aimed = undefined;
    c.readAt = c.time - 1;
    return;
  }
  if (c.lesson || c.level < 1 || !g.mark || c.eye < 0.86) {
    c.reject('measure', g.at, 'jug');
    return;
  }
  c.firstRead ??= g.mark;
  c.read = g.mark;
  c.readAt = c.time;
  c.reading = false;
}

export function returnToBench(c: Loading, seconds: number) {
  if (c.reading) return;
  // Hold a legible reading, then cut straight to the two tanks.
  // A half-wide view would offer a jug with misleading drop targets.
  if (c.time - c.readAt > 0.56) c.eye = c.lesson ? 0 : Math.max(0, c.eye - seconds / 0.76);
  if (c.aimed !== undefined && c.read !== undefined && c.eye === 0) {
    c.pour(c.aimed);
    c.aimed = undefined;
  }
}

export function advanceRain(c: Loading) {
  const r = c.pouring;
  if (r && !r.finished) {
    r.tick();
    if (r.finished) {
      c.landed = c.weightAt = c.time;
      if (c.wet) c.sound('wake', 1.17);
      else {
        c.flap = c.wrongAt = c.time;
        c.sound('quack', 0.76);
      }
    }
  }
  if (c.returning && c.time - c.returned > (r!.spilled > 0.001 ? refill.end : 1.54)) {
    c.pouring = undefined;
    if (!c.lesson) c.read = undefined;
    c.last = c.time;
  }
}
