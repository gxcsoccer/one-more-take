import type { Film } from './film';
import type { Places } from './set';
import { distance, type Point } from '../../sim/body';

// The working keys sit on the rim of the glass. Keep all five hit
// circles disjoint, even on the narrow side of a rotated tablet.
export const keyRadius = (radius: number) => Math.max(29, radius * 0.19);
export function keyPositions(centre: Point, radius: number) {
  const spread = Math.max(84, radius * 1.02);
  return Array.from({ length: 5 }, (_, i) => {
    const a = ((i - 2) * Math.PI) / 4;
    return { x: centre.x + spread * Math.sin(a), y: centre.y + spread * Math.cos(a) };
  });
}
export function keyAt(centres: Point[], radius: number, p: Point) {
  return centres.findIndex((c) => distance(p, c) <= keyRadius(radius));
}

const turn = 2 * Math.PI;

// Brass collars are fixed to the glass, not to the organ or to the
// negative. All five faces depress independently. An unfinished drop
// goes back into the parcel instead of lighting a completed ring.
export function fittings(c: CanvasRenderingContext2D, f: Film, q: Places) {
  const m = f.food;
  if (!f.play || f.lens !== m.part || m.inTransit || m.ended || f.borrowed) return;
  function collar(spot: Point, r: number, active: boolean, full: boolean, lost: boolean, transit: number) {
    const pulse = 0.5 + 0.5 * Math.sin(5.4 * f.time);
    c.save();
    c.translate(spot.x, spot.y);
    c.scale(r, r);
    const brass = c.createLinearGradient(0, -1, 0, 1);
    for (const [i, tint] of ['#ffdf80', '#a95c17', '#66320f', '#ffbf54', '#844217'].entries())
      brass.addColorStop(i / 4, tint);
    const face = c.createRadialGradient(-0.22, -0.53, 0.04, 0, 0, 0.92);
    face.addColorStop(0, full ? '#fffcd2' : active ? '#5af0e2' : lost ? '#77412f' : '#306465');
    face.addColorStop(1, full ? '#ffc136' : active ? '#056662' : lost ? '#3b1617' : '#092528');
    const disk = (r: number, color: CanvasGradient | string, y = 0) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(0, y, r, 0, turn);
      c.fill();
    };
    if (full || active) {
      c.shadowColor = full ? '#ffcd3a' : '#7affec';
      c.shadowBlur = r * (full ? 0.58 : 0.24 + 0.34 * pulse);
    }
    disk(1.04, '#391b0e', 0.09);
    c.shadowBlur = 0;
    disk(1, brass);
    disk(0.87, full ? '#fff4af' : '#24160e');
    disk(0.76, face, 0.08 * Math.sin(transit * Math.PI) - 0.045);
    c.lineWidth = 0.088;
    c.strokeStyle = full ? '#fff29a' : active ? '#b4fff3' : '#db9847';
    c.beginPath();
    c.arc(0, 0, 0.91, -Math.PI * 0.93, 0.19);
    c.stroke();
    if (transit > 0 && transit < 1) {
      c.strokeStyle = '#8cffff';
      c.lineWidth = 0.125;
      c.beginPath();
      c.arc(0, 0, 0.86, -Math.PI / 2, -Math.PI / 2 + transit * turn);
      c.stroke();
    }
    if (!full) {
      c.fillStyle = lost ? '#57cbef' : active ? '#e6ffff' : '#9ac9cc';
      c.beginPath();
      c.moveTo(0, -0.59);
      c.bezierCurveTo(-0.11, -0.35, -0.36, -0.12, -0.36, 0.11);
      c.bezierCurveTo(-0.36, 0.57, 0.36, 0.57, 0.36, 0.11);
      c.bezierCurveTo(0.36, -0.12, 0.11, -0.35, 0, -0.59);
      c.fill();
      disk(0.085, '#fff9', 0.07);
    }
    c.restore();
  }
  if (m.part === 'large') {
    q.pressure.forEach((p, i) => {
      const drop = m.large.particles[i];
      const full = !!drop.pass?.entered;
      collar(
        p,
        keyRadius(q.radius),
        i === m.pressing && !m.movingDrop,
        full,
        i < m.pressing && !drop.pass,
        m.transit(drop)
      );
    });
  }
  const mouth = m.part === 'mouth';
  if (!mouth && !(f.bench && (m.readyToPass || m.readyToWrap))) return;
  const spot = mouth ? q.throat : q.exit;
  const r = Math.max(13, q.radius * 0.128);
  const ready = !mouth || m.ready;
  const breath = ready ? 1 + 0.09 * Math.cos(6 * f.time) : 0.3;
  c.save();
  c.translate(spot.x, spot.y);
  c.rotate(mouth ? 0.21 : -0.17);
  c.beginPath();
  c.ellipse(0, 0, r * 0.87 * breath, r * 1.28, 0, 0, turn);
  c.fillStyle = '#4d1523';
  c.fill();
  c.lineWidth = r * 0.3;
  c.strokeStyle = ready ? '#ffce58' : '#9f6341';
  if (ready) {
    c.shadowBlur = r * 0.64;
    c.shadowColor = '#ffda6f';
  }
  c.stroke();
  c.restore();
}
