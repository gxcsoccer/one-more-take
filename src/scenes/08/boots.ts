import type { Boot } from '../../sim/van/packing';
import type { Grip, Loading } from './load';

// A crooked boot still counts on either scale. Only shape blocks the shutter.
export function placeBoot(c: Loading, g: Grip, role: Boot) {
  if (!g.displaced) {
    c.turns[role]++;
    if (c.boot === role) {
      c.bootSet = c.weightAt = c.time;
      if (!c.seated) c.reject('fit', g.at, role);
    }
    c.sound('hop', 1.23);
  } else if (g.hover === 'pan' || g.hover === 'grams') {
    if (c.boot === role) c.boot = undefined;
    c.onPan = role;
    c.bench = undefined;
    c.weightAt = c.time;
    c.sound('hit', 1.35);
  } else if (g.hover === 'slot') {
    if (c.onPan === role) c.onPan = undefined;
    c.bench = undefined;
    c.boot = role;
    c.bootSet = c.weightAt = c.time;
    if (!c.seated) c.reject('fit', g.at, role);
    else c.sound('hit', 0.95);
  } else if (c.boot === role) {
    c.boot = undefined;
    c.bootSet = c.weightAt = c.time;
  } else if (c.onPan === role) {
    c.onPan = undefined;
    c.weightAt = c.time;
  } else if (g.hover === 'table') {
    if (!c.other) c.bench = { x: g.from.x + g.at.x - g.start.x, y: g.from.y + g.at.y - g.start.y };
    c.sound('hit', 1.24);
  } else c.reject('fit', g.at, 'slot');
}
