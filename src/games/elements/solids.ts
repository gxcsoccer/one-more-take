import { smooth } from '../../sim/elements/lab';
import { type Solids } from '../../sim/elements/solids';
import { pipeRim } from './instruments';
import { dot, glow, type Brush, type Art } from './art';

function outline(
  c: Brush,
  points: { x: number; y: number }[],
  x: number,
  y: number,
  scale: number,
  stroke: string,
  dash = false
) {
  c.save();
  c.translate(x, y);
  c.lineJoin = 'round';
  c.beginPath();
  for (const pt of points) c.lineTo(pt.x * scale, pt.y * scale);
  c.closePath();
  c.lineWidth = 6;
  c.strokeStyle = '#153346b3';
  c.stroke();
  if (dash) c.setLineDash([9, 5]);
  c.lineWidth = 3;
  c.strokeStyle = stroke;
  c.stroke();
  c.restore();
}
export function shapes(c: Brush, art: Art, p: Solids) {
  const { plate, blocks, slots } = p.level;
  const { draw } = art;
  for (const [i, b] of blocks.entries()) {
    const { x, y } = p.pipe(i);
    const ready = p.tried.has(i),
      u = p.squeeze(i);
    const r = p.pipeRadius;
    if (p.where[i] === -1 && !ready) glow(c, x, y, 82, '255,229,134', 0.35, 0.4);
    c.save();
    const g = c.createLinearGradient(x - r, 0, x + r, 0);
    g.addColorStop(0, '#468baabd');
    g.addColorStop(0.15, '#cffcffaf');
    g.addColorStop(0.7, '#70d7ec79');
    g.addColorStop(1, '#306789be');
    c.beginPath();
    c.roundRect(x - r - 3, y, r * 2 + 6, 36, [3, 3, 12, 12]);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = '#b8fffc';
    c.lineWidth = 2;
    c.stroke();
    pipeRim(c, x, y, r, u > 0.3);
    if (p.where[i] < 0) {
      for (const sign of [-1, 1]) {
        c.save();
        c.translate(x + sign * (92 - 12 * u), b.at.y + 15 * u);
        c.scale(sign, 1);
        c.beginPath();
        c.moveTo(5, -12);
        c.lineTo(-6, 0);
        c.lineTo(5, 12);
        c.lineWidth = 5;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.strokeStyle = ready ? '#e0fff8' : '#ffe599';
        c.stroke();
        c.restore();
      }
    }
    if (ready) {
      dot(c, '#1c6366', x, y + 21, 13);
      c.beginPath();
      c.moveTo(x - 7, y + 21);
      c.lineTo(x - 1, y + 26);
      c.lineTo(x + 8, y + 16);
      c.lineWidth = 3;
      c.strokeStyle = '#bffbc5';
      c.stroke();
    }
    if (u > 0.55) {
      for (const side of [-1, 1]) glow(c, x + side * r, y, 29, '255,168,55', u * 0.95);
    }
    c.restore();
  }
  // The top rail and springs sink in proportion to landed mass.
  const down = p.load;
  const floor = plate.y + (-54 + down * 28) * 1.56;
  if (down === 1) draw(c, 'plate-down', plate.x, plate.y, 1.56);
  else draw(c, 'plate', plate.x, plate.y, 1.56, ((54 - down * 28) * 1.56) / 54);
  c.save();
  c.fillStyle = '#f5af57';
  c.beginPath();
  c.roundRect(plate.x - 316, floor, 632, 11, 5);
  c.fill();
  c.fillStyle = '#ffe197';
  c.fillRect(plate.x - 308, floor, 616, 2);
  c.restore();
  c.save();
  c.beginPath();
  c.roundRect(182, 286, 660, 156, 29);
  c.fillStyle = '#0d364dd1';
  c.fill();
  c.strokeStyle = '#90e8de8a';
  c.lineWidth = 3;
  c.stroke();
  for (const x of [204, 820]) for (const y of [310, 418]) dot(c, '#74a8ab', x, y, 3.8);
  for (const [j, slot] of slots.entries()) {
    const { x, y } = slot.at;
    const i = p.where.indexOf(j);
    const over = p.hover === j;
    const good = over && (p.grip?.part === 'water' || p.match(Number(p.grip?.part), j));
    if (over || i >= 0) glow(c, x, y, 96, good || i >= 0 ? '114,244,174' : '255,120,59', 0.45);
    draw(c, 'gap-' + slot.id, x, y, 1.38, 1.38, i < 0 ? 1 : 0.4);
    if (i >= 0 && p.fall(i) === 1) dot(c, '#bff893', x, 431, 5);
    if (p.observedSites.has(j)) droplet(c, x + 23, 430, 8);
    if (p.grip?.part === 'water') outline(c, p.holes[j], x, y, p.scale, over ? '#81ffff' : '#a9fdffb8', !over);
  }
  c.restore();
  if (p.flowing) pour(c, p);
  const piece = (i: number) => {
    const q = p.position(i);
    if (p.grip?.part === i) glow(c, q.x, q.y, 116, '255,224,135', 0.38);
    const j = p.grip?.part === i ? p.hover : -1;
    const mismatch = j >= 0 && !p.match(i, j);
    c.save();
    c.translate(q.x, q.y);
    c.rotate(p.angle(i));
    draw(c, blocks[i].id, 0, 0, p.scale, p.scale, mismatch ? 0.64 : 1);
    const spring = p.gauge(i);
    if (spring > 0.01 || (p.fall(i) === 1 && !p.tried.has(i))) {
      // The jaws stop at the two fixed faces. Only the spring compresses.
      const half = p.width(i) * 0.5;
      c.save();
      c.globalAlpha *= Math.max(0.58, spring);
      for (const sign of [-1, 1]) {
        c.save();
        c.scale(sign, 1);
        c.translate(half + 4, 0);
        c.strokeStyle = '#123347';
        c.lineCap = c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(0, -20);
        c.lineTo(0, 20);
        const d = 31 - 14 * spring;
        c.moveTo(0, 0);
        for (let j = 1; j <= 5; j++) c.lineTo((j * d) / 6, j % 2 === 0 ? 6 : -6);
        c.lineTo(d, 0);
        c.moveTo(d, -11);
        c.lineTo(d, 11);
        c.lineWidth = 7;
        c.stroke();
        c.strokeStyle = spring > 0.05 ? '#adfbd9' : '#ffde87';
        c.lineWidth = 3;
        c.stroke();
        c.restore();
      }
      if (spring > 0.05) {
        const y = -Math.max(...p.pieces[i].map((q) => -q.y)) * p.scale - 12;
        c.strokeStyle = '#fff5bc';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-half, y);
        c.lineTo(half, y);
        for (const x of [-half, half]) {
          c.moveTo(x, y - 6);
          c.lineTo(x, y + 6);
        }
        c.stroke();
        c.font = 'bold 18px system-ui';
        c.textAlign = 'center';
        c.fillStyle = '#fff3bb';
        c.fillText('=', 0, y - 3);
      }
      c.restore();
    }
    c.restore();
    if (j >= 0) {
      const slot = slots[j].at;
      if (mismatch) outline(c, p.pieces[i], q.x, q.y, p.scale, '#ff927c');
      outline(c, p.holes[j], slot.x, slot.y, p.scale, mismatch ? '#ffeab3' : '#acffcc', mismatch);
    }
  };
  for (let i = 0; i < blocks.length; i++) if (p.grip?.part !== i) piece(i);
  if (typeof p.grip?.part === 'number') piece(p.grip.part);
  if (!p.flowing) {
    const q = p.water;
    const lift = p.grip?.part === 'water';
    if (lift || p.load === 1) glow(c, q.x, q.y, 89, '118,244,255', 0.65);
    droplet(c, q.x, q.y, lift ? 48 : 42);
  }
}

function droplet(c: Brush, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.beginPath();
  c.moveTo(0, -1.36);
  c.bezierCurveTo(0.17, -0.9, 0.9, -0.43, 0.9, 0.19);
  c.bezierCurveTo(0.9, 1.35, -0.9, 1.35, -0.9, 0.19);
  c.bezierCurveTo(-0.9, -0.43, -0.18, -0.9, 0, -1.36);
  const g = c.createRadialGradient(-0.36, -0.54, 0.1, 0, 0.26, 1.32);
  g.addColorStop(0, '#cbffff');
  g.addColorStop(0.38, '#62eff7');
  g.addColorStop(0.68, '#078edf');
  g.addColorStop(1, '#044ba8');
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = '#b9fcff';
  c.lineWidth = 0.064;
  c.stroke();
  dot(c, '#ffffffbd', -0.31, -0.17, 0.16);
  c.restore();
}
// The same water sample collects behind each aperture and drains to
// the side. The clip comes straight from the rigid fit test.
function pour(c: Brush, p: Solids) {
  const q = p.level.slots[p.outlet].at,
    t = p.phase;
  const { x, y } = q;
  const filled = smooth(t / 0.19) - smooth((t - 0.45) / 0.28);
  if (filled > 0) {
    c.save();
    c.beginPath();
    for (const a of p.holes[p.outlet]) c.lineTo(x + a.x * p.scale, y + a.y * p.scale);
    c.closePath();
    c.clip();
    const g = c.createLinearGradient(x, y - 65, x, y + 65);
    g.addColorStop(0, '#8ffbff');
    g.addColorStop(1, '#088ddd');
    c.fillStyle = g;
    c.fillRect(x - 78, y + 65 - 130 * filled, 156, 132 * filled);
    c.fillStyle = '#e4ffff';
    c.fillRect(x - 78, y + 65 - 130 * filled, 156, 4);
    c.restore();
  }
  if (t < 0.2) droplet(c, x, y - 43 + 50 * t, 42 * (1 - smooth(t / 0.2)));
  // A continuous stream follows the return pipe, behind the weights.
  const home = p.level.water;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y + 28);
  c.lineTo(x, 465);
  c.lineTo(home.x, 465);
  c.lineTo(home.x, home.y + 21);
  const length = 465 - y - 28 + home.x - x + 465 - home.y - 21;
  c.strokeStyle = '#173e4e77';
  c.lineWidth = 16;
  c.stroke();
  const a = length * smooth((t - 0.57) / 0.42),
    b = length * smooth((t - 0.31) / 0.48);
  if (b > a) {
    c.setLineDash([0, a, b - a, length + 1]);
    c.lineWidth = 10;
    c.strokeStyle = '#4de5ff';
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = '#e2feff';
    c.stroke();
  }
  c.restore();
  if (t > 0.76) droplet(c, home.x, home.y, 42 * smooth((t - 0.76) / 0.24));
}
