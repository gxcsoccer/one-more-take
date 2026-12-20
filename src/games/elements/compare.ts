import { type Sources, type Cups, type Mixing } from '../../sim/elements/compare';
import { clamp } from '../../sim/elements/lab';
import { arc, dot, glow, type Brush, type Art } from './art';
import { halo, liquidGlass, logger, number, probe, temperature } from './instruments';
import { ease } from './bench';

export function comparisons(art: Art) {
  const { draw } = art;
  const glass = liquidGlass(art);
  function sources(c: Brush, p: Sources) {
    const { blanket, stations } = p.level;
    const ice = p.ice;
    for (const [i, s] of stations.entries()) {
      const { x } = s;
      if (i !== 0) {
        c.save();
        const frame = c.createLinearGradient(0, 474, 0, 611);
        frame.addColorStop(0, '#466777');
        frame.addColorStop(1, '#112433');
        c.fillStyle = frame;
        for (const z of [-68, 57]) {
          c.fillRect(x + z, 476, 11, 139);
          c.fillStyle = '#6e879a';
          c.fillRect(x + z, 488, 2, 126);
          c.fillStyle = frame;
        }
        c.fillRect(x - 74, 479, 148, 11);
        c.fillStyle = '#163548';
        c.fillRect(x - 76, 611, 152, 5);
        c.restore();
      }
      if (i === 0 || i === 2) {
        c.save();
        c.fillStyle = '#bbe3dd8c';
        c.strokeStyle = '#f7ffff96';
        c.beginPath();
        c.roundRect(x - 76, 467, 152, 10, 4);
        c.fill();
        c.stroke();
        c.restore();
      }
      if (i === 1) {
        glow(c, x, 480, 120, '255,136,45', 0.53);
        draw(c, 'hot-plate', x, 482, 0.85);
      }
      if (i === 2) {
        draw(c, 'sun-patch', x, 481, 0.84, 1.11);
        glow(c, x, 498, 105, '253,227,137', 0.18);
      }
      if (i === 3) draw(c, 'mirror', x, 506, 0.92);
      if (p.station !== i || p.grip?.part === 'ice') halo(c, x, 399, 145, 143, p.contactIndex === i);
      if (p.tried.has(i)) dot(c, '#ffda82', x, 641, 5);
    }
    const held = p.grip?.part === 'cloth' && p.grip.lifted;
    const wrap = held ? p.grip!.point : blanket;
    if (p.wrapped || held) halo(c, blanket.x, blanket.y, 171, 91, p.wrapped);
    if (!held) draw(c, 'blanket', wrap.x, wrap.y, 0.83, 0.83, p.wrapped ? 0.29 : 1);

    const x = ice.x,
      base = ice.y + 68,
      left = x - 68,
      top = ice.y - 68;
    const edge = Array.from({ length: 16 }, (_, i) => p.interfaceAt(i));
    const line = () => {
      for (let i = 0; i < edge.length; i++) {
        c.lineTo(left + i * p.pitch, edge[i]);
        c.lineTo(left + (i + 1) * p.pitch, edge[i]);
      }
    };
    if (p.melted > 0) {
      c.save();
      c.beginPath();
      line();
      c.lineTo(x + 68, base);
      c.lineTo(left, base);
      c.closePath();
      const grad = c.createLinearGradient(0, Math.min(...edge), 0, base);
      grad.addColorStop(0, '#67e7fb');
      grad.addColorStop(0.34, '#35abdeef');
      grad.addColorStop(1, '#1463adde');
      c.fillStyle = grad;
      c.fill();
      c.strokeStyle = '#ccfbfc97';
      c.lineWidth = 2;
      c.stroke();
      draw(c, 'melt', x, base - 4, 0.54, 0.45 * Math.sqrt(p.melted));
      c.restore();
    }
    if (p.melted < 1) {
      c.save();
      c.beginPath();
      line();
      c.lineTo(x + 68, top);
      c.lineTo(left, top);
      c.closePath();
      c.clip();
      draw(c, 'ice', x, ice.y, 0.674);
      draw(c, 'ice-face', x, ice.y, 0.674);
      c.restore();
    }
    if (p.melted > 0 && p.melted < 1) {
      c.beginPath();
      line();
      c.strokeStyle = '#e4fffe';
      c.lineWidth = 2;
      c.stroke();
      for (const col of [2, 7, 13]) {
        const y = edge[col],
          depth = base - y;
        const k = (p.age + col * 0.13) % 0.7;
        const size = Math.min(0.31, depth * 0.065, (y - top) * 0.05) * ease(k / 0.18) * (1 - ease((k - 0.42) / 0.12));
        const dy = Math.min(depth * 0.85, 20) * clamp((k - 0.18) / 0.24) ** 2;
        draw(c, 'droplet', left + (col + 0.5) * p.pitch, y + dy, size);
      }
    }
    // The sample moves with this glass sleeve and never changes size.
    c.save();
    c.strokeStyle = '#d5faff8a';
    c.lineWidth = 2.1;
    c.beginPath();
    c.moveTo(left - 3, top + 5);
    c.lineTo(left - 3, base + 1);
    c.lineTo(x + 71, base + 1);
    c.lineTo(x + 71, top + 5);
    c.stroke();
    c.restore();
    if (p.wrapped) draw(c, 'blanket-wrap', x, ice.y, 0.704);
    if (held) draw(c, 'blanket', wrap.x, wrap.y, 0.83, 0.83, 0.84);
    if (p.station === -1 && !p.grip) draw(c, 'droplet', x - 104, ice.y + 11, 0.84);
  }
  function cups(c: Brush, p: Cups) {
    logger(c, art, p, 8, 32, p.level.mark);
    const [lo, hi] = p.level.mark;
    const y = (t: number) => 569 - clamp((t - 10) / 24) * 190;
    c.save();
    c.lineWidth = 2;
    c.strokeStyle = '#a6b7be';
    c.fillStyle = '#0d2033d9';
    c.beginPath();
    c.roundRect(489, 366, 46, 215, 18);
    c.fill();
    c.stroke();
    const top = y(hi),
      bottom = y(lo);
    c.fillStyle = '#a1ffc692';
    c.fillRect(489, top, 46, bottom - top);
    draw(c, 'target-band', 512, (top + bottom) / 2, 0.72, 1);
    number(c, 512, top - 23, hi, 19);
    number(c, 512, bottom + 23, lo, 19);
    c.restore();

    const metal = (i: number, x: number, y: number, scale = 1) => {
      const t = p.objectHeat(i);
      const heat = clamp((t - 24) / 62);
      if (heat > 0) glow(c, x, y, 163 * scale, '255,123,31', 0.48 * heat, 0.6);
      draw(c, p.level.items[i].id, x, y, scale);
      if (heat > 0.05) glow(c, x - 12, y, 93 * scale, '255,145,51', 0.7 * heat, 0.24);
    };
    for (const [j, q] of p.level.cups.entries()) {
      const { x } = q,
        dir = j === 0 ? 1 : -1;
      const t = p.water(j),
        i = p.slots[j];
      const fall = i === -1 ? 0 : clamp((p.age - p.dropped[j]) / 0.4);
      const mass = i === -1 ? 0 : p.level.items[i].w * p.level.items[i].h;
      if (i !== -1) metal(i, x, 356 + 176 * fall * fall, 0.91);
      const depth = 14 + (121 * (120 + mass * ease(fall))) / 220;
      glass(c, 'cup', x, 602, 1.72, depth, t, p.age, (b) => {
        if (i < 0) return;
        b.save();
        b.globalAlpha = 0.61 * ease((fall - 0.34) / 0.66);
        draw(b, p.level.items[i].id, 0, (356 + 176 * fall * fall - 602) / 1.72, 0.91 / 1.72);
        b.restore();
      });
      probe(c, art, { x: x + dir * 69, y: 551 }, t, dir * 0.35, 1.04);
      const color = j === 0 ? '#ffdc80' : '#6ee5fb';
      arc(c, x + dir * 119, 415, 41, color, 2);
      c.save();
      c.translate(512, y(t));
      c.scale(dir, 1);
      c.beginPath();
      c.moveTo(-31, 0);
      c.lineTo(-48, -9);
      c.lineTo(-48, 9);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = '#0c3049';
      c.lineWidth = 2;
      c.stroke();
      c.restore();
      if (p.grip?.lifted && i === -1) halo(c, x, 373, 196, 46, Math.abs(p.grip.point.x - x) < 124);
    }
    for (const [i, a] of p.level.items.entries()) {
      if (p.tried.has(i)) continue;
      const { x, y } = p.item(i);
      metal(i, x, y, 1.18);
      if (p.grip?.part !== i) probe(c, art, { x: x + (i ? 49 : -49), y: y - 5 }, a.temp, i ? 0.94 : -0.94, 0.88);
    }
  }
  function mixing(c: Brush, p: Mixing) {
    const { feeds, mark } = p.level;
    const open = p.active !== -1,
      gate = p.gate;
    const hot = p.water(0),
      cold = p.water(1);
    const base = 578,
      level = 146 * gate;
    const valve = (x: number, y: number, u: number) => {
      c.save();
      c.translate(x, y);
      if (u >= 1) draw(c, 'gate-open');
      else {
        c.rotate(-Math.PI * 0.5 * u);
        draw(c, 'gate');
      }
      c.restore();
    };
    logger(c, art, p, 6, 90, mark);
    for (const [i, feed] of feeds.entries()) {
      const { x, y } = feed.valve;
      const on = i === p.active;
      glass(c, 'tank', x, y, 0.565, on ? 139 * (1 - gate) : 139, feed.temp, p.age);
      probe(c, art, { x: x + 25, y: y - 34 }, feed.temp, 0.97, 0.69);
      if (on && gate < 1) {
        c.save();
        c.beginPath();
        c.moveTo(x, y + 20);
        c.bezierCurveTo(x, 310, 233, 280, 233, base - level + 3);
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(' + temperature(feed.temp) + ')';
        c.lineWidth = 14 * Math.sin(Math.PI * gate);
        c.stroke();
        c.restore();
      }
      if (on || p.grip?.part === i) glow(c, x, y, 67, '255,200,101', 0.58);
      valve(x, y, on ? gate : 0);
      if (p.tried.has(i)) dot(c, '#ffe188', x - 65, y + 19, 5);
    }
    const pulse = clamp(p.gap / 32);
    // The water bands meet the sluice precisely at the two ports.
    const pipe = c.createLinearGradient(358, 0, 495, 0);
    pipe.addColorStop(0, 'rgba(' + temperature(hot) + ')');
    pipe.addColorStop(1, 'rgba(' + temperature(cold) + ')');
    c.fillStyle = pipe;
    c.fillRect(open ? 358 : 427, 502, open ? 137 : 68, 28);
    draw(c, 'sluice', 426.5, 516);
    const lift = p.paused ? 0 : gate;
    const gateY = 516 - 10 * lift;
    valve(426.5, gateY, lift);
    for (const j of [0, 1]) {
      const x = 233 + 387 * j;
      const t = j ? cold : hot;
      glass(c, 'tank', x, base, 1, j ? 146 : level, t, p.age, (b) => {
        b.save();
        b.globalAlpha = pulse * lift;
        for (let k = 0; k < 8; k++) {
          const phase = (0.3 * p.age + k * 0.733) % 1;
          const xx = (j ? 1 : -1) * (253 * phase - 132);
          const yy = -63 - (k % 4) * 12 + Math.sin(phase * 8 + k) * 17;
          dot(b, '#d9fbff80', xx, yy, 2.4 + 1.8 * Math.sin(phase * Math.PI));
        }
        b.restore();
      });
      if (!j && !open) continue;
      probe(c, art, { x: x + (j ? 84 : -84), y: j ? 463 : Math.max(463, base - level * 0.82) }, t, j ? -0.39 : 0.39);
    }
    const cx = 887,
      by = 588;
    const depth = (t: number) => 23 + 242 * clamp(t / 60);
    const settled = open ? 1 - ease((p.gap - 0.1) / 12) : 0;
    glass(c, 'mix-cylinder', cx, by, 1, open ? depth(cold) : 0, cold, p.age);
    draw(c, 'target-band', cx, by - depth((mark[0] + mark[1]) / 2), 1.11, 0.66);
    number(c, cx, by - depth(mark[1]) - 28, mark[1], 22);
    number(c, cx, by - depth(mark[0]) + 26, mark[0], 22);
    if (settled) glow(c, cx, by - depth(cold), 93, '133,255,228', settled * 0.42, 0.4);
  }
  return { sources, cups, mixing };
}
