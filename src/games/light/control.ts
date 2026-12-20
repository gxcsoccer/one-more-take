import { arc, dot, type Brush } from '../../kit/sprites';
import { distance, type Point } from '../../sim/beam';
import { clamp, ease } from '../../sim/light/optics';
import { selection, materialOf, materials } from '../../sim/light/cards';
import { travel } from '../../sim/light/rail';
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
  get rays() {
    return this.drag || this.demo
      ? 1
      : 1 - ease((this.game.age - this.lastTouch) / (this.game.level.id === 1 ? 2.65 : 1));
  }
  handle(index = 0, t = this.game.material ? 0 : this.game.position(index)): Point {
    const p = this.game,
      axis = p.stage.axis;
    if (axis === 'material') {
      const q = p.frame.pieces[index],
        a = at(q.d, q.z);
      return { x: a.x, y: a.y + 48 };
    }
    if (axis === 'rise') return { x: 239, y: 592 - travel * t };
    const start = axis === 'turn' ? 512 : p.stage.second ? 40 + 544 * index : axis === 'slide' ? 51 : 120;
    return { x: start + travel * t, y: 639 };
  }
  hit(q: Point) {
    const p = this.game,
      f = p.frame,
      axis = p.stage.axis,
      count = p.stage.second || p.material ? 2 : 1;
    const dist = Array.from({ length: count }, (_, i) => distance(q, this.handle(i)));
    const near = Math.min(...dist);
    if (near <= 63) return dist.indexOf(near);
    if (axis === 'distance' && Math.abs(q.x - at(f.screen).x) < 170 && q.y >= 97 && q.y < 590) return 1;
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
    return Number.isFinite(Math.min(...hits)) ? hits.indexOf(Math.min(...hits)) : -1;
  }
  down(point: Point) {
    const p = this.game;
    if (p.result || p.next || this.drag) return false;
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
      this.refuse(point);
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
    if (!d || p.next || p.result) return;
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
    const t = d.from + dx / travel;
    p.move(t, d.index);
    if (Math.abs(clamp(t) - t) * travel > 5) this.refuse(point, true);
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
    this.lastTouch = p.age;
    this.drag = undefined;
  }
  tick() {
    super.tick();
    if (this.drag) this.game.idle = 0;
    this.grip = clamp(this.grip + (this.drag && !this.game.next && !this.game.result ? 1 / 0.09 : -1 / 0.18) * dt);
  }
  draw(c: Brush, art: Art) {
    const p = this.game;
    if (p.result) return;
    const t = p.stageTime,
      axis = p.stage.axis;
    c.save();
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
      } else {
        const a = this.handle(i, 0),
          b = this.handle(i, 1);
        const q = p.frame.pieces[i];
        const foot =
          axis === 'rise'
            ? source(p.frame.lamp)
            : axis === 'distance' && i
              ? at(p.frame.screen)
              : axis === 'slide' || axis === 'lamp'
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
          const reverse = axis === 'rise' || ((axis === 'pair' || axis === 'distance') && !i);
          const sample = reverse ? 1 - j : j;
          const marked = p.started && p.observed[sample];
          dot(c, marked ? '#9df8df' : '#122637', end.x, end.y, 10);
          arc(c, end.x, end.y, 7, marked ? '#123646' : color, 2);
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
      if (!p.next && (this.warning || p.idle >= 8 || (!this.drag && t < 1.3) || this.demo)) {
        const u = (p.age / 1.4) % 1;
        art.draw(c, 'pulse', d.x, d.y, 0.64 + 0.62 * ease(u), 0.64 + 0.62 * ease(u), 1 - u);
      }
    }
    if (this.demo) {
      // The hand shows the direction of travel without ever writing to
      // the lamp, a card, its material, or the shadow simulation.
      const i = count === 2 && t > 1.4 ? 1 : 0,
        q = this.handle(i);
      const phase = count === 2 ? t % 1.4 : t * 0.5;
      const n = p.material ? 0 : Math.sin((Math.PI * phase) / 1.4) ** 2 * (p.position(i) > 0.5 ? -65 : 65);
      const k = p.material ? 1 - 0.24 * Math.sin((Math.PI * phase) / 1.4) : 1;
      art.draw(
        c,
        'hand',
        q.x + (axis === 'rise' ? 0 : n),
        q.y - (axis === 'rise' ? n : 0),
        k,
        k,
        0.83 * ease(t / 0.24) * ease((2.75 - t) / 0.35)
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
