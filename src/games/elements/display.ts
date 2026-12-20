import { challenge } from '../../kit/challenge';
import { worldHud } from '../../kit/world-hud';
import type { Choose, View } from '../../kit/world-scene';
import { worldBook } from '../../kit/world';
import type { Lab } from '../../sim/elements/lab';
import { arc, dot, type Brush, type Art } from './art';
import { questions, picture } from './challenge';

function icon(c: Brush, art: Art, i: number, p: Lab) {
  const id = [p.level.goalIcon, p.level.bonusIcon, p.level.observationIcon ?? 'probe'][i];
  const [n, max] = p.progressForStars[i];
  c.save();
  if (id === 'both') {
    c.rotate(-0.34);
    for (let j = 0; j < 2; j++) {
      const filled = p.tried.has(j);
      const color = j ? '#7ad9f4' : '#ffca68';
      c.beginPath();
      c.roundRect(-12, j * 10 - 8, 24, 6, 2);
      c.lineWidth = 1.6;
      c.strokeStyle = filled ? color : '#d2e2e8';
      if (filled) {
        c.fillStyle = color;
        c.fill();
      }
      c.stroke();
    }
  } else if (id === 'rubber-mat') {
    c.save();
    c.fillStyle = '#ff9958';
    c.fillRect(-12, -5, 9, 10);
    c.fillStyle = '#92e5ff';
    c.fillRect(4, -5, 8, 10);
    c.rotate(Math.PI / 2);
    art.draw(c, id, 0, 0, 0.13, 0.16);
    c.strokeStyle = '#e7eff1';
    c.lineWidth = 1.3;
    c.strokeRect(-12, -3, 24, 6);
    c.restore();
  } else if (id === 'target-band') {
    arc(c, 0, 0, 10, '#ffe994', 2);
    arc(c, 0, 0, 6, '#ffe994', 1.6);
    dot(c, '#ffe994', 0, 0, 3);
  } else if (id === 'probe') {
    c.rotate(0.38);
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.strokeStyle = '#dae9ee';
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(0, 10);
    c.stroke();
    dot(c, '#ffe694', 0, 10, 3);
    dot(c, '#183b4d', 0, -6, 9);
    arc(c, 0, -6, 8, '#e6edf9', 1.9);
    arc(c, 0, -6, 5, '#ffda58', 3, n / max);
  } else {
    const a = art.assets[id];
    if (id === 'key') c.rotate(-0.53);
    const k = 27 / Math.max(a.w, a.h);
    art.draw(c, id, (a.ax - a.w / 2) * k, (a.ay - a.h / 2) * k, k);
  }
  c.restore();
  if (i > 0 && !p.won && id !== 'both') {
    const count = Math.min(5, max);
    for (let j = 0; j < count; j++) {
      const x = (j - (count - 1) / 2) * 5.5;
      const hit = (j + 1) * max <= n * count;
      dot(c, '#102938', x, 16, 2.9);
      dot(c, hit ? '#ffdd64' : '#6e8893', x, 16, 2.1);
    }
  }
}
export function controls(art: Art, world: 'heat' | 'matter', count: number, choose: Choose) {
  const book = worldBook(world, count);
  const hud = worldHud(art, {
    count,
    choose,
    edge: true,
    best: (n) => book.get(n)?.best ?? 0,
    challenge: challenge(world, questions[world], picture, () => choose(1, true)),
  });
  return {
    reset: hud.reset,
    height: hud.height,
    remember(p: Lab) {
      book.save(p.level.id, p.won!.stars.filter(Boolean).length);
      hud.refresh();
    },
    draw(c: Brush, p: Lab, v: View) {
      hud.draw(c, v, {
        icon: (ctx, i) => icon(ctx, art, i, p),
        result: p.won && {
          time: p.age - p.won.at,
          stars: p.won.stars,
          x: p.level.resultX,
          y: p.level.resultY,
          shortfall: (i) => p.progressForStars[i].join(' / '),
        },
      });
    },
  };
}
