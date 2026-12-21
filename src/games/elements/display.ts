import { Solids } from '../../sim/elements/solids';
import { Air } from '../../sim/elements/air';
import { Balance } from '../../sim/elements/balance';
import { Pour } from '../../sim/elements/pour';
import { Pressure } from '../../sim/elements/pressure';
import { Delivery } from '../../sim/elements/sort';
import { States } from '../../sim/elements/states';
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
  } else if (i === 1 && p instanceof Forge && !p.level.statue) {
    arc(c, 0, 1, 11, '#ffdc8f', 2.4);
    c.strokeStyle = '#fff2bc';
    c.lineWidth = 2.3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(0, 1);
    c.lineTo(6, 4);
    c.moveTo(-3, -13);
    c.lineTo(3, -13);
    c.stroke();
  } else if (i === 1 && p instanceof Solids) {
    art.draw(c, 'tile', 0, 0, 0.155);
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.strokeStyle = '#ffdf81';
    for (const sign of [-1, 1]) {
      c.beginPath();
      c.moveTo(sign * 11, -8);
      c.lineTo(sign * 11, 8);
      c.moveTo(sign * 15, -4);
      c.lineTo(sign * 11, 0);
      c.lineTo(sign * 15, 4);
      c.stroke();
    }
  } else if (i === 1 && p instanceof Pour && !p.relay) {
    art.draw(c, 'stone', -3, 2, 0.29);
    c.font = '900 19px system-ui';
    c.fillStyle = '#ffe292';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', 8, -4);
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
// Match the units on the apparatus. Arrival times are measured in
// hundredths of a second. The final pour accepts a range.
export function resultScale(p: Lab) {
  const [value, target] = p.comparison;
  const reading = (unit = '', max = target, goal = String(target)) => ({
    value,
    target,
    max,
    label: value + ' / ' + goal + unit,
  });
  if (p instanceof Pour) return p.relay ? reading(' ml', p.level.target, target + '±' + p.allowance) : reading(' ml');
  if (p instanceof Balance) return reading(' g', 9, '≤' + target);
  if (p instanceof Pressure || p instanceof Delivery) return reading(' ml');
  if (p instanceof Cups) return reading(' ml', p.supply);
  if (p instanceof Mixing) return reading(' ml', p.capacity);
  if (p instanceof States || p instanceof Sources || p instanceof Bridge || p instanceof Air)
    return reading('%', 100);
  if (p instanceof Forge && !p.level.statue)
    return {
      ...reading('', Math.max(target, value, 1)),
      label:
        value && target
          ? (value / 100).toFixed(2) + ' / <' + (target / 100).toFixed(2) + ' s'
          : '— / ' + p.threshold + '°C',
    };
  if (p instanceof Expand || (p instanceof Forge && p.level.statue))
    return reading('°C', p instanceof Expand ? 100 : 60, '≤' + target);
  return reading();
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
      const { value, target, max, label } = resultScale(p);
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
                max,
                drawItem(ctx) {
                  icon(ctx, art, 1, p);
                  ctx.fillStyle = '#fff4cd';
                  ctx.font = '650 14px system-ui';
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillText(label, 88, -30, 136);
                },
              }
            : undefined,
          shortfall: (i) => p.progressForStars[i].join(' / '),
        },
      });
    },
  };
}
