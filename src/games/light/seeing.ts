import { arc, dot, glow, tau, type Brush } from '../../kit/sprites';
import { distance, type Point } from '../../sim/beam';
import { clamp, ease } from '../../sim/light/optics';
import { angle, gateRange, shutterRange, Sight, type Tool, type Rect } from '../../sim/light/sight';
import { dt } from '../../sim/light/run';
import { path, stroke, type Art } from './art';
import { lamp } from './projector';
import { Guide, reduced, refusal, shake } from './feedback';
import { flower } from './flower';
import { question } from './badges';

const blend = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
type Drag = { tool: Tool; start: Point; from: Point; moved: boolean };

function sourceMark(c: Brush, q: Point, rad: number) {
  glow(c, q.x, q.y, rad * 2, '255,194,69', 0.47);
  c.save();
  c.translate(q.x, q.y);
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12);
    stroke(
      c,
      path(
        [
          { x: rad, y: 0 },
          { x: rad + (i % 2 ? 8 : 13), y: 0 },
        ],
        false
      ),
      '#ffde85',
      3.4
    );
  }
  c.restore();
}

export class SightControl extends Guide<Sight> {
  drag?: Drag;
  private pressure = 0;
  // The four arrows sit on the actual foot of the rotated floor lamp.
  private grip(tool: Tool) {
    const p = this.game,
      a = p.handle(tool);
    if (tool !== 'lamp') return a;
    const k = angle(p.room),
      x = -40 * 0.61,
      y = 145 * 0.61;
    return { x: a.x + x * Math.cos(k) - y * Math.sin(k), y: a.y + x * Math.sin(k) + y * Math.cos(k) };
  }
  private hit(tool: Tool, q: Point) {
    const p = this.game,
      a = p.handle(tool),
      dx = Math.abs(a.x - q.x),
      dy = Math.abs(a.y - q.y);
    if (tool === 'lamp') return distance(a, q) < 98 || distance(this.grip('lamp'), q) < 59;
    if (tool === 'gate') return dx < 207 * p.room.gate.scale && dy < 211 && (dy < 48 || dx > 67 * p.room.gate.scale);
    return dx < 61 && dy < p.room.shield!.h / 2 + 40;
  }
  down(at: Point) {
    const p = this.game;
    if (p.locked || p.asking || this.drag) return false;
    this.touch();
    const tool = p.stage.tools.find((t) => this.hit(t, at));
    if (!tool) {
      this.refuse(at);
      return false;
    }
    this.drag = { tool, start: at, from: p.handle(tool), moved: false };
    this.cue('grip');
    return true;
  }
  move(at: Point) {
    const d = this.drag,
      p = this.game;
    if (!d || p.asking || p.locked) return;
    const displacement =
      d.tool === 'lamp'
        ? distance(d.start, at)
        : d.tool === 'shield'
          ? Math.abs(d.start.y - at.y)
          : Math.abs(d.start.x - at.x);
    if (!d.moved && displacement > 2) {
      p.begin();
      d.moved = true;
    }
    if (!d.moved) return;
    const q = { x: d.from.x + at.x - d.start.x, y: d.from.y + at.y - d.start.y };
    if (d.tool === 'gate') q.y = d.from.y;
    if (d.tool === 'shield') q.x = d.from.x;
    const before = p.state;
    p.move(d.tool, q);
    if (distance(q, p.handle(d.tool)) > 5) this.refuse(at, true);
    else if (displacement < 4 && distance(d.start, at) > 32) this.refuse(at);
    else this.warning = undefined;
    if (!before.safe && p.state.safe) this.cue('wake', 1.22);
    else if (p.state.paths.some((s, i) => s.seen && !before.paths[i].seen)) this.cue('hop', 1.55);
  }
  up(tapped = false) {
    if (tapped && this.drag && !this.drag.moved) this.refuse(this.drag.start);
    this.drag = undefined;
  }
  tick() {
    super.tick();
    if (this.drag) this.game.idle = 0;
    this.pressure = clamp(this.pressure + dt * (this.drag?.tool === 'lamp' ? 1 / 0.09 : -1 / 0.18));
  }
  draw(c: Brush, art: Art) {
    const p = this.game,
      { room: r, state: s } = p,
      l = r.lamp;
    c.save();
    c.fillStyle = '#030e1c60';
    c.fillRect(-500, -800, 2300, 2450);
    const beam = path(s.beam);
    const wobble = shake(this.warning, p.age);
    const near = (q: Point, radius: number) => (wobble && distance(q, this.warning!.point) < radius ? wobble : 0);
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

    const { gate: g, eye } = r;
    art.draw(c, 'doorway', g.x + near(p.handle('gate'), 220), g.y, g.scale);
    function partition(a: Rect, dx = 0) {
      art.draw(c, 'partition', a.x + a.w / 2 + dx, a.y + a.h + (2 * a.h) / 296, a.w / 52, a.h / 296);
    }
    if (r.baffle) partition(r.baffle);
    if (r.shield) {
      const a = r.shield;
      const handle = p.handle('shield');
      if (r.opening) partition({ x: a.x, y: 55, w: a.w, h: Math.max(0, a.y - r.opening - 55) });
      if (p.stage.tools.includes('shield')) {
        // The rail runs between the true limits of the shutter centre.
        const top = shutterRange(r)[0] + a.h / 2,
          bottom = shutterRange(r)[1] + a.h / 2;
        const track = path(
          [
            { x: handle.x, y: top },
            { x: handle.x, y: bottom },
          ],
          false
        );
        c.setLineDash([5, 6]);
        stroke(c, track, '#0f223477', 5);
        stroke(c, track, '#c4d4bc', 1.7);
        c.setLineDash([]);
        for (const y of [top, bottom]) {
          const cap = path(
            [
              { x: handle.x - 15, y },
              { x: handle.x + 15, y },
            ],
            false
          );
          stroke(c, cap, '#0d2339', 11);
          stroke(c, cap, '#dfb36b', 4);
        }
      }
      partition(a, near(handle, 80));
    }
    // Dots move from the source to a diffuse reflector and from there to
    // the eye. Never animate a path from the eye out into the room.
    const ray = (a: Point, b: Point, color: string) => {
      c.save();
      if (b !== eye) {
        const mask = new Path2D();
        mask.rect(-512, -900, 2400, 2600);
        mask.moveTo(eye.x + 69, eye.y);
        mask.arc(eye.x, eye.y, 69, 0, tau);
        c.clip(mask, 'evenodd');
      }
      const seg = path([a, b], false);
      stroke(c, seg, color + '36', 8);
      stroke(c, seg, color, 2.2);
      const span = distance(a, b);
      const u = reduced.matches ? 0.56 : (p.age * 0.62) % 1;
      for (let d = u * 90; d < span; d += 90) {
        const pos = blend(a, b, d / span);
        dot(c, '#fffeee', pos.x, pos.y, 2.7);
      }
      const pos = [0.5, 0.38, 0.62, 0.29, 0.71]
        .map((k) => blend(a, b, k))
        .find(
          (q) =>
            distance(eye, q) > 77 &&
            p.targets.every((t) => distance(t, q) > 62) &&
            (!r.flower || distance(q, r.flower) > 56)
        );
      if (!pos || span < 68) {
        c.restore();
        return;
      }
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
      c.restore();
    };
    const stops: (() => void)[] = [];
    const blocked = (a: Point, hit: Point, color: string) => {
      const { x, y } = hit;
      ray(a, hit, color);
      stops.push(() => {
        const back = reduced.matches ? 0 : Math.sin(Math.PI * ((p.age * 1.55) % 1));
        const rebound = blend(hit, a, back * Math.min(1, 34 / Math.max(distance(a, hit), 1)));
        glow(c, x, y, 41, '255,177,74', 0.53);
        dot(c, color, rebound.x, rebound.y, 5);
        dot(c, '#122b41', x, y, 13);
        arc(c, x, y, 14, color, 3);
        stroke(
          c,
          path(
            [
              { x: x - 8, y: y - 8 },
              { x: x + 8, y: y + 8 },
            ],
            false
          ),
          color,
          3.5
        );
      });
    };
    // During the prediction the outgoing path of just this subject is unknown.
    const unknown = p.picked === undefined ? p.targets.findIndex((q) => q.kind === p.stage.ask) : -1;
    const warm = '#ffde79',
      lilac = '#dec6ff';
    const colors = p.targets.map((q) => (q.kind === 'bulb' ? warm : q.kind === 'sphere' ? '#8df6cb' : '#8ddbff'));
    if (!s.lampStop) ray(l, eye, warm);
    else if (p.started) blocked(l, s.lampStop, warm);
    p.targets.forEach((q, i) => {
      const v = s.paths[i];
      if (v.lit && !v.self) ray(l, q, warm);
      if (i === unknown) return;
      if (v.seen) {
        c.save();
        c.globalAlpha *= ease(p.fade[i]);
        ray(q, eye, colors[i]);
        c.restore();
      } else if (v.incoming) blocked(l, v.incoming, warm);
      else if (v.lit && v.reflected) blocked(q, v.reflected, colors[i]);
    });
    if (r.flower && !s.safe) {
      if (s.flowerSeen) ray(r.flower, eye, lilac);
      else if (s.flowerStop) blocked(r.flower, s.flowerStop, lilac);
    }
    flower(c, p);
    p.targets.forEach((q, i) => {
      const v = s.paths[i],
        a = q.kind === 'sphere' ? 0.71 : q.kind === 'vessel' ? 0.52 : 0.62;
      const offset = q.kind === 'sphere' ? 0 : q.kind === 'bulb' ? 99 : 65;
      c.save();
      c.translate(near(q, 58), 0);
      if (v.self) sourceMark(c, q, 47);
      c.globalAlpha = v.self ? 1 : v.lit ? 0.64 : 0.36;
      art.draw(c, q.kind, q.x, q.y + offset * a, a);
      c.globalAlpha = 1;
      if (v.lit && !v.self) {
        // Only the face turned towards the source catches the light.
        c.save();
        const bearing = Math.atan2(l.y - q.y, l.x - q.x);
        c.translate(q.x, q.y);
        c.rotate(bearing);
        c.beginPath();
        c.rect(-5, -85, 100, 170);
        c.clip();
        c.rotate(-bearing);
        art.draw(c, q.kind, 0, offset * a, a);
        c.restore();
      }
      if (v.lit && !v.self) arc(c, q.x, q.y, q.kind === 'sphere' ? 44 : 41, colors[i], 1.9);
      if (i === unknown) {
        c.save();
        c.translate(q.x - 41, q.y - 36);
        dot(c, '#0d2436', 0, 0, 18);
        arc(c, 0, 0, 18, '#ffedb7', 2);
        question(c, '#fff1bd');
        c.restore();
      } else if (!v.self && !v.seen) {
        c.setLineDash([6, 7]);
        arc(c, q.x, q.y, q.kind === 'vessel' ? 48 : 52, '#ffeeb2a9', 2);
      }
      c.restore();
    });
    for (const mark of stops) mark();
    c.save();
    c.translate(l.x + near(l, 129), l.y);
    c.rotate(angle(r));
    sourceMark(c, { x: 0, y: 0 }, 39);
    lamp(c, art, { x: 0, y: 0 }, this.pressure, 0.61);
    c.restore();
    {
      const { x, y } = eye;
      c.save();
      c.translate(near(eye, 68), 0);
      dot(c, '#091932', x, y, 58);
      art.draw(c, s.all && unknown < 0 ? 'eye-sees' : 'eye', x, y, 0.89);
      const dots = [!s.lampStop, ...s.paths.map((v) => v.seen)];
      const tints = [warm, ...colors];
      if (r.flower) {
        dots.push(s.flowerSeen);
        tints.push(lilac);
      }
      dots.forEach((seen, i) => {
        if (i === unknown + 1 && unknown >= 0) {
          arc(c, x + 15 * (i - (dots.length - 1) / 2), y + 35, 5, '#fff1bd', 2);
          return;
        }
        dot(c, seen ? tints[i] : '#52687b', x + 15 * (i - (dots.length - 1) / 2), y + 35, 4.5);
      });
      c.save();
      c.setLineDash([7, 6]);
      arc(c, x, y, 58, '#ffecc6a6', 2);
      c.restore();
      if (p.matched) arc(c, x, y, 58, '#ffe387', 5, clamp(p.held));
      c.restore();
    }
    const useful =
      p.stage.tools.length === 1
        ? p.stage.tools[0]
        : !s.paths[0].seen || (!s.paths[1].seen && !s.paths[1].incoming)
          ? 'lamp'
          : 'shield';
    if (!p.result)
      for (const tool of p.stage.tools) {
        const a = this.grip(tool);
        if (tool === 'gate') {
          const [left, right] = gateRange;
          stroke(
            c,
            path(
              [
                { x: left, y: a.y },
                { x: right, y: a.y },
              ],
              false
            ),
            '#ffd77a80',
            2.4
          );
          for (const x of gateRange) dot(c, '#ffde96', x, a.y, 4);
        }
        c.save();
        if (p.picked === undefined) c.globalAlpha *= 0.44;
        c.translate(a.x, a.y);
        if (tool === 'shield') c.rotate(Math.PI / 2);
        dot(c, '#081e35ef', 0, 0, tool === 'lamp' ? 30 : 24);
        arc(c, 0, 0, tool === 'lamp' ? 30 : 24, '#ffdf8b', 2.1);
        for (let j = 0; j < (tool === 'lamp' ? 4 : 2); j++) {
          stroke(c, new Path2D(tool === 'lamp' ? 'M6 0H19M13 -5L19 0L13 5' : 'M7 -7L15 0L7 7'), '#fff2bd', 3);
          c.rotate(tool === 'lamp' ? Math.PI / 2 : Math.PI);
        }
        c.restore();
        if (!p.locked && !p.asking && (this.warning || (this.demo && tool === useful))) {
          const u = (p.age / 1.45) % 1;
          art.draw(c, 'pulse', a.x, a.y, 0.7 + 0.8 * ease(u), 0.7 + 0.8 * ease(u), 1 - u);
        }
        if (this.demo && tool === useful) {
          const t = ((p.idle - 6) % 4) / 1.9;
          const delta = Math.sin(Math.PI * clamp(t)) ** 2;
          const h = p.handle(tool);
          const dx = tool === 'shield' ? 0 : tool === 'gate' ? clamp(594 - h.x, -62, 62) : clamp(446 - h.x, -57, 57);
          const dy = tool === 'gate' ? 0 : tool === 'shield' ? clamp(580 - h.y, -65, 65) : clamp(505 - h.y, -55, 55);
          art.draw(c, 'hand', a.x + delta * dx, a.y + delta * dy, 1, 1, 0.85 * ease(t / 0.2) * ease((1 - t) / 0.25));
        }
      }
    if (this.warning) {
      const q = this.warning.point;
      const best =
        this.drag?.tool ??
        p.stage.tools.slice().sort((a, b) => distance(q, this.grip(a)) - distance(q, this.grip(b)))[0];
      refusal(c, this.warning, p.age, this.grip(best), best === 'shield');
    }
    c.restore();
  }
}
