import type { Sources } from '../../sim/elements/compare';
import { dot, arc, glow, tau, type Brush, type Art } from './art';
import { degrees, halo, number } from './instruments';

export function sun(c: Brush, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.lineWidth = r * 0.13;
  c.lineCap = 'round';
  c.strokeStyle = '#ffda66';
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12);
    c.beginPath();
    c.moveTo(r * 0.74, 0);
    c.lineTo(r, 0);
    c.stroke();
  }
  const g = c.createRadialGradient(-0.18 * r, -0.2 * r, r * 0.12, 0, 0, 0.65 * r);
  g.addColorStop(0, '#fffab0');
  g.addColorStop(0.65, '#ffce38');
  g.addColorStop(1, '#ff8a28');
  c.beginPath();
  c.arc(0, 0, r * 0.6, 0, tau);
  c.fillStyle = g;
  c.fill();
  c.restore();
}

// The sun experiment offers a clear cover and an opaque shade.
// Both have the same frame, while only one casts a broad shadow.
export function canopy(c: Brush, x: number, y: number, clear: boolean, scale = 1) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const path = new Path2D();
  path.moveTo(-104, 6);
  path.quadraticCurveTo(-87, -34, 0, -39);
  path.quadraticCurveTo(87, -34, 104, 6);
  for (let i = 4; i >= -3; i--) {
    const a = (i - 1) * 26;
    path.quadraticCurveTo(a + 13, 24, a, 6);
  }
  path.closePath();
  const g = c.createLinearGradient(0, -39, 0, 16);
  g.addColorStop(0, clear ? '#cefcffb0' : '#fff5bd');
  g.addColorStop(1, clear ? '#7ee5ff4a' : '#e99648');
  c.fillStyle = g;
  c.fill(path);
  c.save();
  c.clip(path);
  for (let n = -3; n <= 3; n++) {
    c.beginPath();
    c.moveTo(0, -39);
    c.quadraticCurveTo(20 * n, -22, 30 * n - 14, 23);
    c.lineTo(30 * n + 14, 23);
    c.quadraticCurveTo(20 * n, -22, 0, -39);
    c.fillStyle = clear ? '#cffaff21' : n % 2 ? '#f2684f' : '#fff6d8';
    c.fill();
  }
  if (clear) {
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.strokeStyle = '#ddffffb0';
    for (let i = 0; i < 2; i++) {
      c.beginPath();
      c.moveTo(21 + i * 15, -25);
      c.lineTo(41 + i * 15, -8);
      c.stroke();
    }
  }
  c.restore();
  c.lineWidth = 2.6;
  c.strokeStyle = clear ? '#a9efff' : '#ffd784';
  c.stroke(path);
  dot(c, clear ? '#c6f6fb' : '#ffe391', 0, -39, 5);
  c.restore();
}
export function stands(art: Art) {
  const { draw } = art;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function sample(c: Brush, p: Sources, j: number) {
    const ice = p.level.blocks[j],
      melted = p.melted[j];
    const warmth = p.stage ? Math.min(1, p.plates[j] / 82) : 0;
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
    if (warmth > 0) glow(c, ice.x, y, 140, '255,127,33', 0.6 * warmth);
    if (p.stage) draw(c, 'hot-plate', ice.x, y);
    else {
      c.fillStyle = '#456580';
      c.fillRect(ice.x - 94, y, 188, 22);
    }
    if (warmth < 1) {
      c.globalAlpha = 1 - warmth;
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

    // The rounded glass shares a moving ice-water boundary. Its
    // meniscus bows between the two walls once all the ice is gone.
    const edge = Array.from({ length: 16 }, (_, i) => p.interfaceAt(j, i));
    const rim = top + 10;
    const seam = (path: Path2D) => {
      path.moveTo(left, Math.max(edge[0], rim - 2));
      for (let i = 0; i < 16; i++) {
        const h = Math.max(edge[i], rim - 2);
        const right = Math.max(edge[Math.min(i + 1, 15)], rim - 2);
        path.quadraticCurveTo(left + (i + 0.5) * p.pitch, h, left + (i + 1) * p.pitch, (h + right) / 2);
      }
    };
    c.save();
    const shell = new Path2D();
    shell.roundRect(left, top, 136, 136, 19);
    c.clip(shell);
    if (melted > 0) {
      const water = new Path2D();
      if (melted === 1) {
        water.moveTo(left, top + 6);
        water.quadraticCurveTo(x, top + 18, x + 68, top + 6);
      } else seam(water);
      water.lineTo(x + 68, base);
      water.lineTo(left, base);
      water.closePath();
      const grad = c.createLinearGradient(0, Math.min(...edge), 0, base);
      grad.addColorStop(0, '#87efffdc');
      grad.addColorStop(0.38, '#39addcbb');
      grad.addColorStop(1, '#1978b4e0');
      c.fillStyle = grad;
      c.fill(water);
      c.strokeStyle = '#e5ffffb0';
      c.lineWidth = 2;
      c.stroke(water);
      draw(c, 'melt', x, base - 7, 0.58, 0.45 * Math.sqrt(melted));
      if (melted > 0.12 && !reduced.matches) {
        for (let i = 0; i < 8; i++) {
          const col = 1 + i * 2,
            u = (p.age * 0.74 + i * 0.29) % 1;
          const h = Math.min(base - 1, Math.max(rim, edge[col]));
          const dx = left + (col + 0.4) * p.pitch + 3 * Math.sin(i + p.age * 4);
          arc(c, dx, base - (base - h) * u, 1.5 + (i % 3), '#d6ffff97', 1.2);
        }
      }
    }
    if (melted < 1) {
      c.save();
      // For a very thin last skin retain its actual thickness.
      const frozen = new Path2D();
      frozen.moveTo(left, edge[0]);
      for (let i = 0; i < 16; i++) frozen.lineTo(left + (i + 1) * p.pitch, edge[i]);
      frozen.lineTo(x + 68, top);
      frozen.lineTo(left, top);
      frozen.closePath();
      c.clip(frozen);
      draw(c, 'ice', x, ice.y, 0.689);
      draw(c, 'ice-face', x, ice.y, 0.689);
      c.restore();
    }
    c.restore();
    c.save();
    c.beginPath();
    c.moveTo(x - 71, top);
    c.lineTo(x - 71, base - 17);
    c.quadraticCurveTo(x - 71, base + 3, x - 53, base + 3);
    c.lineTo(x + 53, base + 3);
    c.quadraticCurveTo(x + 71, base + 3, x + 71, base - 17);
    c.lineTo(x + 71, top);
    c.lineWidth = 3;
    c.strokeStyle = '#d5faffb0';
    c.stroke();
    c.beginPath();
    c.moveTo(x - 58, top + 22);
    c.lineTo(x - 58, base - 29);
    c.lineCap = 'round';
    c.lineWidth = 6;
    c.strokeStyle = '#f1ffff4f';
    c.stroke();
    c.restore();
    const dragging = p.grip?.lifted && (p.grip.part === 'thin' || p.grip.part === 'cloth');
    if (j === p.wrapped && (!dragging || p.grip?.part !== (p.thin ? 'thin' : 'cloth'))) {
      if (!p.stage) {
        if (!p.thin) {
          c.save();
          c.beginPath();
          c.roundRect(x - 74, top - 4, 148, 140, 17);
          c.fillStyle = '#1837536a';
          c.fill();
          c.restore();
        }
        canopy(c, x, ice.y - 96, p.thin);
      } else if (p.thin) foil(c, x, ice.y, true);
      else draw(c, 'blanket-wrap', x, ice.y, 0.74);
    }
    if (dragging) {
      const q = p.mat(p.grip?.part === 'thin');
      halo(c, x, ice.y, 181, 181, Math.abs(q.x - x) < 128 && Math.abs(q.y - ice.y) < 124);
    }
    const water = p.sample(j);
    degrees(
      c,
      p.stage ? x : x + (j ? 159 : -159),
      p.stage ? 240 : 293,
      water > p.maxWater ? Math.ceil(10 * water) / 10 : water,
      water > 0 ? 1 : 0
    );
    if (p.stage) {
      degrees(c, x, 541, p.plates[j]);
      if (j) {
        c.fillStyle = p.failure === 'water' ? '#bb4439' : '#17334a';
        c.beginPath();
        c.roundRect(x + 55, 221, 94, 38, 17);
        c.fill();
        c.font = '650 18px system-ui';
        c.fillStyle = '#ffb683';
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.fillText('≤ ' + p.maxWater + '°C', x + 102, 241);
      }
    }
    // Two different, fixed targets: save the left, melt the right.
    const fraction = j ? melted : 1 - melted;
    c.save();
    c.translate(x, 173);
    c.fillStyle = '#0b243aeb';
    c.beginPath();
    c.roundRect(-134, -30, 268, 60, 30);
    c.fill();
    if (!j) {
      c.beginPath();
      c.moveTo(-102, -23);
      c.lineTo(-80, -16);
      c.lineTo(-82, 6);
      c.quadraticCurveTo(-85, 18, -102, 24);
      c.quadraticCurveTo(-119, 18, -122, 6);
      c.lineTo(-124, -16);
      c.closePath();
      c.fillStyle = '#3280af';
      c.fill();
      c.strokeStyle = p.failed ? '#ff8870' : '#b4faff';
      c.lineWidth = 2.3;
      c.stroke();
      draw(c, 'ice', -102, -2, 0.143);
    } else draw(c, 'droplet', -102, 0, 1.05);
    c.beginPath();
    c.roundRect(-67, -9, 121, 18, 9);
    c.fillStyle = '#32495b';
    c.fill();
    c.beginPath();
    c.roundRect(-67, -9, 121 * fraction, 18, Math.min(9, 60 * fraction));
    c.fillStyle = j ? '#3db5f4' : '#8be8ff';
    c.fill();
    if (!j) {
      const low = -67 + (121 * p.limit) / 100;
      c.fillStyle = '#ff8462';
      c.fillRect(low - 2, -14, 4, 28);
      if (p.stage) {
        const star = -67 + (121 * p.save) / 100;
        c.fillStyle = '#ffdd81';
        c.fillRect(star - 1, -13, 3, 25);
        draw(c, p.bonus ? 'star-full' : 'star-empty', star, -23, 0.39);
      }
    }
    number(c, 93, 1, j ? Math.floor(100 * fraction) : p.retained, 20, p.failed ? '#ffb9a7' : '#e9faff', '%');
    c.restore();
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

  return (c: Brush, p: Sources) => {
    c.save();
    const on = p.firing;
    const q = p.control;
    // Two small stage markers share a rail, separate from the large
    // hold target and from the readings on the actual plates.
    c.strokeStyle = '#f0e5b3a8';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(472, 139);
    c.lineTo(552, 139);
    c.stroke();
    for (let i = 0; i < 2; i++) {
      const x = 472 + i * 80;
      dot(c, '#163046', x, 139, 28);
      arc(c, x, 139, 27, i === p.stage ? '#ffe799' : i < p.stage ? '#80eab9' : '#517483', 3);
      if (!i) sun(c, x, 139, 17);
      else {
        draw(c, 'flame-0', x, 145, 0.127);
        draw(c, 'hot-plate', x, 149, 0.18);
      }
    }
    if (!p.stage) {
      for (const [i, b] of p.level.blocks.entries()) {
        const shaded = i === p.wrapped && !p.thin;
        const y = shaded ? 269 : 451;
        c.save();
        c.globalAlpha = on ? 0.78 : 0.2;
        const beam = c.createLinearGradient(0, 232, 0, y);
        beam.addColorStop(0, '#fff6968a');
        beam.addColorStop(1, '#ffcd5670');
        c.fillStyle = beam;
        c.beginPath();
        c.moveTo(b.x - 58, 209);
        c.lineTo(b.x + 58, 209);
        c.lineTo(b.x + 99, y);
        c.lineTo(b.x - 99, y);
        c.closePath();
        c.fill();
        if (on) {
          c.strokeStyle = '#fffba9';
          c.lineWidth = 3;
          c.setLineDash([14, 24]);
          c.lineDashOffset = reduced.matches ? 0 : -p.age * 90;
          for (let j = -2; j <= 2; j++) {
            c.beginPath();
            c.moveTo(b.x + j * 28, 216);
            c.lineTo(b.x + j * 31, y);
            c.stroke();
          }
        }
        c.restore();
      }
    } else if (on) {
      for (const b of p.level.blocks) {
        c.beginPath();
        c.moveTo(q.x, q.y);
        c.bezierCurveTo(q.x, b.y + 95, b.x + (b.x > q.x ? -135 : 135), b.y + 95, b.x, b.y + 95);
        c.lineWidth = 12;
        c.strokeStyle = '#452b34';
        c.stroke();
        c.lineWidth = 7;
        c.strokeStyle = '#ff9b40';
        c.stroke();
        c.save();
        c.setLineDash([8, 21]);
        c.lineDashOffset = reduced.matches ? 0 : -p.age * 108;
        c.lineWidth = 5;
        c.strokeStyle = '#ffef99';
        c.stroke();
        c.restore();
      }
    }
    sample(c, p, 0);
    sample(c, p, 1);
    if (!p.won && (p.failed || p.ready)) {
      const pos = p.restart;
      glow(c, pos.x, pos.y, 111, p.failed ? '255,146,69' : '111,225,145', 0.54);
      dot(c, p.failed ? '#492a2c' : '#306651', pos.x, pos.y, 59);
      arc(c, pos.x, pos.y, 55, p.failed ? '#ffa267' : '#bcffad', 4);
      if (p.failed || p.stage === 1) draw(c, 'replay', pos.x, pos.y, 88 / art.assets.replay.w);
      else {
        c.save();
        c.translate(pos.x, pos.y);
        c.beginPath();
        c.moveTo(-26, 0);
        c.lineTo(25, 0);
        c.moveTo(4, -20);
        c.lineTo(25, 0);
        c.lineTo(4, 20);
        c.strokeStyle = '#fffaca';
        c.lineWidth = 9;
        c.lineJoin = c.lineCap = 'round';
        c.stroke();
        c.restore();
      }
    } else if (!p.ready) {
      c.save();
      c.translate(q.x, q.y);
      const pulse = on ? p.boost : reduced.matches ? 0 : 0.2 + 0.2 * Math.sin(p.age * 4);
      glow(c, 0, 0, 100, '255,153,48', 0.23 + 0.47 * pulse);
      dot(c, '#162536ed', 0, 5, 64);
      dot(c, on ? '#784223' : '#2c3d4a', 0, 0, 61);
      arc(c, 0, 0, 58, on ? '#fff3ae' : '#f5b573', on ? 5 : 2.6);
      arc(c, 0, 0, 68 + 6 * pulse, '#ffe18463', 2);
      if (!p.stage) sun(c, 0, 0, 40 + 5 * pulse);
      else {
        draw(c, 'flame-0', 0, 18, 0.29, 0.27 + 0.047 * pulse);
        draw(c, 'hot-plate', 0, 20, 0.39);
      }
      c.restore();
      if (on && p.melted[1] > (p.stage ? 0.8 : 0.99)) {
        const y = p.stage ? 341 : 385;
        dot(c, '#10404f', 512, y, 46);
        arc(c, 512, y, 43, '#ffe581', 3);
        draw(c, 'hand', 512, y + (reduced.matches ? 0 : 7 * Math.sin(6 * p.age)), 0.82);
        c.beginPath();
        c.moveTo(492, y - 29);
        c.lineTo(512, y - 49);
        c.lineTo(532, y - 29);
        c.lineWidth = 6;
        c.lineJoin = c.lineCap = 'round';
        c.strokeStyle = '#ffe989';
        c.stroke();
      }
    }
    if (!p.won && !p.ready && !p.failed)
      for (const thin of p.grip?.part === 'cloth' ? [true, false] : [false, true]) {
        const held = p.grip?.part === (thin ? 'thin' : 'cloth');
        if (p.wrapped >= 0 && thin === p.thin && !(held && p.grip?.lifted)) continue;
        const a = p.mat(thin);
        if (held) glow(c, a.x, a.y, 134, '255,228,150', 0.32, 0.57);
        if (!p.stage) canopy(c, a.x, a.y, thin);
        else if (thin) foil(c, a.x, a.y);
        else draw(c, 'blanket', a.x, a.y);
      }
    c.restore();
  };
}
