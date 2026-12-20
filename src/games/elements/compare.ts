import { type Sources, type Cups, type Mixing } from '../../sim/elements/compare';
import { smooth, clamp } from '../../sim/elements/lab';
import { arc, dot, glow, type Brush, type Art } from './art';
import { halo, liquidGlass, meter, number, probe, temperature } from './instruments';

export function comparisons(art: Art) {
  const { draw } = art;
  const glass = liquidGlass(art);
  function sample(c: Brush, p: Sources, j: number) {
    const ice = p.level.blocks[j],
      melted = p.melted[j];
    const on = p.started;
    const y = ice.y + 71;
    c.save();
    const shade = c.createLinearGradient(ice.x - 80, y, ice.x + 80, y);
    shade.addColorStop(0, '#163145');
    shade.addColorStop(0.36, '#56778a');
    shade.addColorStop(1, '#142939');
    for (const dx of [-58, 58]) {
      c.fillStyle = shade;
      c.fillRect(ice.x + dx - 7, y + 28, 14, 583 - y);
      c.fillStyle = '#91b9c755';
      c.fillRect(ice.x + dx - 5, y + 29, 3, 577 - y);
    }
    c.fillStyle = '#162e40';
    c.fillRect(ice.x - 82, 605, 164, 10);
    if (on) glow(c, ice.x, y, 140, '255,127,33', 0.48);
    draw(c, 'hot-plate', ice.x, y);
    if (!on) {
      c.beginPath();
      c.roundRect(ice.x - 100, y - 7, 200, 37, 10);
      c.fillStyle = '#183346d9';
      c.fill();
    }
    c.restore();
    const x = ice.x,
      base = ice.y + 68,
      left = x - 68,
      top = ice.y - 68;
    const edge = Array.from({ length: 16 }, (_, i) => p.interfaceAt(j, i));
    const line = () => {
      for (let i = 0; i < edge.length; i++) {
        c.lineTo(left + i * p.pitch, edge[i]);
        c.lineTo(left + (i + 1) * p.pitch, edge[i]);
      }
    };
    if (melted > 0) {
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
      draw(c, 'melt', x, base - 4, 0.54, 0.45 * Math.sqrt(melted));
      c.restore();
    }
    if (melted < 1) {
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
    if (melted > 0 && melted < 1) {
      c.beginPath();
      line();
      c.strokeStyle = '#e4fffe';
      c.lineWidth = 2;
      c.stroke();
      for (const col of [2, 7, 13]) {
        const y = edge[col],
          depth = base - y;
        const k = (p.age + col * 0.13) % 0.7;
        const size =
          Math.min(0.31, depth * 0.065, (y - top) * 0.05) * smooth(k / 0.18) * (1 - smooth((k - 0.42) / 0.12));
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
    if (j === p.wrapped) {
      if (p.foil) foil(c, x, ice.y, true);
      else draw(c, 'blanket-wrap', x, ice.y, 0.74);
    }
    if (!on) {
      const mat = p.mat(p.grip?.part === 'foil');
      const target =
        (p.grip?.part === 'cloth' || p.grip?.part === 'foil') &&
        Math.abs(mat.x - x) < 128 &&
        Math.abs(mat.y - ice.y) < 124;
      halo(c, x, ice.y, 174, 174, !!target);
    } else {
      // A pair of equal scales starts full and shows what is left in each sleeve.
      c.save();
      c.translate(x, 560);
      c.beginPath();
      c.roundRect(-73, -9, 146, 18, 8);
      c.fillStyle = '#112936dc';
      c.fill();
      c.beginPath();
      c.roundRect(-70, -6, 140 * (1 - melted), 12, 6);
      c.fillStyle = '#83e5ff';
      c.fill();
      c.fillStyle = '#fff4b9';
      c.fillRect(34, -10, 2, 20);
      draw(c, 'star-empty', 35, -19, 0.34);
      draw(c, 'ice', -92, 0, 0.14);
      c.restore();
    }
  }
  function foil(c: Brush, x: number, y: number, wrapped = false) {
    c.save();
    c.translate(x, y);
    const w = wrapped ? 88 : 96,
      h = wrapped ? 88 : 38;
    const shine = c.createLinearGradient(-w, -h, w, h);
    for (const [i, col] of ['#395875', '#eefbff', '#96acc2', '#e0f3ff', '#7797aa', '#b7d1e1', '#496881'].entries())
      shine.addColorStop(i / 6, col);
    c.fillStyle = shine;
    c.strokeStyle = '#284962';
    c.lineWidth = 2.3;
    const sheet = new Path2D();
    sheet.roundRect(-w, -h, w * 2, h * 2, wrapped ? 18 : 5);
    if (wrapped) sheet.roundRect(-69, -69, 138, 138, 8);
    c.fill(sheet, 'evenodd');
    c.stroke(sheet);
    c.save();
    c.clip(sheet, 'evenodd');
    for (let i = 0; i < 16; i++) {
      const a = i * 12 - 92;
      c.fillStyle = i % 2 ? '#24406424' : '#ffffff40';
      c.beginPath();
      c.moveTo(a - 16, -h);
      c.lineTo(a + 26, h);
      c.lineTo(a + 42, ((i % 3) - 1) * 38);
      c.fill();
    }
    c.restore();
    if (!wrapped) {
      c.fillStyle = shine;
      c.beginPath();
      c.roundRect(56, -h - 5, 40, 2 * h + 9, 11);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(76, h - 2, 18, 7, 0, 0, Math.PI * 2);
      c.fillStyle = '#29516b';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#ecf9ff';
      c.stroke();
      c.fillStyle = '#effbff';
      c.beginPath();
      c.roundRect(63, -h, 5, h * 2 - 13, 2);
      c.fill();
    }
    c.restore();
  }
  function sources(c: Brush, p: Sources) {
    sample(c, p, 0);
    sample(c, p, 1);
    if (!p.started) {
      for (const metal of p.grip?.part === 'cloth' ? [true, false] : [false, true]) {
        const q = p.mat(metal);
        if (p.grip?.part === (metal ? 'foil' : 'cloth')) glow(c, q.x, q.y, 134, '255,228,150', 0.32, 0.57);
        if (metal) foil(c, q.x, q.y);
        else draw(c, 'blanket', q.x, q.y);
      }
    }
  }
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

  function cups(c: Brush, p: Cups) {
    const metal = (i: number, x: number, y: number, scale: number) => {
      const t = p.objectHeat(i),
        heat = clamp((t - 24) / 62);
      if (heat > 0) glow(c, x, y, 136 * scale, '255,118,23', 0.56 * heat, 0.62);
      draw(c, p.level.items[i].id, x, y, scale);
      if (heat > 0.05) glow(c, x - 12, y, 92 * scale, '255,145,51', 0.65 * heat, 0.24);
    };
    const size = (i: number) => {
      const a = p.level.items[i];
      return a.id === 'nail' ? 1 : Math.sqrt((a.w * a.h) / 84);
    };
    const ready = p.ready;
    for (const [j, { x, y }] of p.level.cups.entries()) {
      const t = p.water(j),
        i = p.slots[j];
      const fall = i === -1 ? 0 : clamp((p.age - p.dropped[j]) / 0.4);
      const mass = i === -1 ? 0 : p.level.items[i].w * p.level.items[i].h;
      if (ready) {
        const selected = p.chosen === j;
        const pulse = 0.5 + 0.5 * Math.sin(p.age * 4.5);
        const color = selected ? (p.won ? '#95ffc0' : '#ff926d') : '#ffec9d';
        glow(
          c,
          x,
          y + 3,
          167,
          selected ? (p.won ? '121,255,164' : '255,78,58') : '255,201,68',
          selected ? 0.62 : 0.1 + 0.15 * pulse
        );
        if (!p.won || selected) {
          c.save();
          c.lineWidth = selected ? 5 : 2.8;
          if (!selected) c.setLineDash([12, 8]);
          c.strokeStyle = color;
          c.beginPath();
          c.roundRect(x - 118, 373, 236, 248, 27);
          c.stroke();
          c.restore();
        }
      }
      const fallY = 356 + 189 * fall * fall;
      if (i !== -1) {
        metal(i, x, fallY, 0.98 * size(i));
        if (p.tried.has(j)) {
          // Keep each starting temperature with its own destination,
          // even if the child swapped the cups.
          c.save();
          c.globalAlpha = smooth(fall);
          dot(c, '#122e3ec9', x - 38, 331, 37);
          number(c, x - 38, 330, p.level.items[i].temp, 22, '#ffca85', '°C');
          c.fillStyle = '#ffd392';
          c.beginPath();
          c.moveTo(x - 47, 373);
          c.lineTo(x - 29, 373);
          c.lineTo(x - 38, 383);
          c.fill();
          c.restore();
        }
      }
      const depth = 14 + (121 * (120 + mass * smooth(fall))) / 220;
      glass(c, 'cup', x, 601, 1.5, depth, t, p.age, (b) => {
        if (i < 0) return;
        b.save();
        b.globalAlpha = 0.62 * smooth((fall - 0.34) / 0.66);
        draw(b, p.level.items[i].id, 0, (fallY - 601) / 1.5, (0.98 * size(i)) / 1.5);
        b.restore();
      });
      meter(c, art, p, p.meter(j), t, 0.21, 1.07);
      if (p.grip?.lifted && i === -1) halo(c, x, 390, 196, 46, Math.abs(p.grip.point.x - x) < 124);
    }
    for (const [i, a] of p.level.items.entries()) {
      if (p.tried.has(i)) continue;
      const { x, y } = p.item(i);
      const lifting = p.grip?.part === i;
      if (!lifting) probe(c, art, { x: x + 15, y: y - 6 }, a.temp, 0.86, 0.91);
      metal(i, x, y, 1.18 * size(i));
    }
    band(c, 512, 674, p.level.mark);
  }
  function mixing(c: Brush, p: Mixing) {
    const { feeds, tanks, mark, join } = p.level;
    const opening = p.opening;
    const pour = p.pour;
    const left = tanks[0];
    const draining = p.draining;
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
      const on = i === p.active && draining === 0;
      glass(c, 'tank', x, y, 0.565, on ? 139 * (1 - pour) : 139, feed.temp, p.age);
      probe(c, art, { x: x + 23, y: y - 26 }, feed.temp, 1.03, 0.88);
      if (on && pour > 0 && pour < 1) {
        c.save();
        c.beginPath();
        c.moveTo(x, y + 20);
        c.bezierCurveTo(x, 328, left.x, 284, left.x, left.y - 146 * fill + 3);
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(' + temperature(feed.temp) + ')';
        c.lineWidth = 19 * Math.sin(Math.PI * pour) ** 0.42;
        c.stroke();
        c.restore();
      }
      if (on || p.grip?.part === i) glow(c, x, y, 67, '255,200,101', 0.58);
      if (!on && p.finished && !p.inBand) arc(c, x, y, 42 + 3 * Math.sin(p.age * 5), '#ffeb92', 3);
      valve(x, y, on ? clamp(pour * 4) : 0);
      if (p.tried.has(i)) dot(c, '#ffe188', x - 65, y + 19, 5);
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
    if (!p.joined && pour === 1) {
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
          b.strokeStyle = 'rgba(' + temperature(j ? feeds[p.active].temp : p.level.cold) + ')';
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
      if (depth < 100 || draining) continue;
      meter(c, art, p, p.meter(j), t, dir * 0.34, 1.11);
    }
    // Put the requested interval directly against the receiving dial.
    const center = p.meter(1).x;
    c.save();
    c.fillStyle = '#ffe67a';
    c.fillRect(center - 82, 351, 29, 6);
    c.restore();
    band(c, center - 154, 354, mark);
    if (p.finished) {
      arc(c, center, 354, 57, p.inBand ? '#95ffc0' : '#ff9c76', 4);
    }
  }
  return { sources, cups, mixing };
}
