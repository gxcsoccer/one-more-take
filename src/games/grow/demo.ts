import { begin, move, release, smooth, sprout, step, tip, type Level, type Point } from '../../sim/grow';

// A second, disposable plant plays the three gestures. No preview path,
// cost, elapsed day or star is ever applied to the player's plant.
export function demo(level: Level) {
  const p = sprout(level);
  const first = tip(p.roots[0].path),
    pocket = p.water[0];
  const top = tip(p.shoots[0].path);
  const high = level.light !== 'arc';
  const middle = { x: 0, y: level.light === 'low' ? -166 : -149 };
  const leaf = high ? middle : { x: -17, y: -61 };
  const sideways: [number, number, Point, Point] = [2.38, 3.72, leaf, { x: -163, y: leaf.y - 32 }];
  // On the two shaded hills a low leaf could never earn its first
  // drop. Demonstrate growing into sunlight before pulling sideways.
  const actions: [number, number, Point, Point][] = [
    [0.36, 1.58, first, pocket],
    ...(high
      ? ([
          [2.27, 3.57, top, middle],
          [4.08, 5.24, leaf, sideways[3]],
        ] as (typeof sideways)[])
      : ([sideways, [5.62, 6.91, top, { x: 0, y: level.starter ? -132 : -121 }]] as (typeof sideways)[])),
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
      return 1 - smooth((p.age - 7.45) / 0.68);
    },
    get done() {
      return p.age >= 8.14;
    },
  };
}
