import { arc, dot, type Brush } from '../../kit/sprites';
import { clamp, ease } from '../../sim/light/optics';
import type { Run } from '../../sim/light/run';
import { distance, type Point } from '../../sim/beam';
import { path, stroke } from './art';

export const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
type Warning = { point: Point; time: number; edge: boolean; lock?: Point };
type Cue = (name: string, pitch?: number) => void;
export function shake(w: Warning | undefined, t: number) {
  if (!w || w.edge || reduced.matches) return 0;
  return 7 * Math.sin((t - w.time) * 37) * (1 - ease((t - w.time) / 0.37));
}

export class Guide<T extends Run<unknown>> {
  warning?: Warning;
  constructor(
    readonly game: T,
    readonly cue: Cue
  ) {}
  get demo() {
    const p = this.game;
    return !reduced.matches && !p.asking && !p.locked && !p.ready && p.idle >= 6;
  }
  touch() {
    this.game.idle = 0;
    this.warning = undefined;
  }
  refuse(point: Point, edge = false, lock?: Point) {
    const now = this.game.age;
    if (!this.warning || now - this.warning.time > 0.5) this.cue('miss', 1.4);
    this.warning = { point, time: now, edge, lock };
  }
  tick() {
    if (this.warning && this.game.age - this.warning.time > 1.7) this.warning = undefined;
  }
}

// A stop gets one bracket at the handle. A missed touch stays visible
// for 1.5 seconds and directs attention to the nearest working handle.
export function refusal(c: Brush, w: Warning, now: number, handle: Point, vertical = false, torch = false) {
  c.save();
  const q = w.lock ?? w.point,
    age = now - w.time;
  c.globalAlpha = 1 - ease((age - 1.5) / 0.2);
  c.lineJoin = c.lineCap = 'round';
  if (w.edge) {
    c.translate(handle.x, handle.y);
    if (torch) {
      c.rotate(Math.atan2(q.y - handle.y, q.x - handle.x));
      c.scale(1.6, 1.6);
    } else {
      if (vertical) c.rotate(Math.PI / 2);
      c.scale((vertical ? q.y < handle.y : q.x < handle.x) ? -1 : 1, 1);
    }
    const end = new Path2D('M27 -26H36V26H27');
    stroke(c, end, '#291d24', 10);
    stroke(c, end, '#ffb477', 4);
  } else {
    if (distance(handle, q) > 96) {
      c.setLineDash([4, 9]);
      stroke(c, path([q, handle], false), '#ffdf91a9', 2);
      c.setLineDash([]);
    }
    arc(c, handle.x, handle.y, 37 + 15 * ease(age / 0.45), '#fff0bc', 2.8);
    const x = clamp(q.x, 24, 1000) + shake(w, now),
      y = clamp(w.lock ? q.y : q.y - 29, 50, 679);
    dot(c, '#2c2327e8', x, y, 20);
    arc(c, x, y, 20, '#ffbf84', 3);
    c.translate(x, y);
    const badge = new Path2D(w.lock ? 'M-6 -2V-6A6 6 0 0 1 6 -6V-2M-9 -2H9V10H-9Z M0 3V5' : 'M-9 0H9');
    stroke(c, badge, '#fff6d3', w.lock ? 2.75 : 4);
  }
  c.restore();
}
