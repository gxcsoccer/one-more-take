import { darkness, phase, shadow as ray, smooth, sun, warning, type Plant, type Pocket } from '../../sim/grow';
import { dot, type Art, type Brush } from './art';
import type { View } from '../../kit/world-scene';

export function waterPockets(art: Art) {
  const { draw } = art;
  const tile = document.createElement('canvas');
  tile.width = 328;
  tile.height = 176;
  const water = tile.getContext('2d')!;
  water.setTransform(2, 0, 0, 2, 164, 88);
  function pool(c: Brush, w: Pocket, t: number) {
    c.save();
    c.translate(w.x, w.y);
    c.scale(w.rx / 72, w.ry / 36);
    draw(c, 'water-rim');
    if (w.stock > 0) {
      const h = 36 - (72 * w.stock) / w.seconds;
      water.clearRect(-82, -44, 164, 88);
      water.save();
      water.beginPath();
      water.rect(-82, h, 164, 44 - h);
      water.clip();
      draw(water, 'water-fill');
      water.restore();
      draw(water, 'water-surface', 6 * Math.sin(2 * t), h);
      water.globalCompositeOperation = 'destination-in';
      draw(water, 'water-mask');
      water.globalCompositeOperation = 'source-over';
      c.drawImage(tile, -82, -44, 164, 88);
    }
    c.restore();
  }
  return pool;
}
export function landscape(art: Art) {
  const { draw, assets } = art;
  const pool = waterPockets(art);
  return (c: Brush, p: Plant, v: View) => {
    const half = v.left / v.scale,
      top = -v.top / v.scale,
      h = v.height / v.scale,
      { wall, scale, rocks } = p.level;
    const k = phase(p),
      t = p.age,
      dawn = k - p.level.day - p.level.night,
      light = dawn >= -1.4 ? sun({ ...p, time: 0 }) : sun(p);
    // Reset underneath the opaque night. The disc rises through the
    // horizon as daylight returns, with no second faint disc in the sky.
    if (dawn >= -1.4) light.y = -30 + (light.y + 30) * smooth((dawn + 1.05) / 1.05);
    const dusk = smooth((k / p.level.day - 0.75) / 0.25) * (1 - smooth((dawn + 2.23) / 1.29));
    const night = darkness(p);
    c.fillStyle = art.gradient(c, dusk, scale);
    c.fillRect(-half, top, half * 2, h);
    const width = Math.max(scale, (2 * half) / assets.clouds.w);
    draw(c, 'clouds', 0, 0, width, scale);
    c.globalCompositeOperation = 'screen';
    draw(c, 'sun-glow', light.x, light.y, 1, 1, (0.12 + 0.88 * dusk) * (1 - night));
    c.globalCompositeOperation = 'source-over';
    draw(c, 'sun', light.x, light.y, 1, 1, 1 - smooth(night / 0.54));
    for (const name of ['mountains', 'hills']) {
      draw(c, name, 0, 0, width, scale);
      draw(c, name + '-dusk', 0, 0, width, scale, dusk);
    }
    // Project the ray which grazes the masonry. The simulation uses this
    // same straight line to decide whether light reaches each blade.
    let shadow = wall.x;
    const visible = (1 - night) * smooth((-light.y / scale - 107) / 124);
    if (light.x > wall.x && visible > 0) {
      shadow =
        light.y < wall.y ? Math.max(-half, wall.x + (wall.y * (light.x - wall.x)) / (wall.y - light.y)) : -half;
      const far = ray(p, shadow, light);
      c.save();
      c.globalAlpha = visible;
      const shade = c.createLinearGradient(wall.x, wall.y, shadow, 0);
      shade.addColorStop(0, '#1e3458da');
      shade.addColorStop(0.5, '#152d4ab8');
      shade.addColorStop(1, '#163b5389');
      c.beginPath();
      c.moveTo(wall.x, wall.y);
      c.lineTo(shadow, far);
      c.lineWidth = 1;
      c.strokeStyle = '#f5f2a46e';
      c.stroke();
      c.lineTo(shadow, 0);
      c.lineTo(wall.x, 0);
      c.fillStyle = shade;
      c.fill();
      c.restore();
    }
    const wallScale = -wall.y / 211;
    draw(c, 'wall', wall.x, wall.y, wallScale);
    c.globalCompositeOperation = 'screen';
    draw(c, 'wall-rim', wall.x, wall.y, wallScale, wallScale, 0.54 + 0.4 * dusk);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#151625';
    c.fillRect(-half, 0, 2 * half, h);
    function tileRow(id: string) {
      const w = assets[id].w;
      for (let x = -Math.ceil((half + 40) / w) * w; x < half + 40; x += w)
        draw(c, id, x, 0, 1, id === 'soil' ? Math.max(1, (h + top) / 287) : 1);
    }
    tileRow('soil');
    tileRow('minerals');
    const lean = -0.55 * warning(p) - 0.61 * p.wind;
    c.save();
    c.transform(1, 0, lean, 1, 0, 0);
    tileRow('grass');
    if (shadow < wall.x) {
      c.save();
      c.beginPath();
      c.rect(shadow, -30, wall.x - shadow, 50);
      c.clip();
      c.globalAlpha = visible;
      tileRow('grass-shade');
      c.restore();
    }
    draw(c, 'foliage-left', -half, 0);
    draw(c, 'foliage-right', half, 0);
    c.restore();
    rocks.forEach((r, i) => draw(c, 'rock-' + (1 + (i % 6)), r.x, r.y, r.rx / 48, r.ry / 32));
    if (p.flash && t - p.flash.at < 0.58) {
      const r = p.flash.rock;
      const a = 1 - smooth((t - p.flash.at) / 0.58);
      c.save();
      c.translate(r.x, r.y);
      c.globalAlpha = a;
      c.beginPath();
      c.ellipse(0, 0, r.rx + 3, r.ry + 3, 0, 0, Math.PI * 2);
      c.strokeStyle = '#ffbc6f';
      c.lineWidth = 3.3;
      c.stroke();
      c.fillStyle = '#ffb55d4d';
      c.fill();
      c.restore();
    }
    if (night > 0) {
      c.save();
      c.globalAlpha = night * 0.62;
      c.fillStyle = '#142044';
      c.fillRect(-half, top, 2 * half, h);
      for (let i = 0; i < 30; i++)
        dot(c, '#fffbd4', half * Math.sin(i * 15.9), top + 18 + ((i * 127) % 193), 1.15 + 0.5 * Math.sin(3 * t + i));
      c.restore();
    }
    for (const w of p.water) pool(c, w, t);
  };
}
