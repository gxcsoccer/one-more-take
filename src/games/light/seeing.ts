import { arc, dot, glow, tau, type Brush } from '../../kit/sprites';
import { distance, type Point } from '../../sim/beam';
import { clamp, ease } from '../../sim/light/optics';
import { angle, restRadius, Sight, type Tool } from '../../sim/light/sight';
import { dt } from '../../sim/light/run';
import { path, stroke, type Art } from './art';
import { lamp } from './projector';
import type { Cue } from './control';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const blend = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
type Drag = { tool: Tool; start: Point; from: Point; moved: boolean };

export class SightControl {
  drag?: Drag;
  demo = true;
  warning?: { at: Point; t: number; edge: boolean };
  private step = 0;
  private ghost?: Point;
  private touch = 0;
  private hold = 0;
  constructor(
    readonly game: Sight,
    readonly cue: Cue
  ) {}
  private hit(tool: Tool, q: Point) {
    const p = this.game,
      a = p.handle(tool),
      dx = Math.abs(a.x - q.x),
      dy = Math.abs(a.y - q.y);
    if (tool === 'lamp') return distance(a, q) < 104;
    if (tool === 'gate') return dx < 207 * p.room.gate.scale && dy < 201 && (dy < 48 || dx > 67 * p.room.gate.scale);
    return dx < 61 && dy < p.room.shield!.h / 2 + 40;
  }
  private refuse(at: Point, edge = false) {
    if (!this.warning || this.game.age - this.warning.t > 0.55) this.cue('miss', 1.4);
    this.warning = { at, t: this.game.age, edge };
  }
  down(at: Point) {
    const p = this.game;
    if (p.result || p.next || this.drag) return;
    p.idle = 0;
    const tool = p.stage.tools.find((t) => this.hit(t, at));
    if (!tool) {
      this.refuse(at);
      return;
    }
    this.demo = p.showing = false;
    this.warning = undefined;
    this.drag = { tool, start: at, from: p.handle(tool), moved: false };
    this.cue('grip');
  }
  move(at: Point) {
    const d = this.drag,
      p = this.game;
    if (!d || p.next || p.result) return;
    if (!d.moved && distance(d.start, at) > 2) {
      p.moves++;
      p.started = true;
      d.moved = true;
    }
    const q = { x: d.from.x + at.x - d.start.x, y: d.from.y + at.y - d.start.y };
    if (d.tool === 'gate') q.y = d.from.y;
    if (d.tool === 'shield') q.x = d.from.x;
    const before = p.state;
    p.move(d.tool, q);
    if (distance(q, p.handle(d.tool)) > 5) this.refuse(at, true);
    else this.warning = undefined;
    if (!before.safe && p.state.safe) this.cue('wake', 1.22);
    else if (p.state.paths.some((s, i) => s.seen && !before.paths[i].seen)) this.cue('hop', 1.55);
  }
  up(tapped = false) {
    if (tapped && this.drag && !this.drag.moved) this.refuse(this.drag.start);
    this.drag = undefined;
  }
  tick() {
    const p = this.game;
    if (p.index !== this.step) {
      this.demo = true;
      this.step = p.index;
      this.warning = undefined;
    }
    if (this.drag) p.idle = 0;
    if (this.demo) {
      const t = p.stageTime,
        tools = p.stage.tools,
        finish = tools.length * 1.95 + 0.04;
      tools.forEach((tool, i) => {
        const { lamp, gate, shield } = p.stage.start;
        const a =
          tool === 'lamp'
            ? lamp
            : tool === 'gate'
              ? { x: gate.x, y: gate.y - 207 * gate.scale }
              : { x: shield!.x + shield!.w / 2, y: shield!.y + shield!.h / 2 };
        const u = t - i * 1.95,
          b = p.stage.demo[i],
          q = blend(a, b, ease((u - 0.6) / 1.36));
        p.move(tool, q);
        if (u >= 0) this.ghost = u < 0.6 && i ? blend(p.stage.demo[i - 1], q, ease(u / 0.6)) : q;
      });
      this.hold = clamp(t - finish);
      if (t >= finish + 1.22) {
        this.demo = false;
        this.ghost = undefined;
        p.resetDemo();
      }
    }
    p.showing = this.demo;
    this.touch = clamp(this.touch + dt * (this.drag?.tool === 'lamp' ? 1 / 0.09 : -1 / 0.18));
    if (this.warning && p.age - this.warning.t > 0.92) this.warning = undefined;
  }
  draw(c: Brush, art: Art) {
    const p = this.game,
      { room: r, state: s } = p,
      l = r.lamp;
    c.save();
    c.fillStyle = '#030e1c60';
    c.fillRect(-500, -800, 2300, 2450);
    const beam = path(s.beam);
    c.save();
    c.clip(beam);
    const light = c.createRadialGradient(l.x, l.y, 9, l.x, l.y, 942);
    for (const [d, color] of [
      [0, '#fff7beaf'],
      [0.24, '#ffda826e'],
      [0.65, '#ffd67636'],
      [1, '#ffda8200'],
    ] as const)
      light.addColorStop(d, color);
    c.fillStyle = light;
    c.fill(beam);
    if (!reduced.matches)
      for (let i = 0; i < 237; i++) {
        const x = (i * 173) % 1061,
          y = 69 + ((i * 103 + p.age * (3 + (i % 5))) % 659);
        dot(c, '#fff3b558', x, y, 0.36 + 0.24 * (i % 5));
      }
    c.restore();
    if (r.rest) {
      const { x, y } = r.rest;
      art.draw(c, 'rest', x, y, restRadius / 39);
      const color = s.safe ? '#94eae5' : '#ffa260';
      arc(c, x, y, 37, color, 2.6);
      if (!s.safe) {
        glow(c, x, y, 62, '255,128,54', 0.27);
        for (let j = 0; j < 8; j++) {
          const u = (j * tau) / 8;
          stroke(
            c,
            path(
              [42, 51].map((d) => ({ x: x + d * Math.cos(u), y: y + d * Math.sin(u) })),
              false
            ),
            color,
            2.6
          );
        }
      }
    }
    const { gate: g, eye } = r;
    art.draw(c, 'doorway', g.x, g.y, g.scale);
    if (r.shield) {
      const a = r.shield;
      art.draw(c, 'partition', a.x + a.w / 2, a.y + a.h + (2 * a.h) / 296, a.w / 52, a.h / 296);
    }
    // Dots move from the source to a diffuse reflector and from there to
    // the eye. Never animate a path from the eye out into the room.
    const ray = (a: Point, b: Point, color: string) => {
      const seg = path([a, b], false);
      stroke(c, seg, color + '36', 8);
      stroke(c, seg, color, 2.2);
      const span = distance(a, b);
      const u = reduced.matches ? 0.56 : (p.age * 0.62) % 1;
      for (let d = u * 90; d < span; d += 90) {
        const pos = blend(a, b, d / span);
        dot(c, '#fffeee', pos.x, pos.y, 2.7);
      }
      const pos = blend(a, b, 0.54);
      c.save();
      c.translate(pos.x, pos.y);
      c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      c.fillStyle = color;
      c.fill(
        path([
          { x: -7, y: -6 },
          { x: 5, y: 0 },
          { x: -7, y: 6 },
        ])
      );
      c.restore();
    };
    p.stage.targets.forEach((q, i) => {
      const v = s.paths[i];
      if (v.seen) {
        c.save();
        c.globalAlpha = ease(p.fade[i]);
        if (!v.self) ray(l, q, '#ffe478');
        ray(q, eye, '#9be5f0');
        c.restore();
      } else {
        const blocked = v.incoming ?? v.reflected;
        if (blocked) {
          const { x, y } = blocked,
            color = v.incoming ? '#ffcf68' : '#a2edff';
          glow(c, x, y, 35, '255,177,74', 0.42);
          arc(c, x, y, 8, color, 2.5);
          stroke(
            c,
            path(
              [
                { x: x - 5, y: y - 5 },
                { x: x + 5, y: y + 5 },
              ],
              false
            ),
            color,
            2.4
          );
        }
      }
    });
    p.stage.targets.forEach((q, i) => {
      const v = s.paths[i],
        a = q.kind === 'sphere' ? 0.76 : 0.62;
      const offset = q.kind === 'sphere' ? 0 : q.kind === 'bulb' ? 99 : q.kind === 'display' ? 80 : 65;
      const radius = q.kind === 'vessel' ? 48 : 52;
      if (v.lit) glow(c, q.x, q.y, 99, '255,223,115', v.self ? 0.49 : 0.36);
      c.save();
      c.globalAlpha = v.lit ? 1 : 0.46;
      art.draw(c, q.kind, q.x, q.y + offset * a, a);
      c.restore();
      c.save();
      if (!v.seen) c.setLineDash([6, 7]);
      arc(c, q.x, q.y, radius, v.seen ? '#a5fff2' : '#ffeeb2a9', 2);
      c.restore();
      if (v.lit && !v.self) art.draw(c, 'point', q.x, q.y, 0.7);
    });
    c.save();
    c.translate(l.x, l.y);
    c.rotate(angle(r));
    lamp(c, art, { x: 0, y: 0 }, this.touch, 0.61);
    c.restore();
    const { x, y } = eye;
    dot(c, '#091932db', x, y, 58);
    art.draw(c, s.all ? 'eye-sees' : 'eye', x, y, 0.89);
    s.paths.forEach((v, i) =>
      dot(c, v.seen ? '#9be5f0' : '#576774', x + 15 * (i - (s.paths.length - 1) / 2), y + 35, 4)
    );
    c.save();
    c.setLineDash([7, 6]);
    arc(c, x, y, 58, '#ffecc6a6', 2);
    c.restore();
    if (p.matched) arc(c, x, y, 58, '#ffe387', 5, clamp(this.demo ? this.hold : p.held));
    for (const tool of p.stage.tools) {
      const a = p.handle(tool);
      if (tool !== 'lamp') {
        c.save();
        c.translate(a.x, a.y);
        if (tool === 'shield') c.rotate(Math.PI / 2);
        dot(c, '#081e35d4', 0, 0, 23);
        arc(c, 0, 0, 23, '#ffdf8b', 1.6);
        for (const d of [-1, 1])
          stroke(
            c,
            path(
              [
                { x: 6 * d, y: -8 },
                { x: 14 * d, y: 0 },
                { x: 6 * d, y: 8 },
              ],
              false
            ),
            '#fff2bd',
            3
          );
        c.restore();
      }
      if (this.warning || p.idle >= 10 || p.stageTime < 1 || this.demo) {
        const u = (p.age / 1.45) % 1;
        art.draw(c, 'pulse', a.x, a.y, 0.7 + 0.8 * ease(u), 0.7 + 0.8 * ease(u), 1 - u);
      }
    }
    if (this.demo && this.ghost) art.draw(c, 'hand', this.ghost.x, this.ghost.y, 1, 1, 0.82 * ease(p.stageTime / 0.38));
    if (this.warning) {
      const { at: q, t, edge } = this.warning;
      c.globalAlpha = 1 - ease((p.age - t - 0.4) / 0.51);
      if (!edge) {
        const best = p.stage.tools.map((o) => p.handle(o)).sort((a, b) => distance(q, a) - distance(q, b))[0];
        c.setLineDash([5, 8]);
        stroke(c, path([q, best], false), '#fff5cd', 2);
        c.setLineDash([]);
      }
      const x = q.x,
        y = Math.max(26, q.y - 40);
      dot(c, '#2c2327e0', x, y, 16);
      arc(c, x, y, 16, '#ffbf84', 3);
      stroke(
        c,
        path(
          [
            { x: x - 8, y },
            { x: x + 8, y },
          ],
          false
        ),
        '#ffcf88',
        3
      );
    }
    c.restore();
  }
}
