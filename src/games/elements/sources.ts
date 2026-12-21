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

export function stands(art: Art) {
  const { draw } = art;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function sample(c: Brush, p: Sources, j: number) {
    const ice = p.level.blocks[j],
      melted = p.melted[j];
    const on = p.firing;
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
    if (on) glow(c, ice.x, y, 140, '255,127,33', 0.31 + 0.25 * p.boost);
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
    const dragging = p.grip?.lifted && (p.grip.part === 'foil' || p.grip.part === 'cloth');
    if (j === p.wrapped && (!dragging || p.grip?.part !== (p.foil ? 'foil' : 'cloth'))) {
      if (p.foil) foil(c, x, ice.y, true);
      else draw(c, 'blanket-wrap', x, ice.y, 0.74);
    }
    if (dragging) {
      const q = p.mat(p.grip?.part === 'foil');
      halo(c, x, ice.y, 181, 181, Math.abs(q.x - x) < 128 && Math.abs(q.y - ice.y) < 124);
    }
    degrees(c, x, 245, p.sample(j));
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
      c.fillStyle = '#ffdd81';
      c.fillRect(22, -15, 3, 29);
      draw(c, p.bonus ? 'star-full' : 'star-empty', 23, -23, 0.39);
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
    const on = p.source >= 0;
    if (on) {
      const q = p.level.heaters[p.source];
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
    if (p.failed) {
      const q = p.restart;
      glow(c, q.x, q.y, 129, '255,165,68', 0.56);
      dot(c, '#172c3e', q.x, q.y, 62);
      draw(c, 'replay', q.x, q.y, 90 / art.assets.replay.w);
      c.restore();
      return;
    }
    for (const [i, q] of p.level.heaters.entries()) {
      const active = p.source === i;
      c.save();
      c.translate(q.x, q.y);
      const pulse = active ? p.boost : reduced.matches ? 0 : 0.2 + 0.2 * Math.sin(p.age * 4);
      glow(c, 0, 0, 100, '255,153,48', 0.23 + 0.47 * pulse);
      dot(c, '#162536ed', 0, 5, 64);
      dot(c, active ? '#784223' : '#2c3d4a', 0, 0, 61);
      arc(c, 0, 0, 58, active ? '#fff3ae' : '#f5b573', active ? 5 : 2.6);
      arc(c, 0, 0, 68 + 6 * pulse, '#ffe18463', 2);
      if (i === 0) sun(c, 0, 0, 40 + 5 * pulse);
      else {
        draw(c, 'flame-0', 0, 18, 0.29, 0.27 + 0.047 * pulse);
        draw(c, 'hot-plate', 0, 20, 0.39);
      }
      c.restore();
    }
    degrees(c, 512, 357, p.temperature);
    for (const metal of p.grip?.part === 'cloth' ? [true, false] : [false, true]) {
      const held = p.grip?.part === (metal ? 'foil' : 'cloth');
      if (p.wrapped >= 0 && metal === p.foil && !(held && p.grip?.lifted)) continue;
      const q = p.mat(metal);
      if (held) glow(c, q.x, q.y, 134, '255,228,150', 0.32, 0.57);
      if (metal) foil(c, q.x, q.y);
      else draw(c, 'blanket', q.x, q.y);
    }
    c.restore();
  };
}
