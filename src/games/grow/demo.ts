import { begin, move, release, smooth, sprout, step, tip, type Level, type Point } from '../../sim/grow';

// A second, disposable plant plays the three gestures. No preview path,
// cost, elapsed day or star is ever applied to the player's plant.
export function demo(level: Level) {
  const p = sprout(level);
  const first = tip(p.roots[0].path),
    pocket = p.water[0];
  const top = tip(p.shoots[0].path);
  const lift = level.light === 'low' ? -174 : -116;
  const middle = { x: -9, y: lift },
    end = { x: -146, y: lift - 40 };
  const actions: [number, number, Point, Point][] = [
    [0.37, 1.39, first, pocket],
    [1.96, 2.86, top, middle],
    [3.09, 3.87, middle, end],
  ];
  let hand = { x: first.x, y: first.y, alpha: 0 };
  function tick() {
    const t = p.age;
    let active = false;
    for (const [start, finish, a, b] of actions) {
      if (t < start - 0.15 || t > finish + 0.19) continue;
      const k = smooth((t - start) / (finish - start));
      const pos = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      hand = { ...pos, alpha: 0.82 * smooth((t - start + 0.15) / 0.14) * (1 - smooth((t - finish + 0.09) / 0.28)) };
      active = t >= start && t <= finish;
      if (active) {
        if (!p.drag) begin(p, a);
        move(p, pos);
      }
    }
    if (!active) release(p);
    step(p);
  }
  return {
    p,
    tick,
    get hand() {
      return hand;
    },
    get alpha() {
      return 0.74 * smooth(p.age / 0.38) * (1 - smooth((p.age - 5.21) / 0.58));
    },
    get done() {
      return p.age >= 5.8;
    },
  };
}
