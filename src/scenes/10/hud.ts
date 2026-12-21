import { guidance } from '../../kit/guidance';
import { between, ease, type Point } from '../../sim/body';
import type { Film } from './film';
import type { Places } from './set';
import { type Hands, unit, clipSpot } from './hands';
import { order } from './meal';
import { briefs, type Brief } from './film';
import { sample } from './sample';
import { tags } from './tags';
import { fittings } from './rim';

const cream = '#fff9ce',
  golden = '#ffbf43',
  water = '#9af5ff';
const turn = 2 * Math.PI;
export function effects(root: HTMLElement, frame: (slot: number) => HTMLCanvasElement | undefined) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cookie-effects';
  root.append(canvas);
  const ink = canvas.getContext('2d')!;
  const guide = guidance(root, () => false);
  const names = tags(ink);

  function star(p: Point, r: number, tint = cream) {
    ink.save();
    ink.translate(p.x, p.y);
    ink.fillStyle = tint;
    ink.shadowColor = '#ffc343';
    ink.shadowBlur = r * 0.76;
    ink.beginPath();
    for (let i = 0; i < 4; i++) {
      ink.moveTo(0, -r);
      ink.quadraticCurveTo(0.06 * r, -0.06 * r, r, 0);
      ink.lineTo(0, 0);
      ink.closePath();
      ink.rotate(Math.PI / 2);
    }
    ink.fill();
    ink.restore();
  }
  function glow(p: Point, r: number, tint = '#ffd04f') {
    const paint = ink.createRadialGradient(p.x, p.y, 0.02, p.x, p.y, r);
    paint.addColorStop(0, tint + 'ed');
    paint.addColorStop(0.21, tint + '8a');
    paint.addColorStop(1, tint + '00');
    ink.fillStyle = paint;
    ink.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  function ring(p: Point, r: number, color = cream, w = 2) {
    ink.beginPath();
    ink.arc(p.x, p.y, r, 0, turn);
    ink.lineWidth = w;
    ink.strokeStyle = color;
    ink.stroke();
  }
  function sparks(p: Point, r: number, t: number, count: number, tint = cream) {
    if (t >= 1 || t < 0) return;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39;
      const d = r * (0.26 + 0.11 * (i % 5) + 0.37 * t);
      star(
        { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d - t * 12 },
        r * (0.05 + 0.055 * (i % 3)) * Math.sin(t * Math.PI),
        tint
      );
    }
  }
  const images = { gold: sample('gold'), water: sample('water') };
  function ticket(at: Point, b: Brief, size: number, selected = false, tilted = false) {
    ink.save();
    ink.translate(at.x, at.y);
    ink.rotate(tilted ? (b === 'gold' ? -0.59 : 0.61) : b === 'gold' ? -0.045 : 0.045);
    ink.scale(size, size);
    ink.fillStyle = '#232126';
    ink.shadowBlur = 5;
    ink.shadowOffsetY = 3;
    ink.shadowColor = '#0009';
    ink.beginPath();
    ink.roundRect(-39, -23, 78, 46, 4);
    ink.fill();
    ink.shadowBlur = ink.shadowOffsetY = 0;
    ink.drawImage(images[b], -36, -16, 72, 32);
    ink.fillStyle = selected ? cream : '#e1c7a3';
    for (let i = -3; i <= 3; i++) for (const y of [-21, 18]) ink.fillRect(i * 10 - 3, y, 6, 3);
    if (selected) {
      ink.strokeStyle = cream;
      ink.lineWidth = 2;
      ink.strokeRect(-40, -24, 80, 48);
    }
    ink.restore();
  }
  function placement(f: Film, q: Places, u: number) {
    const picked = f.moving;
    for (const [i, b] of briefs.entries()) {
      if (picked?.brief === b) continue;
      const anchor = clipSpot(f, q, b);
      if (!anchor) {
        ticket(q.film[i], b, u * 1.58, f.selected === b);
        continue;
      }
      const p = q.organs[order(f.pins[b]!)];
      const pin = between(p, anchor, 0.49);
      ink.save();
      ink.strokeStyle = '#d79949';
      ink.lineWidth = 4 * u;
      ink.beginPath();
      ink.moveTo(p.x, p.y);
      ink.lineTo(anchor.x, anchor.y);
      ink.stroke();
      ink.restore();
      ticket(anchor, b, Math.max(0.72, u * 0.96), b === f.selected, !!f.tilted[b]);
      ring(pin, 4.6 * u, b === 'gold' ? golden : water, 5 * u);
    }
    if (picked) ticket({ x: picked.at.x, y: picked.at.y - 22 * u }, picked.brief, u * 1.22, true);
  }
  // Keep the editor's original art off the negative and within reach of
  // the strip. The wing and the far end of the trail track the 3D set.
  function assignment(f: Film, q: Places, u: number) {
    const at = q.sample,
      age = f.pointAge;
    const shade = f.direction === 'gold' ? '#ffda60' : water;
    const cue = f.directing ? 1 - ease((age - 2.98) / 0.27) : 0;
    ink.save();
    ink.translate(at.x, at.y);
    ink.rotate(-0.036 + 0.048 * f.wobble('paper'));
    ink.scale(u, u);
    ink.shadowBlur = cue ? 17 : 6;
    ink.shadowOffsetY = 4;
    ink.shadowColor = cue ? shade : '#1a0f0be0';
    ink.fillStyle = cue ? shade : '#fae5b4';
    ink.beginPath();
    ink.roundRect(-152, -67, 304, 134, 9);
    ink.fill();
    ink.shadowBlur = ink.shadowOffsetY = 0;
    ink.drawImage(images[f.direction], -146, -61, 292, 122);
    const pin = { x: 0, y: -62 };
    ring(pin, 7, '#5e301e', 8);
    ring(pin, 5, '#dd8a37', 9);
    star({ x: -2, y: -65 }, 5);
    ink.restore();
    if (!cue) return;
    const organ = q.organs[order(f.wanted)];
    const edge = { x: at.x - 84 * u, y: at.y - 63 * u };
    const lift = ease((age - 0.72) / 0.52);
    // Lead the eye along one path at a time, clear of the red shutter.
    const trace = (a: Point, b: Point, t: number, opacity: number) => {
      if (opacity <= 0) return;
      ink.save();
      ink.globalAlpha = cue * opacity;
      ink.lineCap = 'round';
      ink.shadowColor = '#47271c';
      ink.shadowBlur = 3;
      ink.strokeStyle = shade;
      ink.lineWidth = 4 * u;
      ink.setLineDash([0.6 * u, 11 * u]);
      ink.lineDashOffset = -age * 28 * u;
      ink.beginPath();
      ink.moveTo(a.x, a.y);
      ink.lineTo(b.x, b.y);
      ink.stroke();
      const cursor = between(a, b, ease(t));
      glow(cursor, 22 * u, shade);
      star(cursor, 12 * u);
      ink.restore();
    };
    trace(q.wing, edge, (age - 0.13) / 0.64, ease(age / 0.22) * (1 - lift));
    trace(edge, organ, (age - 0.87) / 0.74, lift);
    ink.save();
    ink.globalAlpha = cue * lift;
    const r = (48 + 6 * Math.sin(age * 6.7)) * u;
    glow(organ, r * 1.45, shade);
    ring(organ, r, '#412417', 6 * u);
    ring(organ, r, shade, 3 * u);
    sparks(organ, 85 * u, (age - 1.41) / 0.84, 8, shade);
    ink.restore();
  }
  function gesture(f: Film, q: Places, u: number) {
    const m = f.food;
    const point = (p: Point, t: number, opacity = 1) =>
      guide.point(p, { x: p.x, y: p.y + 12 * u }, 0.5 - 0.5 * Math.cos(t * 7.5), opacity);
    if (f.waitingPrint && f.printReady && f.shot) {
      point(q.film[f.shot.slot ?? f.shot.number - 1], f.watched);
      return;
    }
    if (!f.play || f.grab || f.directing) return;
    const clap = { x: q.clap.x + 56 * u, y: q.clap.y - 48 * u };
    if (f.showClap) return point(clap, f.slateAge);
    if (m.inTransit) return;
    if (f.slate && m.ended) {
      if (f.stalled > 1.52) point(clap, f.stalled);
      return;
    }
    const since = f.cueAge;
    if (since < 0) return;
    const t = since % 3.2;
    const alpha = ease((since + 0.04) / 0.19);
    const tap = (p: Point) => point(p, since, alpha);
    const slide = (a: Point, b: Point) =>
      guide.point(a, b, ease((t - 0.22) / 1.56) * (1 - ease((t - 2.47) / 0.73)), alpha);
    if (f.slate && f.borrowed) return tap(clap);
    if (f.mode === 'plan') {
      const from = q.film[f.selected === 'water' ? 1 : 0];
      slide(from, { x: from.x, y: from.y - 105 * u });
      return;
    }
    if (f.lens !== m.part) return;
    const at = (x = 0, y = 0) => ({ x: q.glass.x + x * u, y: q.glass.y + y * u });
    if (f.shutterLit) return tap(q.shutter);
    switch (m.part) {
      case 'mouth':
        if (m.ready) slide(at(-28), q.throat);
        else tap(at());
        break;
      case 'gullet': {
        const y = Math.max(-126, ((m.inGlass * 8.424 - 4.267) * 160) / 9.9 - 37);
        slide(at(0, y), at(0, Math.min(116, y + 153)));
        break;
      }
      case 'stomach':
        if (m.stomach.smooth) slide(at(37, -11), q.outlet[1]);
        else {
          const a = 4.89 * since;
          guide.point(at(78 * Math.cos(a), 49 * Math.sin(a)), undefined, 0, alpha);
        }
        break;
      case 'small':
        if (m.pressing > m.small.count) return;
        if (f.bench && m.readyToPass) tap(q.exit);
        else if (!m.proof) slide(at(0, -68), at(0, 65));
        break;
      case 'large':
        if (m.movingDrop || m.back > 0.01) return;
        if (m.left) tap(q.pressure[m.pressing]);
        else if (f.bench) tap(q.exit);
        else if (m.soggy) {
          const last = q.pressure[m.pressing - 1];
          slide(last, { x: last.x - 57 * u, y: last.y });
        }
        break;
    }
  }

  // Lift the actual strip window (including any outtake stamp) over the
  // loupe. The journey on the puppet remains visible beside the print.
  function enlarge(f: Film, q: Places) {
    if (f.enlarged === undefined) return;
    const photo = frame(f.enlarged);
    if (!photo) return;
    const age = f.zoomAge;
    const lift = ease(age / 0.36);
    const at = between(q.film[f.enlarged], q.glass, lift);
    // Open the letterbox into the original square as it leaves the strip.
    const crop = ((photo.width - photo.height) / 2) * lift;
    const source = photo.width - 2 * crop;
    const end = Math.min(2.72 * q.radius, 1.7 * (innerWidth - q.glass.x), 1.58 * q.glass.y);
    const h = ((0.84 * q.radius * photo.height) / photo.width) * (1 - lift) + end * lift,
      w = (h * source) / photo.height;
    ink.save();
    ink.globalAlpha = 1 - ease((age - 1.89) / 0.34);
    ink.translate(at.x, at.y);
    ink.rotate(-0.045 * lift);
    const edge = w * 0.021;
    ink.shadowColor = '#150a06d9';
    ink.shadowBlur = w * 0.054;
    ink.shadowOffsetY = w * 0.032;
    ink.fillStyle = '#ffedc1';
    ink.fillRect(-w / 2 - edge, -h / 2 - edge, w + 2 * edge, h + 2 * edge);
    ink.shadowColor = 'transparent';
    ink.drawImage(photo, crop, 0, source, photo.height, -w / 2, -h / 2, w, h);
    ink.restore();
  }
  function strip(f: Film, q: Places, u: number) {
    let slot: number | undefined;
    if (f.filming) slot = f.slot;
    if (f.waitingPrint && f.shot && f.printReady) slot = f.shot.slot ?? f.shot.number - 1;
    if (slot === undefined) return;
    const at = q.film[slot];
    ink.save();
    ink.translate(at.x, at.y);
    ink.scale(u, u);
    if (f.filming && !f.shutterLit) {
      // Mark the selected slot without suggesting that a shot is ready.
      ink.fillStyle = '#d2b588';
      ink.fillRect(-16, -52, 32, 4);
      ink.restore();
      return;
    }
    ink.shadowBlur = 9;
    ink.shadowColor = '#ffb428';
    ink.strokeStyle = cream;
    ink.lineWidth = 3;
    ink.beginPath();
    ink.roundRect(-64, -44, 128, 88, 6);
    ink.stroke();
    if (f.filming) {
      const dx = 19 + 2 * Math.sin(f.time * 4);
      ink.beginPath();
      ink.roundRect(-dx * 1.19, -dx * 0.78, dx * 2.38, dx * 1.56, 3);
      ink.stroke();
      ring({ x: 0, y: 0 }, 8, golden, 3.7);
    }
    ink.restore();
  }
  function clear() {
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.clearRect(0, 0, canvas.width, canvas.height);
    guide.clear();
  }
  function draw(f: Film, h: Hands, q: Places) {
    clear();
    const w = innerWidth,
      d = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(innerHeight * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(innerHeight * d);
    }
    ink.setTransform(d, 0, 0, d, 0, 0);
    const u = unit(q),
      m = f.food,
      t = f.time;
    if (f.wind < 0.095) {
      const p = between(q.frame[1], q.frame[2], 0.5),
        r = q.lead;
      ink.save();
      ink.globalAlpha = 0.54;
      ink.lineCap = 'round';
      ink.strokeStyle = '#ffe59d';
      ink.lineWidth = Math.max(2, u * 2.38);
      ink.setLineDash([0.45 * u, 8 * u]);
      ink.lineDashOffset = -t * 12;
      ink.beginPath();
      ink.moveTo(p.x, p.y);
      ink.bezierCurveTo(p.x + 66 * u, p.y, r.x - 55 * u, r.y + 24 * u, r.x, r.y);
      ink.stroke();
      ink.restore();
    }
    if (f.sampleVisible) assignment(f, q, u);
    if (f.shutterLit) {
      const tick = 0.5 + 0.5 * Math.sin(t * 5.24);
      const a = { x: q.shutter.x + 45 * u, y: q.shutter.y - 46 * u };
      star(a, (10 + 7 * tick) * u);
      sparks(q.glass, q.radius * 0.91, m.spent / 0.91, 7);
      ring(q.shutter, u * (59 + tick * 2), '#fff2b5', Math.max(1.6, 2.66 * u));
    } else if (f.slate) {
      sparks(q.clap, q.radius * 0.58, f.age / 1.36, 10);
      star({ x: q.clap.x - 76 * u, y: q.clap.y - 83 * u }, u * (7 + 6 * Math.sin(t * 3.56)));
    }
    if (f.mode === 'toy' && f.watched > 3.7 && f.watched < 6.1 && !f.directing) {
      const age = f.watched - 3.7;
      star(
        { x: q.pin.x + 26 * u, y: q.pin.y - 29 * u },
        (10 - 5 * Math.cos(7 * age)) * u * ease(age / 0.18) * (1 - ease((age - 2.08) / 0.32))
      );
    }
    if (m.part === 'mouth' && m.eaten) sparks(q.mouth, 58 * u, (m.mouth.age - m.mouth.lastBite) / 0.41, 7, water);
    if (m.part === 'large' && m.spent < 0.61) sparks(q.lump, 42 * u, m.spent / 0.61, 6, water);
    if (m.ended) sparks(q.lump, 59 * u, m.since / 0.71, 8);
    if (f.time - f.lastNeed < 1.45) sparks(q.lump, 53 * u, (t - f.lastNeed) / 1.45, 6);
    if (f.deliveryAge > 0 && !m.onWayOut) {
      q.arrivals.forEach((at, i) => {
        const age = f.deliveryAge - 2.84 - i * 0.25;
        if (age < 0) return;
        glow(at, u * (22 + 5 * Math.sin(t * 5)));
        sparks(at, 54 * u, age / 1.5, 9);
      });
    }
    if (f.mode === 'plan') placement(f, q, u);
    if (f.missedSlide && f.shrug > 0.02) {
      const a = q.letters[f.missedSlide.brief === 'gold' ? 0 : 1];
      ticket({ x: a.x, y: a.y + u * (68 + 18 * f.shrug) }, f.missedSlide.brief, u * 1.45 * f.shrug, false, true);
    }
    if (h.pin && h.hand?.dragging) {
      const a = h.pin,
        r = 24 * u;
      ink.save();
      ink.translate(a.x, a.y);
      ink.rotate(-0.14);
      ink.fillStyle = '#ffd659';
      ink.fillRect(-r, -r, r * 2, r * 2);
      ink.fillStyle = '#352226';
      ink.font = '900 ' + r * 1.7 + 'px system-ui';
      ink.textAlign = 'center';
      ink.fillText('?', 0, 0.64 * r);
      ink.restore();
    }
    if (f.flash > 0.001) {
      const a = f.flash;
      ink.save();
      ink.globalAlpha = a;
      glow(q.flash, q.radius * 1.76, '#fff8cc');
      star(q.flash, q.radius * 0.81);
      ink.fillStyle = 'rgba(255,253,226,' + 0.46 * a + ')';
      ink.fillRect(0, 0, w, innerHeight);
      ink.restore();
    }
    strip(f, q, u);
    fittings(ink, f, q);
    const focus = f.wobble('focus', 1.05);
    if (focus > 0.03) ring(q.glass, q.radius * (0.97 + 0.055 * focus), 'rgba(255,231,149,' + focus + ')', 4 * u);
    names(f, q);
    enlarge(f, q);
    if (!h.pin) gesture(f, q, u);
  }
  return { draw, clear };
}
