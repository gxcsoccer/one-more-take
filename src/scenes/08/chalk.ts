import type { guidance } from '../../kit/guidance';
import { t } from '../../i18n';
import { bootOutline, slotOutline } from '../../sim/van/packing';
import { rotate, smooth, type Point } from '../../sim/van/geometry';
import type { Marks } from './hands';
import { dist, type Loading } from './load';

type Guide = ReturnType<typeof guidance>;
const butter = '#ffed9b',
  ink = '#512c16',
  coral = '#ff6740';
const tau = 2 * Math.PI;

// The arrow belongs to the boot. Both the hit test and the hand follow
// its projected heel so a camera move can't turn the cue into a tap.
export function arcPoint(a: Marks, progress: number) {
  const radius = dist(a.turn, a.red),
    theta = ((progress - 0.5) * Math.PI) / 2;
  return { x: a.red.x - radius * Math.cos(theta), y: a.red.y + radius * Math.sin(theta) };
}

export function chalk(layer: HTMLElement, c: Loading, guide: Guide) {
  const canvas = document.createElement('canvas');
  canvas.className = 'van-cues';
  canvas.ariaHidden = 'true';
  canvas.hidden = true;
  layer.prepend(canvas);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'van-exit';
  close.hidden = true;
  close.textContent = '×';
  close.ariaLabel = t('restart.back');
  close.onclick = () => {
    if (!c.reading || c.grip) return;
    const p = { x: close.offsetLeft, y: close.offsetTop };
    c.down('mark', p, p, 'outside');
    c.up();
    c.guide?.progress();
    close.hidden = true;
  };
  layer.appendChild(close);
  const k = canvas.getContext('2d')!;
  let unit = 1;
  let stroked = false;
  function line(width: number, color = butter) {
    stroked = true;
    k.lineWidth = width + Math.max(2, unit * 0.42);
    k.strokeStyle = ink;
    k.stroke();
    k.lineWidth = width;
    k.strokeStyle = color;
    k.stroke();
  }
  function dot(p: Point, r: number, fill: string, color = butter) {
    k.beginPath();
    k.arc(p.x, p.y, r, 0, tau);
    k.fillStyle = fill;
    k.fill();
    line(Math.max(1.5, unit * 0.32), color);
  }
  function arrow(p: Point, theta: number, color = butter) {
    k.save();
    k.translate(p.x, p.y);
    k.rotate(theta);
    k.beginPath();
    const size = unit * 1.77;
    k.moveTo(-size, -size);
    k.lineTo(0, 0);
    k.lineTo(-size, size);
    line(unit * 0.76, color);
    k.restore();
  }
  function outline(a: Marks, wrong: boolean, match: boolean) {
    const trace = (shape: Point[], angle: number, color: string) => {
      k.beginPath();
      for (const v of shape) {
        const q = rotate(v, angle);
        k.lineTo(a.slot.x + q.x * a.slotUnit.x, a.slot.y - q.y * a.slotUnit.y);
      }
      k.closePath();
      k.fillStyle = color + '32';
      k.fill();
      line(Math.max(2.6, unit * 0.47), color);
    };
    trace(slotOutline, 0, match ? '#95ffc1' : butter);
    if (wrong) {
      k.setLineDash([unit * 1.09, unit * 0.49]);
      trace(bootOutline, -Math.PI / 2, coral);
      k.setLineDash([]);
    }
  }
  function turn(a: Marks, held: number) {
    const origin = a.red;
    const radius = dist(a.turn, origin);
    const end = arcPoint(a, 1);
    k.beginPath();
    k.arc(origin.x, origin.y, radius, Math.PI * 1.25, Math.PI * 0.75, true);
    line(Math.max(4, unit * 0.7));
    arrow(end, Math.PI * 0.25);
    const knob = arcPoint(a, held);
    dot(knob, Math.max(16, unit * 2.55), '#eb981f', '#fff6ca');
    dot(knob, Math.max(5, unit * 0.84), '#fffbd0', '#ffc44e');
  }
  function drag(start: Point, end: Point, p: number) {
    const dx = end.x - start.x,
      dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len > unit * 3) {
      k.save();
      k.globalAlpha = 0.84;
      k.setLineDash([unit * 0.65, unit * 1.09]);
      k.beginPath();
      k.moveTo(start.x, start.y);
      k.lineTo(end.x, end.y);
      line(unit * 0.34);
      k.setLineDash([]);
      arrow(end, Math.atan2(dy, dx));
      k.restore();
    }
    guide.point(start, end, p);
  }
  function clear(paused: boolean) {
    const dpr = Math.min(devicePixelRatio, 2);
    const w = Math.round(innerWidth * dpr),
      h = Math.round(innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    k.setTransform(dpr, 0, 0, dpr, 0, 0);
    k.clearRect(0, 0, innerWidth, innerHeight);
    k.lineCap = 'round';
    k.lineJoin = 'round';
    if (paused) canvas.hidden = true;
    close.hidden = paused || !c.reading || c.eye < 0.5;
    if (!close.hidden) close.ariaLabel = t('restart.back');
  }
  function draw(a: Marks, u: number, touching: boolean) {
    unit = u;
    const first = c.lesson;
    const fail = c.feedback;
    if (fail && c.clock - fail.at < 3.41) dot(fail.where, u * 0.89, '#d73116', '#fff0c4');
    if (c.refusing) {
      guide.mark(a.tare, 'friend');
      const dest = c.shut
        ? a.door
        : c.boot
          ? a.slot
          : c.breeze
            ? c.breeze.bay
              ? a.low
              : a.tall
            : c.air !== 'table'
              ? a.bag
              : c.glass
                ? a.jug
                : c.pouring?.target === 0
                  ? a.tall
                  : a.low;
      guide.mark(dest, 'pipe', 1);
      return;
    }
    if (!first || c.shooting || first.shutting > 0) return;
    const role = first.role;
    const carried = c.held === 'red' && !!c.grip?.displaced;
    if (!c.boot && first.solid > 0.5) {
      const slot = c.grip?.hover === 'slot';
      const wrong = (role === 'turn' && slot) || first.mismatch;
      outline(a, wrong, slot && role === 'red');
      if (role === 'turn' && !carried && first.solid === 1 && !first.recoil) turn(a, c.grip?.rotation ?? 0);
    }
    // While the driver refills the glass, follow the water that
    // would not fit, then point to the mouth that can take it all.
    if (c.returning && first.overflow && a.brim && !touching) {
      const since = c.time - c.returned;
      const alpha = smooth((since - 1.35) / 0.39) * (1 - smooth((since - 5.03) / 0.44));
      if (alpha > 0) {
        const p = smooth((since - 2.23) / 1.63);
        const mouth = a.inlets[1];
        // Lift clear of both capacity plates before crossing the tanks.
        const x = a.brim.x + (mouth.x - a.brim.x) * p * p;
        const y = mouth.y + (a.brim.y - mouth.y) * (1 - p) ** 2;
        guide.point(a.brim, { x, y }, 1, alpha);
      }
      return;
    }
    if (c.moving || touching) return;
    const age = first.waiting;
    if (role === 'turn') {
      const phase = smooth(((age % 3.04) - 0.39) / 1.61);
      guide.point(a.turn, arcPoint(a, phase), 1);
      return;
    }
    if (role === 'red') return drag(a.red, a.slot, smooth(((age % 3.7) - 0.55) / 2.13));
    if (role === 'mark' && c.eye < 1) return;
    if (age < 0.57) return;
    const p = smooth((((age - 0.57) % 3.82) - 0.52) / 2.17);
    if (role === 'mark') {
      const line = a.lines[2];
      const from = {
        x: line.x - u * 6.1,
        y: Math.max(innerHeight * 0.29, Math.min(innerHeight * 0.59, line.y - u * 5)),
      };
      return drag(from, { x: from.x, y: from.y + u * 15 }, p);
    }
    if (role === 'jug') {
      if (c.read === undefined) guide.point(a.jug);
      else drag(a.jug, a.inlets[1], p);
    } else if (role === 'bag') drag(a.bag, a.shelf, p);
    else if (role === 'press') {
      const tip = { x: a.latch.x, y: a.press.y };
      drag(tip, { x: tip.x, y: tip.y + u * 7.24 }, p);
    } else if (role === 'slate' && c.ready) guide.point(a.slate);
  }
  function paint(a: Marks, u: number, touching: boolean) {
    stroked = false;
    draw(a, u, touching);
    // A software-rendered frame can keep the previous arrow after a
    // clear. Hide the layer itself whenever there is no chalk to show.
    if (canvas.hidden === stroked) canvas.hidden = !stroked;
  }
  return { clear, paint };
}
