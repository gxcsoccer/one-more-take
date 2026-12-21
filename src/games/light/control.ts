import { arc, dot, type Brush } from '../../kit/sprites';
import { distance, type Point } from '../../sim/beam';
import { clamp, ease } from '../../sim/light/optics';
import { selection, materialOf, materials } from '../../sim/light/cards';
import { radius } from '../../sim/light/rail';
import { dt, type Trial } from '../../sim/light/trial';
import { at, path, stroke, type Art } from './art';
import { source } from './projector';
import { Guide, refusal } from './feedback';

type Drag = { start: Point; from: number; index: number; moved: boolean };
const option = (i: number) => ({ x: 105 + 146 * i, y: 639 });

export class Control extends Guide<Trial> {
  drag?: Drag;
  grip = 0;
  private lastTouch = -10;
  private motionAt = -10;
  get rays() {
    return this.drag || this.demo
      ? 1
      : 1 - ease((this.game.age - this.lastTouch) / (this.game.stage.axis === 'slide' ? 2.65 : 1));
  }
  handle(index = 0, t = this.game.material ? 0 : this.game.position(index)): Point {
    const p = this.game,
      axis = p.stage.axis;
    if (axis === 'material') {
      const q = p.frame.pieces[index],
        a = at(q.d, q.z);
      return { x: a.x, y: a.y + 48 };
    }
    const dx = p.travel * t;
    if (axis === 'slide') {
      const lamp = p.frame.lamp;
      const a = at(lamp.d, p.stage.range[0] + dx, lamp.h);
      return { x: a.x - 32, y: a.y + 12 };
    }
    if (axis === 'rise') return { x: 179, y: 551 - dx };
    if (axis === 'pair') return { x: 512 - p.travel / 2 + dx, y: index ? 639 : 494 };
    const start = axis === 'turn' ? 512 : axis === 'distance' ? 88 + 532 * index : 60;
    return { x: start + dx, y: 639 };
  }
  hit(q: Point) {
    const p = this.game,
      f = p.frame,
      axis = p.stage.axis,
      count = p.stage.second || p.material ? 2 : 1;
    const dist = Array.from({ length: count }, (_, i) => distance(q, this.handle(i)));
    const near = Math.min(...dist);
    if (near <= 63) return dist.indexOf(near);
    if (axis === 'pair')
      return dist.findIndex((_, i) => {
        const a = this.handle(i);
        return Math.abs(q.x - a.x) < 65 && q.y > a.y - 99 && q.y < a.y + 32;
      });
    if (axis === 'slide' || axis === 'lamp' || axis === 'rise') {
      const l = source(f.lamp),
        s = f.lamp.size ?? 1;
      return q.x > l.x - 110 * s - 31 && q.x < l.x + 29 * s + 35 && q.y > l.y - 58 * s - 39 && q.y < 615 ? 0 : -1;
    }
    const hits = f.pieces.map((m, i) => {
      const a = at(m.d, m.z),
        z = m.lift ?? 0;
      const w = axis === 'distance' ? 53 : axis === 'turn' ? 91 : p.material && i ? 80 : 56;
      if (Math.abs(a.x - q.x) > w || q.y > a.y + 18 || q.y < a.y - z - 250 * m.scale - 25) return Infinity;
      return distance(q, { x: a.x, y: a.y - z - 140 * m.scale });
    });
    if (Number.isFinite(Math.min(...hits))) return hits.indexOf(Math.min(...hits));
    if (axis === 'distance' && Math.abs(q.x - at(f.screen).x) < 170 && q.y >= 97 && q.y < 590) return 1;
    return -1;
  }
  private fixed(q: Point) {
    const p = this.game,
      f = p.frame,
      axis = p.stage.axis;
    if (axis === 'pair') {
      if (q.x >= 173 && q.x <= 851 && q.y >= 16 && q.y <= 389) return q;
      if (distance(q, { x: 512, y: 690 }) < 96) return { x: 512, y: 690 };
      return;
    }
    const light = source(f.lamp);
    if (!['lamp', 'rise', 'slide'].includes(axis) && distance(q, light) < 114) return light;
    const wall = at(f.screen);
    if (axis !== 'distance' && Math.abs(q.x - wall.x) < 170 && q.y >= wall.y - 418 && q.y <= wall.y + 35) return q;
    if (axis === 'lamp' || axis === 'slide' || axis === 'rise') {
      const m = f.pieces[0],
        foot = at(m.d, m.z);
      if (Math.abs(foot.x - q.x) < 53 && q.y < foot.y + 20 && q.y > foot.y - 240 * m.scale - 18)
        return at(m.d, m.z, 115 * m.scale);
    }
  }
  down(point: Point, unit = this.game.unit) {
    const p = this.game;
    if (p.locked || p.asking || this.drag) return false;
    p.unit = unit;
    this.touch();
    if (p.stage.axis === 'turn') {
      const i = selection.findIndex((_, j) => distance(point, option(j)) < 61);
      if (i >= 0) {
        if (i !== p.cardIndex) {
          p.begin();
          p.select(i);
        }
        this.cue('grip', 1.2);
        return true;
      }
    }
    const index = this.hit(point);
    if (index < 0) {
      this.refuse(point, false, this.fixed(point));
      return false;
    }
    this.lastTouch = p.age;
    this.drag = { start: point, from: p.material ? 0 : p.position(index), index, moved: false };
    this.cue('grip');
    return true;
  }
  move(point: Point) {
    const d = this.drag,
      p = this.game;
    if (!d || p.locked || p.asking) return;
    if (p.material) {
      if (distance(point, d.start) > 19) {
        d.moved = true;
        this.refuse(point);
      }
      return;
    }
    const rise = p.stage.axis === 'rise';
    const dx = rise ? d.start.y - point.y : point.x - d.start.x;
    const dy = rise ? point.x - d.start.x : point.y - d.start.y;
    if (!d.moved && Math.abs(dx) <= 2) {
      if (Math.abs(dy) > 32) this.refuse(point);
      return;
    }
    if (!d.moved) {
      p.begin();
      d.moved = true;
    }
    const t = d.from + dx / p.travel;
    if (Math.abs(p.position(d.index) - clamp(t)) > 1e-6) this.motionAt = p.age;
    p.move(t, d.index);
    if (Math.abs(clamp(t) - t) * p.travel > 5) this.refuse(point, true);
    else this.warning = undefined;
  }
  up(tapped = false) {
    const p = this.game,
      d = this.drag;
    if (!d) return;
    if (tapped && !p.next && !p.result && !d.moved) {
      if (p.material) {
        p.begin();
        p.cycle(d.index);
        this.cue('hop', 1 + 0.19 * materialOf(p.frame.pieces[d.index]));
      } else if (!this.warning) this.refuse(d.start);
    }
    // While held the grip follows the finger exactly. On a successful
    // release settle on the centre of the same 12 CSS px band.
    if (tapped && d.moved && !p.material && p.goalVisible && p.fits(d.index) && (p.stage.axis !== 'turn' || p.ready))
      p.move(p.destination(d.index), d.index);
    this.lastTouch = p.age;
    this.drag = undefined;
  }
  tick() {
    super.tick();
    if (this.drag) this.game.idle = 0;
    this.grip = clamp(this.grip + (this.drag && !this.game.next && !this.game.result ? 1 / 0.09 : -1 / 0.18) * dt);
  }
  private useful() {
    const p = this.game;
    if (p.material) return p.materialFits(0) ? 1 : 0;
    if (!p.stage.second) return 0;
    if (p.stage.axis === 'pair')
      return p.fits(0) ? 1 : p.fits(1) ? 0 : Number(Math.abs(p.offset(1)) > Math.abs(p.offset(0)));
    const prefer = Number(p.stage.ask.startsWith('screen'));
    if (!p.goalVisible) return prefer;
    const reachable = (i: number) => p.destination(i) >= 0 && p.destination(i) <= 1;
    return !reachable(prefer) && reachable(1 - prefer) ? 1 - prefer : prefer;
  }
  stalled(i: number) {
    const p = this.game,
      other = 1 - i;
    if (p.stage.axis !== 'distance' || p.ready || !p.started || p.active !== other || p.age - this.motionAt < 0.5)
      return false;
    const t = p.position(other),
      dest = p.destination(other);
    return (t < 0.01 && dest < 0) || (t > 0.99 && dest > 1);
  }
  draw(c: Brush, art: Art) {
    const p = this.game;
    if (p.result || p.setup) return;
    const axis = p.stage.axis;
    c.save();
    if (p.picked === undefined) c.globalAlpha *= 0.47;
    c.lineCap = c.lineJoin = 'round';
    if (axis === 'turn')
      selection.forEach((q, i) => {
        const { x, y } = option(i);
        dot(c, '#0d2134e6', x, y, 43);
        arc(c, x, y, 43, i === p.cardIndex ? '#ffda79' : '#819ca188', i === p.cardIndex ? 3 : 1.5);
        art.draw(c, q.sprite, x, y + 60, 0.35);
      });
    const count = p.stage.second || p.material ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const d = this.handle(i),
        color = i ? '#96ecde' : '#ffda79';
      if (p.material) {
        art.draw(c, 'material-' + materials[materialOf(p.frame.pieces[i])], d.x, d.y, 0.91);
      } else if (axis === 'slide') {
        c.save();
        c.translate(d.x, d.y);
        const arrows = new Path2D('M-7 -8L-15 0L-7 8M7 -8L15 0L7 8');
        stroke(c, arrows, '#122134', 9);
        stroke(c, arrows, color, 3.5);
        c.restore();
      } else {
        const a = this.handle(i, 0),
          b = this.handle(i, 1);
        const q = p.frame.pieces[i];
        const foot =
          axis === 'pair'
            ? { x: d.x, y: d.y - 28 }
            : axis === 'rise'
              ? source(p.frame.lamp)
              : axis === 'distance' && i
                ? at(p.frame.screen)
                : axis === 'lamp'
                  ? at(p.frame.lamp.d, p.frame.lamp.z)
                  : at(q.d, q.z);
        const line = path([foot, d], false);
        stroke(c, line, '#081521b5', 5);
        stroke(c, line, color + 'ad', 1.8);
        const track = path([a, b], false);
        stroke(c, track, '#091927', 14);
        stroke(c, track, '#466071', 8);
        stroke(c, track, '#0d202f', 4);
        for (const [j, end] of [a, b].entries()) {
          // The same mint dots as the observation strip connect each
          // effect to the end of its rail. Two controls work in pairs.
          const reverse = axis === 'rise' || (axis === 'distance' && !i);
          const sample = reverse ? 1 - j : j;
          const marked = axis !== 'pair' && p.observed[sample];
          dot(c, marked ? '#9df8df' : '#122637', end.x, end.y, 10);
          arc(c, end.x, end.y, 7, marked ? '#123646' : color, 2);
        }
        // The two ticks bracket exactly what the pointer can hit.
        // They sit clear of the grip, so a near miss remains legible.
        const dest = p.destination(i);
        if (
          p.goalVisible &&
          !p.ready &&
          dest >= 0 &&
          dest <= 1 &&
          Math.abs(p.offset(i)) * p.unit < 90 &&
          (axis !== 'turn' || p.cardIndex === p.prediction.key)
        ) {
          const a = this.handle(i, dest);
          const r = radius(p.unit);
          c.save();
          c.translate(a.x, a.y);
          if (axis === 'rise') c.rotate(-Math.PI / 2);
          c.translate(0, 38);
          for (const sign of [-1, 1]) {
            c.save();
            c.scale(sign, 1);
            c.translate(r, 0);
            const bracket = new Path2D('M-7 -7H0V7H-7');
            stroke(c, bracket, '#071829', 8);
            stroke(c, bracket, '#ffdf80', 3.5);
            c.restore();
          }
          c.restore();
        }
        dot(c, '#0d2234', d.x, d.y, 28);
        arc(c, d.x, d.y, 26, color, 2.8);
        c.save();
        c.translate(d.x, d.y);
        if (axis === 'turn') art.draw(c, 'turn', 0, 0, 0.51);
        else if (axis === 'pair' && !i) dot(c, color, 0, 0, 12);
        else if (axis === 'pair') stroke(c, new Path2D('M-11 12V-1A11 11 0 0 1 11 -1V12'), color, 6);
        else {
          if (axis === 'rise') c.rotate(Math.PI / 2);
          stroke(c, new Path2D('M-7 -8L-15 0L-7 8M7 -8L15 0L7 8'), color, 3);
        }
        c.restore();
      }
      if (
        !p.locked &&
        !p.asking &&
        (this.stalled(i) || (this.warning && !this.warning.edge) || (this.demo && this.useful() === i))
      ) {
        const u = (p.age / 1.4) % 1;
        art.draw(c, 'pulse', d.x, d.y, 0.64 + 0.62 * ease(u), 0.64 + 0.62 * ease(u), 1 - u);
      }
    }
    if (this.demo) {
      const i = this.useful();
      const pick = axis === 'turn' && p.cardIndex !== p.prediction.key;
      const a = pick ? option(p.prediction.key) : this.handle(i);
      const phase = ((p.idle - 6) % 4) / 1.9;
      const f = Math.sin(Math.PI * clamp(phase)) ** 2;
      const direction =
        axis === 'distance' && !p.goalVisible
          ? p.stage.ask.endsWith('left')
            ? -67
            : 67
          : pick || p.material
            ? 0
            : clamp(p.offset(i), -67, 67);
      const delta = direction * f;
      const k = pick || p.material ? 1 - 0.22 * f : 1;
      art.draw(
        c,
        'hand',
        a.x + (axis === 'rise' ? 0 : delta),
        axis === 'slide' ? this.handle(i, p.position(i) + delta / p.travel).y : a.y - (axis === 'rise' ? delta : 0),
        k,
        k,
        0.88 * ease(phase / 0.18) * ease((1 - phase) / 0.18)
      );
    }
    if (this.warning) {
      const d = this.warning.point;
      const i = this.drag?.index ?? (count === 2 && distance(d, this.handle(1)) < distance(d, this.handle(0)) ? 1 : 0);
      refusal(c, this.warning, p.age, this.handle(i), axis === 'rise');
    }
    c.restore();
  }
}
