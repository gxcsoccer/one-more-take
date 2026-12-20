import { worldHud } from '../../kit/world-hud';
import { worldBook } from '../../kit/world';
import type { Choose, View } from '../../kit/world-scene';
import { type Organ, type Mark, clamp } from '../../sim/body';
import { Intestine } from '../../sim/body/absorption';
import { number, arc, type Art, type Brush } from './art';
import { levels } from './levels';

function icon(c: Brush, art: Art, m: Mark) {
  const part = clamp(m.count / m.target);
  const colour = part >= 1 ? '#ffdc6a' : '#daf5e4';
  if (['down', 'right', 'swipe'].includes(m.icon)) {
    if (m.icon === 'down') c.rotate(Math.PI / 2);
    c.lineWidth = 2.4;
    c.strokeStyle = colour;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(11, -8);
    c.lineTo(11, 8);
    c.moveTo(-11, 0);
    c.lineTo(6, 0);
    c.moveTo(1, -5);
    c.lineTo(6, 0);
    c.lineTo(1, 5);
    c.stroke();
  } else if (m.icon === 'loop') {
    arc(c, 0, 0, 8, colour, 2.2, 0.83, -0.11);
    c.beginPath();
    c.moveTo(1, -11);
    c.lineTo(-2, -7);
    c.lineTo(2, -4);
    c.stroke();
  } else if (m.icon === 'nutrient' || m.icon === 'water') {
    if (m.icon === 'nutrient') art.draw(c, 'nutrient', -7, 0, 0.63);
    else art.icon(c, m.icon, -6, 0, 16);
    number(c, m.target, 5, 0, colour, 14);
  } else art.icon(c, m.icon, 0, 0, 24);
  arc(c, 0, 0, 15, '#bce7d548', 1.6);
  arc(c, 0, 0, 15, colour, 2.6, part);
}

export function controls(art: Art, choose: Choose) {
  const book = worldBook('body', levels.length);
  const hud = worldHud(art, {
    count: levels.length,
    choose,
    edge: true,
    best: (id) => book.get(id)?.best ?? 0,
    challenge: () => choose(1, true),
  });
  function paint(c: Brush, p: Organ, view: View) {
    const marks = p.marks();
    hud.draw(c, view, {
      icon: (ctx, i) =>
        icon(
          ctx,
          art,
          i
            ? marks[i - 1]
            : p instanceof Intestine
              ? p.threshold
              : { icon: p.level.goal, count: p.won ? 1 : 0, target: 1 }
        ),
      result: p.won && {
        time: p.age - p.won.at,
        stars: p.won.stars,
        shortfall(i) {
          const m = marks[i - 1];
          return m.icon === 'swipe' ? '→|' : m.count + ' / ' + m.target;
        },
      },
    });
  }
  function remember(p: Organ) {
    if (!p.won) return;
    book.save(p.level.id, p.won.stars.filter(Boolean).length);
    hud.refresh();
  }
  return { paint, remember, reset: hud.reset, height: hud.height };
}
