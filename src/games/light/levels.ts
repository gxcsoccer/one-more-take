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
  range: [-87, 93],
  axis: 'slide',
});

// H = post + (post - lamp) · (screen - post distance) / (post distance - lamp distance).
// The stop at 350 doubles the 175 cm start and keeps the lamp clear of the card.
const postHeight = 60 + (115 * 360) / 594;
const twice = 360 - (234 * (postHeight - 60)) / (350 - postHeight);
function experiment(axis: 'lamp' | 'rise' | 'object' | 'wall', from: number, to: number, fixed: number): Task {
  const frame = (k: number): Frame => {
    const beam = axis === 'lamp' || axis === 'rise';
    const lamp = beam
      ? { d: axis === 'rise' ? fixed : k, z: 0, h: axis === 'rise' ? k : fixed, size: 60 / 145 }
      : { d: 0, z: 0, h: 97 };
    const screen = beam ? 594 : axis === 'wall' ? k : fixed;
    return {
      lamp,
      screen,
      pieces: [
        {
          d: beam ? 360 : axis === 'wall' ? fixed : k,
          z: 0,
          scale: (beam ? postHeight : 166) / 215,
          outline: post,
          sprite: 'post-opaque',
          opacity: 0.99,
        },
      ],
    };
  };
  const range: [number, number] =
    axis === 'lamp'
      ? [0, twice]
      : axis === 'rise'
        ? [60, 128]
        : axis === 'object'
          ? [155, Math.min(fixed - 204, 380)]
          : [Math.max(fixed + 207, 418), 600];
  return { start: frame(from), goal: frame(to), axis, range };
}

function turn(a: number, angle: number, b: number, goal: number): Task {
  const frame = (i: number, yaw: number): Frame => ({
    lamp: { d: 0, z: 0, h: 145 },
    screen: 594,
    pieces: [{ ...selection[i], yaw }],
  });
  return { start: frame(a, angle), goal: frame(b, goal), axis: 'turn', range: [0, Math.PI / 2] };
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
const edge = Math.PI / 2;
export const levels: Level[] = [
  { id: 1, objectives: ['L02'], par: 75, stages: [slide(54, -18.5), slide(-18.5, 69), slide(69, -74)] },
  {
    id: 2,
    objectives: ['L04', 'L05', 'I03'],
    par: 95,
    stages: [experiment('lamp', 0, twice, 60), experiment('rise', 60, 101, twice), experiment('lamp', twice, 122, 101)],
  },
  {
    id: 3,
    objectives: ['L04', 'L05', 'I03'],
    par: 100,
    stages: [
      experiment('object', 360, 174, 594),
      experiment('wall', 594, 451, 174),
      experiment('object', 174, 235, 451),
      experiment('wall', 451, 579, 235),
    ],
  },
  {
    id: 4,
    objectives: ['L03'],
    par: 95,
    stages: [turn(2, 0.6, 0, 0), turn(0, 0, 0, edge), turn(0, edge, 1, 0), turn(1, 0, 2, 0)],
  },
  {
    id: 5,
    objectives: ['L03'],
    par: 105,
    stages: [pair(191, 266, 78, 360), pair(78, 360, 130, 328), pair(130, 328, 88, 270)],
  },
  { id: 6, objectives: ['L02'], par: 100, stages: [material(2, 0, 0, 1), material(0, 1, 1, 0), material(1, 0, 2, 1)] },
];
