import { complete, type Mark } from '../../sim/body';
import type { WorldFind } from '../../kit/world-finds';
import { arc, dot, number, path, arrow, droplet, type Brush } from './art';
import { example } from './preview';

function picture(c: Brush, name: string, filled: boolean) {
  const gold = filled ? '#ffea8b' : '#f7db91',
    mint = filled ? '#c2fff5' : '#d4e8e7';
  switch (name) {
    case 'grind':
      path(
        c,
        [
          { x: -11, y: 6 },
          { x: -5, y: 9 },
          { x: 7, y: 9 },
          { x: 11, y: 5 },
        ],
        mint,
        3
      );
      arrow(c, 0, -4, 0, gold, 22);
      arrow(c, 0, -4, Math.PI, gold, 22);
      break;
    case 'swipe':
      path(
        c,
        [
          { x: 1, y: -9 },
          { x: 11, y: -9 },
          { x: 11, y: 10 },
        ],
        mint,
        3
      );
      dot(c, gold, -10, 1, 4.5);
      arrow(c, 0, 1, 0, gold, 11);
      break;
    case 'down':
    case 'right':
      if (name === 'down') c.rotate(Math.PI / 2);
      for (const y of [-10, 10]) {
        path(
          c,
          [
            { x: -12, y },
            { x: 12, y },
          ],
          mint,
          1.7
        );
        for (const x of [-7, 7]) dot(c, gold, x, y, 3);
      }
      arrow(c, 0, 0, 0, gold);
      break;
    case 'clockwise':
    case 'anticlockwise':
      if (name === 'anticlockwise') c.scale(-1, 1);
      arc(c, 0, 0, 9.5, mint, 3, 0.8, -0.13);
      path(
        c,
        [
          { x: -8, y: -12 },
          { x: 1, y: -10 },
          { x: -4, y: -3 },
        ],
        gold,
        3
      );
      break;
    case 'upper':
    case 'lower': {
      const s = name === 'upper' ? -1 : 1;
      for (const i of [-1, 1]) {
        path(
          c,
          [
            { x: -11, y: i * 8 },
            { x: 11, y: i * 8 },
          ],
          i === s ? '#fa8074' : '#b476795e',
          4.5
        );
        if (i === s) for (const x of [-6, 6]) dot(c, gold, x, i * 8, 3);
      }
      arrow(c, 0, -s * 1.4, (s * Math.PI) / 2, mint, 9);
      break;
    }
    case 'wet':
    case 'mixed':
      droplet(c, -5, 0, 10, name === 'wet' ? '#78e8ff' : '#a6e991');
      number(c, name === 'wet' ? 6 : 3, 7, 2, gold, 16);
      break;
  }
}

export function find(m: Mark, now: () => number, reduced: boolean): WorldFind {
  return {
    id: m.icon,
    found: complete(m),
    progress: m.count / m.target,
    drawIcon: (c, filled) => picture(c, m.icon, filled),
    onPreview() {
      const from = now();
      return (c) => example(c, m.icon, reduced ? 1.45 : now() - from);
    },
  };
}
