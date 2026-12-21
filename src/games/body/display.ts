import { worldHud } from '../../kit/world-hud';
import { worldBook } from '../../kit/world';
import type { Choose, View } from '../../kit/world-scene';
import { type Organ, type Mark, clamp, complete, dt, mark } from '../../sim/body';
import type { Journey } from '../../sim/body/journey';
import { find } from './finds';
import { number, arc, dot, droplet, type Art, type Brush } from './art';
import { levels } from './levels';

function item(c: Brush, art: Art, name: string, x: number, size: number) {
  if (name === 'particles') {
    droplet(c, x - 4, 0, size * 0.46, '#75e5ff');
    dot(c, '#ffdc68', x + 3, 3, size * 0.26);
  } else if (name === 'finds') {
    for (const dx of [-5, 5]) arc(c, x + dx, 0, 4, '#bbefdd', 1.8);
  } else art.icon(c, name, x, 0, size);
}

function icon(c: Brush, art: Art, m: Mark) {
  const part = clamp(m.count / m.target);
  const colour = part >= 1 ? '#ffdc6a' : '#daf5e4';
  if (m.target > 1 && m.icon !== 'finds') {
    item(c, art, m.icon, -6, 17);
    number(c, m.target, 6, 1, colour, 14);
  } else item(c, art, m.icon, 0, 24);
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
  let elapsed = 0;
  const now = () => elapsed;
  function paint(c: Brush, p: Organ, view: View, meal?: Journey) {
    const [margin, ...pictures] = meal ? meal.marks(p) : p.marks();
    const goals = [p.threshold, margin, mark('finds', pictures.filter(complete).length, pictures.length)];
    const won = meal ? meal.result(p) : p.won;
    hud.draw(c, view, {
      finds: pictures.map((m) => find(m, now, art.reduce.matches)),
      icon: (ctx, i) => icon(ctx, art, goals[i]),
      result: won && {
        time: p.age - won.at,
        stars: won.stars,
        margin: {
          drawItem(ctx) {
            item(ctx, art, margin.icon, -12, 15);
            number(ctx, margin.count, 2, 0, '#fff4ce', 15);
            number(ctx, margin.target, 20, 0, '#ffda85', 14);
            ctx.fillStyle = '#95cfcc';
            ctx.fillText('/', 11, 0);
          },
          value: margin.count,
          target: margin.target,
          max: meal?.total,
        },
        shortfall: () => '',
      },
    });
  }
  function remember(p: Organ, meal?: Journey) {
    const won = meal ? meal.result(p) : p.won;
    if (!won) return;
    book.save(meal ? 5 : p.level.id, won.stars.filter(Boolean).length);
    hud.refresh();
  }
  function step() {
    elapsed += dt;
    return hud.step(dt);
  }
  return { paint, remember, reset: hud.reset, height: hud.height, input: hud.input, step };
}
