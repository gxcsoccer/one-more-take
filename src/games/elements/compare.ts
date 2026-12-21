import { stands } from './sources';
import { measurement } from './measure';
import { type Mixing } from '../../sim/elements/compare';
import { clamp } from '../../sim/elements/lab';
import { arc, dot, glow, type Brush, type Art } from './art';
import { liquidGlass, degrees, number, temperature } from './instruments';

export function comparisons(art: Art) {
  const { draw } = art;
  const glass = liquidGlass(art);
  const sources = stands(art);
  function band(c: Brush, x: number, y: number, [lo, hi]: [number, number]) {
    c.save();
    c.fillStyle = '#122e3eef';
    c.beginPath();
    c.roundRect(x - 78, y - 17, 156, 35, 6);
    c.fill();
    draw(c, 'target-band', x, y, 1.14, 1.34);
    c.fillStyle = '#fff6be';
    c.font = 'bold 23px ui-rounded,system-ui';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillText(lo + '–' + hi + '°C', x, y + 1);
    c.restore();
  }

  const cups = measurement(art, glass);
  function mixing(c: Brush, p: Mixing) {
    const { feeds, tanks, mark, join } = p.level;
    const opening = p.opening;
    const left = tanks[0];
    const fill = p.depth(0),
      fresh = p.depth(1);
    function valve(x: number, y: number, u: number) {
      c.save();
      c.translate(x, y);
      if (u >= 1) draw(c, 'gate-open');
      else {
        c.rotate(-Math.PI * 0.5 * u);
        draw(c, 'gate');
      }
      c.restore();
    }
    for (const [i, feed] of feeds.entries()) {
      const { x, y } = feed.valve;
      const on = i === p.active;
      glass(c, 'tank', x, y, 0.565, 139 * (1 - p.taken[i] / p.capacity), feed.temp, p.age);
      degrees(c, x, y - 142, feed.temp);
      if (on) {
        c.save();
        c.beginPath();
        c.moveTo(x, y + 20);
        c.bezierCurveTo(x, 286, left.x, 268, left.x, 319);
        c.lineTo(left.x, left.y - 146 * fill + 4);
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(' + temperature(feed.temp) + ')';
        c.lineWidth = 10 + 11 * p.boost;
        c.stroke();
        c.restore();
      }
      if (on || p.grip?.part === i) glow(c, x, y, 67, '255,200,101', 0.58);

      valve(x, y, on ? 0.42 + 0.58 * p.boost : 0);
      if (i === 2) {
        const [left, save] = p.comparison;
        c.save();
        const markY = y - (139 * save) / p.capacity;
        c.strokeStyle = left >= save ? '#ffef96' : '#ff9372';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x - 72, markY);
        c.lineTo(x + 75, markY);
        c.stroke();
        draw(c, p.bonus ? 'star-full' : 'star-empty', x + 78, markY, 0.58);
        c.translate(x + 112, 162);
        c.fillStyle = '#102537e6';
        c.beginPath();
        c.roundRect(-12, -46, 211, 88, 19);
        c.fill();
        c.fillStyle = '#41556a';
        c.fillRect(4, 8, 174, 13);
        c.fillStyle = left >= save ? '#ffae5f' : '#ff7d66';
        c.fillRect(4, 8, (174 * left) / p.capacity, 13);
        c.fillStyle = '#fff6b8';
        c.fillRect(4 + (174 * save) / p.capacity, 3, 3, 23);
        draw(c, p.bonus ? 'star-full' : 'star-empty', 18, -18, 0.6);
        number(c, 104, -17, left, 23, '#ffdc94', ' ml');
        c.restore();
      }
    }
    const { x, y } = join,
      hot = p.water(0),
      cold = p.water(1);
    const flow = opening * clamp(p.gap / 16);
    c.save();
    if (fill > 0.44) {
      c.fillStyle = 'rgba(' + temperature(hot) + ')';
      c.fillRect(x - 69, y - 14, 69, 28);
    }
    if (fresh > 0.44) {
      c.fillStyle = 'rgba(' + temperature(cold) + ')';
      c.fillRect(x, y - 14, 69, 28);
    }
    if (flow) {
      for (const k of [-1, 1]) {
        for (let n = 0; n < 5; n++) {
          const t = (p.age * 0.84 + n * 0.2) % 1;
          dot(c, k < 0 ? '#aff2ff' : '#ffcc6e', x + k * 138 * (t - 0.5), y - k * 8, 4 * flow);
        }
      }
    }
    draw(c, 'sluice', x, y);
    if (p.canJoin && !p.joined && !p.finished && p.idle > 8 && !p.tried.has(-1)) {
      const pulse = (p.age * 1.18) % 1;
      glow(c, x, y, 62, '255,174,56', 0.52);
      arc(c, x, y, 39 + pulse * 23, 'rgba(255,228,122,' + (1 - pulse) + ')', 3.7);
    }
    valve(x, y, opening);
    c.restore();
    for (const [j, tank] of tanks.entries()) {
      const { x, y } = tank,
        dir = j ? 1 : -1;
      const t = j ? cold : hot;
      const depth = 146 * (j ? fresh : fill);
      if (p.draining && depth > 0) {
        c.save();
        c.strokeStyle = 'rgba(' + temperature(t) + ')';
        c.lineWidth = 19;
        c.beginPath();
        c.moveTo(x, y - 8);
        c.lineTo(x, 679);
        c.stroke();
        c.strokeStyle = '#efffff8a';
        c.lineWidth = 3;
        c.stroke();
        c.fillStyle = '#15273d';
        c.beginPath();
        c.ellipse(x, 681, 54, 12, 0, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = '#92b7c8';
        c.stroke();
        c.restore();
      }
      if (j && p.refill) {
        c.save();
        c.beginPath();
        c.moveTo(x + 230, 344);
        c.lineTo(x + 168, 344);
        c.lineWidth = 28;
        c.strokeStyle = '#163445';
        c.stroke();
        c.lineWidth = 19;
        c.strokeStyle = '#6698a8';
        c.stroke();
        c.strokeStyle = '#54bfee';
        c.lineWidth = 15;
        c.beginPath();
        c.moveTo(x + 168, 344);
        c.quadraticCurveTo(x + 79, 351, x + 79, y - depth + 4);
        c.stroke();
        c.strokeStyle = '#efffffc9';
        c.lineWidth = 3;
        c.stroke();
        c.restore();
      }
      glass(c, 'tank', x, y, 1, depth, t, p.age, (b) => {
        if (!flow) return;
        b.save();
        b.globalCompositeOperation = 'source-atop';
        b.scale(dir, 1);
        b.lineCap = 'round';
        b.translate(0, -75);
        // A warm upper current enters the right tank. The cold
        // return current enters the left one along the bottom.
        b.scale(1, dir);
        for (let k = 0; k < 3; k++) {
          const phase = p.age * 3.4 + 2.1 * k;
          b.beginPath();
          b.moveTo(-151, -22 + k * 9);
          b.bezierCurveTo(-26, -69 + 19 * Math.sin(phase), 90, -56, 92, 0);
          b.bezierCurveTo(96, 62, -47, 60, -46, 14 * Math.cos(phase));
          b.bezierCurveTo(-49, -32, 26, -38, 21, 17 * Math.sin(phase));
          b.strokeStyle = 'rgba(' + temperature(j ? p.incoming : p.level.cold) + ')';
          b.setLineDash([102, 124]);
          b.lineDashOffset = -111 * p.age + 75 * k;
          b.lineWidth = 18 - 3 * k;
          b.globalAlpha = 0.65 * flow;
          b.stroke();
        }
        b.globalAlpha = flow;
        for (let k = 0; k < 12; k++) {
          const a = p.age * 2.6 + k * 0.54,
            factor = 1 - 0.2 * (k % 3);
          dot(b, '#ecffffab', 105 * factor * Math.cos(a), 46 * factor * Math.sin(a), 2.5);
        }
        b.restore();
      });
      if (!j) {
        c.save();
        const line = y - (146 * p.minimum) / p.capacity;
        c.lineWidth = 3;
        c.strokeStyle = '#faedb8';
        c.beginPath();
        c.moveTo(x - 147, line);
        c.lineTo(x + 113, line);
        c.setLineDash([12, 6]);
        c.stroke();
        number(c, x - 190, line, p.minimum, 20, '#fff5c7', ' ml');
        c.restore();
      }
      const label = x + dir * 72;
      if (depth > 0) degrees(c, label, 342, t, 1);
      else {
        c.save();
        c.beginPath();
        c.roundRect(label - 47, 323, 94, 38, 19);
        c.fillStyle = '#0a2034eb';
        c.fill();
        c.fillStyle = '#a5c4d5';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '600 21px ui-rounded,system-ui';
        c.fillText('–°C', label, 342);
        c.restore();
      }
      if (!p.draining) {
        c.save();
        c.fillStyle = '#122736e6';
        c.beginPath();
        c.roundRect(x - 92, 603, 184, 42, 16);
        c.fill();
        number(c, x - 29, 624, p.amounts[j], 22, '#e1fbff', ' ml');
        c.fillStyle = '#4a727d';
        c.fillRect(x + 23, 617, 54, 12);
        c.fillStyle = '#8feaf9';
        c.fillRect(x + 23, 617, 54 * p.depth(j), 12);
        c.restore();
      }
    }
    band(c, 512, 342, mark);
    if (p.finished) {
      c.save();
      c.strokeStyle = p.inBand ? '#95ffc0' : '#ff9c76';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(407, 310, 210, 64, 20);
      c.stroke();
      c.restore();
    }
    if (p.amounts[0] && !p.draining && !p.won) {
      const q = p.drain;
      if (p.finished) glow(c, q.x, q.y, 80, '255,149,65', 0.6);
      draw(c, 'replay', q.x, q.y, 0.94);
    }
  }
  return { sources, cups, mixing };
}
