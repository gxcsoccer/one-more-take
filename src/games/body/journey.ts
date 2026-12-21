import { clamp, ease, type Organ } from '../../sim/body';
import type { Journey } from '../../sim/body/journey';
import { Intestine } from '../../sim/body/absorption';
import { arc, arrow, dot, droplet, number, path, type Brush } from './art';

// The itinerary remains under the small figure. The counters below it
// follow this bite, including the food still too coarse to release gold.
export function journey(c: Brush, j: Journey, p: Organ) {
  const gold = '#ffe184',
    pale = '#aceaed';
  const here = j.stage;
  const challenge = here > 0;
  const progress = here - 1 + Number(!!p.won);
  const entry = ease(p.age / 0.42);
  c.save();
  c.translate(143, 638);
  c.fillStyle = '#0c2f40d9';
  c.beginPath();
  c.roundRect(-137, -30, 274, 109, 30);
  c.fill();
  if (challenge) {
    path(
      c,
      [
        { x: -100, y: 0 },
        { x: 100, y: 0 },
      ],
      '#416169',
      5
    );
    if (progress > 0)
      path(
        c,
        [
          { x: -100, y: 0 },
          { x: -100 + 50 * Math.min(4, progress), y: 0 },
        ],
        gold,
        4
      );
    for (let i = 1; i <= 5; i++) {
      const x = 50 * (i - 3);
      dot(c, '#123543', x, 0, 19);
      const passed = i <= progress;
      arc(c, x, 0, 19, passed ? gold : i === here ? pale : '#70999b', passed || i === here ? 3 : 1.5);
      number(c, i, x, 1, passed ? gold : i === here ? pale : '#70999b', 21);
    }
    dot(c, gold, 50 * (here - 3 - (1 - entry) * (here > 1 ? 1 : 0)), -21, 5);
  } else {
    droplet(c, -65, 0, 16, '#7ee9ff');
    number(c, j.rules.water.needed, -40, 1, pale, 21);
    arrow(c, 0, 0, 0, pale, 30);
    for (let i = 0; i < 5; i++) arc(c, 40 + i * 16, 0, 5.5, i ? '#82aaa7' : gold, 2);
  }
  const reduced = here === 1 ? j.supply(p.marks()[0].count) : j.supply();
  const totalGold = j.rules.nutrients.fractions.length;
  const nutrient = here === 4 && p instanceof Intestine ? p.count : j.gold;
  const water = p instanceof Intestine && p.water ? p.count : 0;
  for (let i = 0; i < j.total; i++) {
    const v = i - totalGold;
    const x = -115 + i * 20 + (v < 0 ? 0 : 10);
    const color = v < 0 ? gold : '#7ce4ff';
    const lit = v < 0 ? i < nutrient : v < water;
    if (lit) dot(c, color, x, 46, 7);
    arc(c, x, 46, 7, lit ? color : '#77979e', 2);
    if (challenge && i < totalGold && i >= reduced) {
      path(
        c,
        [
          { x: x - 5, y: 51 },
          { x: x + 5, y: 41 },
        ],
        '#ff976f',
        3
      );
    }
  }
  c.restore();
}

export function returning(c: Brush, p: Intestine) {
  if (p.age - p.retried >= 1.35) return;
  c.save();
  c.translate(622, 366);
  c.globalAlpha = clamp((1.35 - p.age + p.retried) * 2);
  dot(c, '#103a49d5', 0, 0, 52);
  arc(c, 0, 0, 32, '#ffce86', 6, 0.82, -0.46);
  path(
    c,
    [
      { x: -31, y: -28 },
      { x: -32, y: -6 },
      { x: -12, y: -10 },
    ],
    '#ffce86',
    6
  );
  c.restore();
}
