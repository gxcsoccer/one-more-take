import { Expand } from '../../sim/elements/expand';
import { Bridge } from '../../sim/elements/bridge';
import { Forge } from '../../sim/elements/forge';
import { Cups, Mixing, Sources } from '../../sim/elements/compare';
import type { WorldFind } from '../../kit/world-finds';
import { challenge } from '../../kit/challenge';
import { worldHud } from '../../kit/world-hud';
import type { Choose, View } from '../../kit/world-scene';
import { worldBook } from '../../kit/world';
import type { Lab } from '../../sim/elements/lab';
import { arc, dot, type Brush, type Art } from './art';
import { questions, picture } from './challenge';

function icon(c: Brush, art: Art, i: number, p: Lab) {
  const id = i === 0 ? p.level.goalIcon : p.level.bonusIcon;
  const [n, max] = p.progressForStars[i];
  c.save();
  if (i === 2) {
    c.strokeStyle = '#dffeff';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-14, 0);
    c.quadraticCurveTo(0, -19, 14, 0);
    c.quadraticCurveTo(0, 19, -14, 0);
    c.stroke();
    dot(c, n === max ? '#a4ffe0' : '#ffe398', 0, 0, 5);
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
  } else {
    const a = art.assets[id];
    if (id === 'key') c.rotate(-0.53);
    const k = 27 / Math.max(a.w, a.h);
    art.draw(c, id, (a.ax - a.w / 2) * k, (a.ay - a.h / 2) * k, k);
  }
  c.restore();
  if (i === 1 && !p.won) {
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
    input: hud.input,
    step: hud.step,
    reset: hud.reset,
    height: hud.height,
    remember(p: Lab) {
      book.save(p.level.id, p.won!.stars.filter(Boolean).length);
      hud.refresh();
    },
    draw(c: Brush, p: Lab, v: View, finds: WorldFind[]) {
      const [value, target] = p.comparison;
      const percent = p instanceof Sources || p instanceof Bridge,
        peak = p instanceof Expand || (p instanceof Forge && !!p.level.statue);
      const label = peak
        ? value + ' / ≤' + target + '°C'
        : value + ' / ' + target + (percent ? '%' : p instanceof Cups || p instanceof Mixing ? ' ml' : '');
      hud.draw(c, v, {
        finds,
        icon: (ctx, i) => icon(ctx, art, i, p),
        result: p.won && {
          time: p.age - p.won.at,
          stars: p.won.stars,
          margin: finds.length
            ? {
                value,
                target,
                max: percent
                  ? 100
                  : p instanceof Expand
                    ? 100
                    : peak
                      ? 60
                      : p instanceof Cups
                        ? p.supply
                        : p instanceof Mixing
                          ? p.capacity
                          : undefined,
                drawItem(ctx) {
                  icon(ctx, art, 1, p);
                  ctx.fillStyle = '#fff4cd';
                  ctx.font = '650 14px system-ui';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText(label, 86, -30, 105);
                },
              }
            : undefined,
          shortfall: (i) => p.progressForStars[i].join(' / '),
        },
      });
    },
  };
}
