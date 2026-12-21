import { post, type Frame, type Piece } from '../../sim/light/optics';
import { card, selection, setMaterial } from '../../sim/light/cards';
import type { Level, Task } from '../../sim/light/trial';

import { travel, pairScale } from '../../sim/light/rail';
import type { Symbol } from '../../sim/light/run';
const wall = 633;

function slide(from: number, to: number, ask: Symbol): Task {
  const frame = (z: number): Frame => ({
    lamp: { d: 75, z, h: 145, size: 0.8 },
    screen: wall,
    pieces: [{ d: 440, z: -2.72, scale: 1, outline: post, sprite: 'post-opaque', opacity: 0.99 }],
  });
  return { axis: 'slide', range: [-152, -152 + travel], start: frame(from), goal: frame(to), ask };
}

// The lamp travels with the pointer. Distances below leave room for
// both ends of the 316-unit track while the tallest shadow fits the cloth.
const start = -149,
  distance = start + 378,
  sourceHeight = 18;
const postHeight = sourceHeight + ((120 - sourceHeight) * (distance - start)) / (wall - start);
const twice = distance - ((wall - distance) * (postHeight - sourceHeight)) / (240 - postHeight);
function lamp(from: number, to: number): Task {
  const frame = (d: number): Frame => ({
    lamp: { d, z: 0, h: sourceHeight, size: 0.29 },
    screen: wall,
    pieces: [{ d: distance, z: 0, scale: postHeight / 215, outline: post, sprite: 'post-opaque', opacity: 0.99 }],
  });
  return {
    axis: 'lamp',
    start: frame(from),
    goal: frame(to),
    range: [start, start + travel],
    ask: to > from ? 'lamp-right' : 'lamp-left',
  };
}
function rise(): Task {
  const frame = (h: number): Frame => ({
    lamp: { d: 36, z: 0, h, size: 0.52 },
    screen: wall,
    pieces: [
      { d: 36 + (wall - 36) / 1.5, z: 0, scale: 200 / 215, outline: post, sprite: 'post-opaque', opacity: 0.99 },
    ],
  });
  return { axis: 'rise', start: frame(120), goal: frame(280), range: [40, 40 + travel], ask: 'raise' };
}
function distances(a: number, b: number, c: number, ratio: number, ask: Symbol): Task {
  const frame = (u: number, v: number): Frame => ({
    lamp: { d: start, z: 0, h: 96, size: 0.4 },
    screen: start + v,
    pieces: [{ d: start + u, z: 0, scale: 143 / 215, outline: post, sprite: 'post-opaque', opacity: 0.99 }],
  });
  return {
    axis: 'distance',
    start: frame(a, b),
    goal: frame(c, c * ratio),
    // Separate the two physical rails even at the closest pair of stops.
    // The controls below them both retain the full touch travel.
    range: [start + 124, start + 412],
    second: [start + 622, wall],
    ask,
  };
}

function turn(a: number, b: number, degrees: number): Task {
  const frame = (i: number, yaw: number): Frame => ({
    lamp: { d: 0, z: 0, h: 145 },
    screen: 594,
    pieces: [{ ...selection[i], yaw }],
  });
  return {
    ask: 'outline',
    start: frame(a, Math.PI / 12),
    goal: frame(b, (degrees * Math.PI) / 180),
    axis: 'turn',
    range: [0, Math.PI / 2],
  };
}

function pair(a: number, b: number, x: number, y: number, ask: Symbol): Task {
  const frame = (u: number, v: number): Frame => ({
    lamp: { d: 0, z: 0, h: 75 },
    screen: 600,
    pieces: [{ ...card('disc', 470, u, 0.48), lift: 71 }, card('arch', 500, v, 0.61)],
  });
  const stop = travel / (2 * pairScale);
  return { axis: 'pair', start: frame(a, b), goal: frame(x, y), range: [-stop, stop], second: [-stop, stop], ask };
}
function material(a: number, b: number, x: number, y: number, ask: Symbol): Task {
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
  return { start: frame(a, b), goal: frame(x, y), axis: 'material', ask, range: [0, 2] };
}

export const levels: Level[] = [
  {
    id: 1,
    comparisons: ['lamp-left', 'lamp-right'],
    stages: [slide(73, -49, 'lamp-left'), slide(-49, 83, 'lamp-right'), slide(83, -71, 'lamp-left')],
  },
  { id: 2, comparisons: ['smaller', 'larger'], stages: [lamp(start, twice), rise(), lamp(twice, start + 135)] },
  {
    id: 3,
    comparisons: ['smaller', 'larger'],
    stages: [
      distances(294, 626, 264, 2.56, 'card-left'),
      distances(303, 774, 311, 2.17, 'screen-left'),
      distances(162, 749, 366, 1.8, 'screen-left'),
    ],
  },
  { id: 4, comparisons: ['face', 'edge'], stages: [turn(2, 0, 54), turn(0, 1, 48), turn(1, 0, 71), turn(0, 2, 62)] },
  {
    id: 5,
    comparisons: ['spread', 'joined'],
    stages: [
      pair(-52, 53, 0, 0, 'pair-in'),
      pair(0, 0, -39.5, 39.5, 'pair-out'),
      pair(-39.5, 39.5, 24, -16, 'pair-in'),
    ],
  },
  {
    id: 6,
    comparisons: ['opaque', 'frost', 'glass'],
    stages: [material(2, 0, 1, 1, 'frost'), material(2, 1, 0, 2, 'opaque'), material(1, 0, 2, 1, 'glass')],
  },
];
