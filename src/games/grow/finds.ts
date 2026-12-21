import { begin, deepWater, mark, move, release, smooth, sprout, step, tip, type Plant } from '../../sim/grow';
import type { View } from '../../kit/world-scene';
import type { WorldFind } from '../../kit/world-finds';
import { arc, dot, type Art, type Brush } from './art';
import { paint, seed } from './plant';
import type { waterPockets } from './land';

// A cutaway with its own plant. All six previews use the same soil,
// so the hand never gives away a route through the player's rocks.
export function example(p: Plant, sugar: boolean) {
  const q = sprout({
    ...p.level,
    starter: sugar,
    rocks: [],
    gust: 0,
    light: 'arc',
    wall: { x: 690, y: -160 },
    water: [
      { x: -61, y: 148, rx: 60, ry: 25, seconds: 90, spring: true },
      { x: 99, y: 48, rx: 44, ry: 20, seconds: 90, spring: true },
    ],
    store: mark(p) - 1.5,
  });
  const start = tip(q.roots[0].path),
    goal = q.water[0];
  function hand() {
    const k = smooth((q.age - 0.18) / 1.1);
    return { x: start.x + (goal.x - start.x) * k, y: start.y + (goal.y - start.y) * k };
  }
  return {
    plant: q,
    tick() {
      if (!sugar) {
        if (q.age < 1.33) {
          if (!q.drag) begin(q, start);
          move(q, hand());
        } else if (q.drag) release(q);
      }
      step(q);
    },
    paint(c: Brush, art: Art, v: View, pool: ReturnType<typeof waterPockets>) {
      c.fillStyle = '#09243475';
      c.fillRect(-v.left / v.scale, -v.top / v.scale, v.width / v.scale, v.height / v.scale);
      const k = Math.min(1.5, v.width / v.scale / 435, v.playBottom / v.scale / 515);
      c.translate(0, (v.playBottom * 0.5 - v.top) / v.scale + 20 / v.unit);
      c.scale(k, k);
      c.translate(0, -30);
      c.beginPath();
      c.roundRect(-189, -153, 378, 366, 41);
      c.fillStyle = '#173c4af5';
      c.fill();
      c.strokeStyle = '#b6f3e6';
      c.lineWidth = 3;
      c.stroke();
      c.clip();
      c.fillStyle = '#825447';
      c.fillRect(-190, 0, 380, 215);
      c.fillStyle = '#87b968';
      c.fillRect(-190, -6, 380, 10);
      c.globalAlpha *= 0.85;
      for (const w of q.water) pool(c, w, q.age);
      paint(c, art, q, true);
      seed(c, art, q);
      if (sugar) {
        art.draw(c, 'sun', -101, -90, 0.6);
        if (q.store >= mark(q)) arc(c, 0, 0, 45 + q.age * 6, '#fff4a6', 3);
      } else {
        const { x, y } = hand();
        art.draw(c, 'hand', x, y, 0.7, 0.7, 1 - smooth((q.age - 1.31) / 0.42));
      }
    },
  };
}
function rootIcon(c: Brush, filled: boolean) {
  c.strokeStyle = filled ? '#fff8d2' : '#b8dce3';
  c.lineWidth = 2.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-12, -10);
  c.lineTo(12, -10);
  c.moveTo(0, -10);
  c.bezierCurveTo(-10, -4, 6, 1, 0, 9);
  c.moveTo(-3, -4);
  c.lineTo(-9, 0);
  c.stroke();
  c.fillStyle = '#58cef7';
  c.beginPath();
  c.ellipse(0, 10, 10, 4, 0, 0, Math.PI * 2);
  c.fill();
  dot(c, '#ffffd6', 1, 8, 2);
}
export function finds(
  p: Plant,
  drop: (c: Brush) => void,
  preview: (sugar: boolean) => (c: Brush) => void
): WorldFind[] {
  return [
    {
      id: 'root',
      get found() {
        return !!deepWater(p);
      },
      get mark() {
        return deepWater(p)?.contact;
      },
      drawIcon: rootIcon,
      onPreview: () => preview(false),
    },
    {
      id: 'sugar',
      get found() {
        return !!p.won && p.store >= mark(p);
      },
      get progress() {
        return p.store / mark(p);
      },
      mark: { x: 0, y: 0 },
      drawIcon: drop,
      onPreview: () => preview(true),
    },
  ];
}
