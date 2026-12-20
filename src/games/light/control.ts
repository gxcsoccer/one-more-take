import { arc, dot, type Brush } from '../../kit/sprites';
import { distance, type Point } from '../../sim/beam';
import { clamp, ease } from '../../sim/light/optics';
import { selection, materialOf, materials } from '../../sim/light/cards';
import { dt, value, type Trial } from '../../sim/light/trial';
import { at, path, stroke, type Art } from './art';
import { source } from './projector';
import { refusal, type Warning } from './feedback';

type Drag = { start: Point; from: number; stage: number; index: number; moved: boolean };
export type Cue = (name: string, pitch?: number) => void;
const mix = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const option = (i: number) => ({ x: 203 + 103 * i, y: 660 });
const turnSpan = 160;
export class Control {
  drag?: Drag;
  grip = 0;
  demo = true;
  warning?: Warning;
  private seen = 0;
  private demoHand?: Point;
  private shown = new Set<string>();
  private lastTouch = -10;
  constructor(
    readonly game: Trial,
    readonly cue: Cue
  ) {}
  get rays() {
    const fade = this.game.level.id === 1 ? 2.65 : 1;
    return this.drag || this.demo ? 1 : 1 - ease((this.game.age - this.lastTouch) / fade);
  }
  handle(index = 0, k = value(this.game.frame, this.game.stage.axis, index)): Point {
    const p = this.game,
      l = p.frame.lamp,
      q = p.frame.pieces[index],
      s = l.size ?? l.h / 145;
    switch (p.stage.axis) {
      case 'turn':
        return { x: at(q.d).x + turnSpan * ((k / Math.PI) * 2 - 0.5), y: at(q.d).y + 49 };
      case 'pair': {
        const a = at(k, q.z);
        return { x: a.x, y: a.y + 91 };
      }
      case 'material': {
        const a = at(q.d, q.z);
        return { x: a.x, y: a.y + 45 };
      }
      case 'wall':
        return at(k, 0, 146);
      case 'object':
        return at(k, 0, 81);
      case 'rise':
        return at(l.d, l.z, k);
      case 'lamp':
        return at(k, -40 * s, -0.285 * 40 * s);
      case 'slide':
        return at(0, k - 40, -0.285 * 40);
    }
  }
  hit(q: Point) {
    const p = this.game,
      l = source(p.frame.lamp),
      d = this.handle();
    const axis = p.stage.axis;
    if (axis === 'pair' || axis === 'material') {
      const distances = p.frame.pieces.map((m, i) => {
        const h = this.handle(i),
          f = at(m.d, m.z),
          near = distance(h, q);
        if (near <= (axis === 'pair' ? 43 : 49)) return near / 100;
        if (
          Math.abs(f.x - q.x) < (axis === 'pair' ? 70 : i ? 98 : 63) &&
          q.y < f.y + 18 &&
          q.y > f.y - 250 * m.scale - 25 - (m.lift ?? 0)
        )
          return 1 + distance(q, { x: f.x, y: f.y - 126 * m.scale - (m.lift ?? 0) });
        return Infinity;
      });
      const n = Math.min(...distances);
      return Number.isFinite(n) ? distances.indexOf(n) : -1;
    }
    if (axis === 'turn') return Math.abs(q.x - 564) <= 143 && q.y > 245 && q.y < 657 ? 0 : -1;
    if (axis === 'wall')
      return Math.abs(q.x - d.x) <= 198 && Math.abs(q.y - d.y - 0.285 * (q.x - d.x) + 54) < 252 ? 0 : -1;
    if (axis === 'object') return Math.abs(q.x - d.x) < 74 && Math.abs(q.y - d.y) < 134 ? 0 : -1;
    const s = p.frame.lamp.size ?? p.frame.lamp.h / 145;
    return distance(q, d) <= 48 + 45 * s ||
      distance(q, l) <= 48 + 56 * s ||
      (q.x > l.x - 103 * s - 34 && q.x < l.x + 22 * s + 36 && q.y > l.y - 60 * s - 37 && q.y < l.y + 153 * s + 19)
      ? 0
      : -1;
  }
  refuse(point: Point, edge = false) {
    const now = this.game.age;
    if (!this.warning || now - this.warning.time > 0.44) this.cue('miss', 1.4);
    this.warning = { point, time: now, edge };
  }
  private startMove() {
    this.game.moves++;
    this.game.started = true;
  }
  down(point: Point) {
    const p = this.game;
    if (p.result || p.next || this.drag) return;
    p.idle = 0;
    const i = p.stage.axis === 'turn' ? selection.findIndex((_, j) => distance(point, option(j)) < 48) : -1;
    const index = this.hit(point);
    if (i < 0 && index < 0) {
      this.refuse(point);
      return;
    }
    this.demo = false;
    p.showing = false;
    this.warning = undefined;
    this.lastTouch = p.age;
    if (i >= 0) {
      if (i !== p.cardIndex) {
        p.select(i);
        this.startMove();
        this.cue('grip', 1.3);
      } else this.cue('grip', 0.9);
      return;
    }
    this.drag = { start: point, from: value(p.frame, p.stage.axis, index), stage: p.index, index, moved: false };
    this.cue('grip');
  }
  move(point: Point) {
    const d = this.drag,
      p = this.game;
    if (!d || p.index !== d.stage || p.next || p.result) return;
    if (p.material) {
      if (distance(point, d.start) > 19) {
        d.moved = true;
        this.refuse(point);
      }
      return;
    }
    const rise = p.stage.axis === 'rise';
    const dx = rise ? d.start.y - point.y : point.x - d.start.x,
      dy = rise ? point.x - d.start.x : point.y - d.start.y;
    if (Math.abs(dx) > 2 && !d.moved) {
      this.startMove();
      d.moved = true;
    }
    const scale = p.stage.axis === 'turn' ? Math.PI / 2 / turnSpan : 1;
    const k = d.from + scale * dx,
      actual = p.set(k, d.index, true);
    if (Math.abs(actual - k) > 3 * scale) this.refuse(point, true);
    else if (Math.abs(dy) > 36 && Math.abs(dx) < 6) this.refuse(point);
    else this.warning = undefined;
  }
  up(tapped = false) {
    const p = this.game,
      d = this.drag;
    if (!d) return;
    if (tapped && !p.next && !p.result && !d.moved && d.stage === p.index) {
      if (p.material) {
        p.cycle(d.index);
        this.startMove();
        this.cue('hop', 1 + 0.19 * materialOf(p.frame.pieces[d.index]));
      } else if (p.stage.axis === 'turn') {
        p.set(d.from < Math.PI / 4 ? Math.PI / 2 : 0);
        this.startMove();
        this.cue('hop');
      } else if (!this.warning) this.refuse(d.start);
    }
    this.lastTouch = p.age;
    this.drag = undefined;
  }
  // Show each verb, but leave the final alignment to the player. No demo
  // contributes to the one-second hold or to the live star meters.
  private guide() {
    const p = this.game,
      t = p.stageTime,
      axis = p.stage.axis;
    const action = (i: number, u: number) => {
      const a = value(p.stage.start, axis, i),
        b = value(p.stage.goal, axis, i);
      p.set(a + (b - a) * 0.48 * ease(u), i);
    };
    let end = 3.52;
    if (axis === 'turn') {
      // Use the spire as the practice card. The new cut-out starts face on.
      if (t > 0.66 && p.cardIndex !== 1) p.select(1);
      if (t > 1.55) p.set(1.1 * ease((t - 1.55) / 1.12));
      this.demoHand = mix(option(1), this.handle(), ease((t - 0.84) / 0.71));
    } else if (axis === 'pair') {
      action(0, (t - 0.65) / 1.04);
      action(1, (t - 2.44) / 1.11);
      this.demoHand = mix(this.handle(0), this.handle(1), ease((t - 1.75) / 0.69));
      end = 4.36;
    } else if (axis === 'material') {
      // Two taps turn clear into opaque, then frost. Let the two samples
      // show the same opacity here; the goal asks for different ones.
      for (const [i, time] of [0.63, 1.42, 2.7].entries()) if (t >= time && t < time + dt) p.cycle(i === 2 ? 1 : 0);
      this.demoHand = mix(this.handle(0), this.handle(1), ease((t - 1.72) / 0.77));
      end = 3.8;
    } else {
      action(0, (t - 0.62) / 1.24);
      if (t > 2.27) action(0, 1 - (t - 2.27) / 0.9);
      this.demoHand = this.handle();
    }
    if (t > end - 0.47) this.demoHand = undefined;
    if (t >= end) {
      p.resetDemo();
      this.demo = false;
      this.lastTouch = p.age;
    }
  }
  tick() {
    const p = this.game;
    if (this.seen !== p.index) {
      this.shown.add(p.level.stages[this.seen].axis);
      this.demo = !this.shown.has(p.stage.axis);
      this.seen = p.index;
      this.warning = undefined;
    }
    if (this.drag) p.idle = 0;
    if (this.demo) this.guide();
    p.showing = this.demo;
    const grip = (!!this.drag && !p.next && !p.result) || (this.demo && p.stageTime > 0.6);
    this.grip = clamp(this.grip + (grip ? 1 / 0.09 : -1 / 0.18) * dt);
    if (this.warning && p.age - this.warning.time > 0.85) this.warning = undefined;
  }
  draw(c: Brush, art: Art) {
    const p = this.game,
      t = p.stageTime,
      axis = p.stage.axis;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (axis === 'turn' && !p.result) {
      selection.forEach((q, i) => {
        const { x, y } = option(i);
        dot(c, '#0d2134e6', x, y, 39);
        arc(c, x, y, 39, i === p.cardIndex ? '#ffda79' : '#819ca188', i === p.cardIndex ? 3 : 1.5);
        art.draw(c, q.sprite, x, y + 56, 0.327);
      });
    }
    const both = axis === 'pair' || p.material;
    for (let i = 0; !p.result && i < (both ? 2 : 1); i++) {
      const d = this.handle(i),
        a = this.handle(i, p.range(i)[0]),
        b = this.handle(i, p.range(i)[1]);
      if (p.material) {
        art.draw(c, 'material-' + materials[materialOf(p.frame.pieces[i])], d.x, d.y, 0.85);
      } else if (axis === 'pair' || axis === 'turn') {
        const color = i ? '#96ecde' : '#ffda79';
        stroke(c, path([a, b], false), '#092035', 10);
        stroke(c, path([a, b], false), color, 2);
        if (axis === 'pair') for (const end of [a, b]) dot(c, color, end.x, end.y, 4);
        dot(c, '#102940', d.x, d.y, 25);
        arc(c, d.x, d.y, 25, color, 2);
        if (axis === 'turn') art.draw(c, 'turn', d.x, d.y, 0.48);
        else {
          c.save();
          c.translate(d.x, d.y);
          if (!i) dot(c, color, 0, 0, 12);
          else stroke(c, new Path2D('M-11 12V-1A11 11 0 0 1 11 -1V12'), color, 6);
          c.restore();
          const f = at(p.frame.pieces[i].d, p.frame.pieces[i].z);
          stroke(c, path([f, { x: d.x, y: d.y - 25 }], false), color, 1.6);
        }
      } else if (!p.result && !p.next) {
        const raise = axis === 'rise',
          offset = axis === 'object' ? 116 : axis === 'wall' ? 238 : 43;
        for (const [q, s] of [
          [a, -1],
          [b, 1],
        ] as const) {
          c.save();
          c.translate(q.x - (raise ? 92 : 0), q.y + (raise ? 0 : offset));
          if (raise) c.rotate(-Math.PI / 2);
          stroke(
            c,
            path(
              [
                { x: -s * 10, y: -10 },
                { x: 0, y: 0 },
                { x: -s * 10, y: 9 },
              ],
              false
            ),
            '#ffdf91cf',
            3
          );
          c.restore();
        }
      }
      if (!p.result && !p.next && (this.warning || p.idle >= 10 || (!this.drag && t < 1.3) || this.demo)) {
        const u = (p.age / 1.4) % 1;
        art.draw(c, 'pulse', d.x, d.y, 0.64 + 0.62 * ease(u), 0.64 + 0.62 * ease(u), 1 - u);
        if (!both && axis !== 'turn') art.draw(c, 'hold', d.x, d.y, 0.79, 0.79, 0.66);
      }
    }
    if (this.demo && this.demoHand) art.draw(c, 'hand', this.demoHand.x, this.demoHand.y, 1, 1, 0.83 * ease(t / 0.4));
    if (this.warning) {
      const index = this.drag?.index ?? 0;
      const d = this.handle(index);
      refusal(c, this.warning, p.age, d, axis === 'rise');
    }
    c.restore();
  }
}
