import { post, type Frame, type Piece } from '../../sim/light/optics';
import { card, selection, setMaterial } from '../../sim/light/cards';
import type { Level, Task } from '../../sim/light/trial';

const table = (z: number): Frame => ({
  lamp: { d: 0, z, h: 145 },
  screen: 594,
  pieces: [{ d: 293, z: -2.72, scale: 1, outline: post, sprite: 'post-opaque', opacity: 0.99 }],
});
const slide = (from: number, to: number): Task => ({
  start: table(from),
  goal: table(to),
  range: [-86, 86],
  axis: 'slide',
});

// First double a 120 cm shadow, then raise the light to shorten it.
// The lamp still has room to travel in both directions at every match.
const distance = 216,
  wall = 594;
const postHeight = 40 + (80 * distance) / wall;
const twice = distance - ((wall - distance) * (postHeight - 40)) / (240 - postHeight);
const higher = postHeight - ((160 - postHeight) * (distance - twice)) / (wall - distance);

function experiment(axis: 'lamp' | 'rise', from: number, to: number, fixed: number): Task {
  const frame = (k: number): Frame => ({
    lamp: { d: axis === 'rise' ? fixed : k, z: 0, h: axis === 'rise' ? k : fixed, size: 0.34 },
    screen: wall,
    pieces: [{ d: distance, z: 0, scale: postHeight / 215, outline: post, sprite: 'post-opaque', opacity: 0.99 }],
  });
  return { start: frame(from), goal: frame(to), axis, range: axis === 'rise' ? [36, 68] : [0, 182] };
}

// The first two outlines each have a solution with either handle alone.
// The last starts with a small gap and needs both a nearer card and a
// farther screen. The lamp never moves during these three experiments.
function distances(a: number, b: number, u: number, v: number): Task {
  const span = 1.44;
  const frame = (x: number, y: number): Frame => ({
    lamp: { d: 0, z: 0, h: 96 },
    screen: 424 * span ** y,
    pieces: [{ d: 170 * span ** x, z: 0, scale: 153 / 215, outline: post, sprite: 'post-opaque', opacity: 0.99 }],
  });
  return {
    start: frame(a, b),
    goal: frame(u, v),
    axis: 'distance',
    range: [170, 170 * span],
    second: [424, 424 * span],
  };
}

function turn(a: number, b: number, degrees: number): Task {
  const frame = (i: number, yaw: number): Frame => ({
    lamp: { d: 0, z: 0, h: 145 },
    screen: 594,
    pieces: [{ ...selection[i], yaw }],
  });
  return { start: frame(a, 0), goal: frame(b, (degrees * Math.PI) / 180), axis: 'turn', range: [0, Math.PI / 2] };
}
function pair(a: number, b: number, x: number, y: number): Task {
  const frame = (u: number, v: number): Frame => ({
    // The high stand leaves daylight between the starting silhouettes.
    // Bring the disc towards the lamp and the arch towards the screen to join them.
    lamp: { d: -101, z: 0, h: 40 },
    screen: 611,
    pieces: [card('disc', u, -8.5, 0.35), { ...card('arch', v, 25, 0.68), lift: 44 }],
  });
  return { start: frame(a, b), goal: frame(x, y), axis: 'pair', range: [73, 191], second: [266, 372] };
}
function material(a: number, b: number, x: number, y: number): Task {
  const frame = (u: number, v: number): Frame => {
    const pieces: Piece[] = [
      { d: 218, z: -23, outline: post, sprite: 'post', scale: 0.74, opacity: 0 },
      {
        d: 328,
        z: 18,
        outline: [
          [-73, 0],
          [-73, 181],
          [-66, 188],
          [66, 188],
          [73, 181],
          [73, 0],
        ],
        sprite: 'panel',
        scale: 0.851,
        opacity: 0,
      },
    ];
    setMaterial(pieces[0], u);
    setMaterial(pieces[1], v);
    return { lamp: { d: 0, z: 0, h: 108 }, screen: 594, pieces };
  };
  return { start: frame(a, b), goal: frame(x, y), axis: 'material', range: [0, 2] };
}
export const levels: Level[] = [
  { id: 1, stages: [slide(54, -16), slide(-16, 46), slide(46, -48)] },
  {
    id: 2,
    stages: [
      experiment('lamp', 0, twice, 40),
      experiment('rise', 40, higher, twice),
      experiment('lamp', twice, 89, higher),
    ],
  },
  {
    id: 3,
    stages: [distances(0.75, 0.23, 0.59, 0.41), distances(0.19, 0.76, 0.41, 0.59), distances(0.86, 0.14, 0.29, 0.71)],
  },
  { id: 4, stages: [turn(2, 0, 54), turn(0, 0, 72), turn(0, 1, 48), turn(1, 2, 62)] },
  { id: 5, stages: [pair(191, 266, 102, 345), pair(102, 345, 146, 315), pair(146, 315, 113, 291)] },
  { id: 6, stages: [material(2, 0, 0, 1), material(0, 1, 1, 2), material(1, 2, 0, 1)] },
];
