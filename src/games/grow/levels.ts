import type { Level, Oval, Source } from '../../sim/grow';

const rock = (x: number, y: number, rx: number, ry: number): Oval => ({ x, y, rx, ry });
const pool = (x: number, y: number, rx: number, ry: number, seconds: number, spring = false): Source => ({
  x,
  y,
  rx,
  ry,
  seconds,
  spring,
});

const stones = [
  rock(39, 109, 45, 31),
  rock(-214, 109, 34, 28),
  rock(261, 66, 38, 26),
  rock(-318, 58, 50, 24),
  rock(-44, 207, 30, 16),
];
const meadow: Level = {
  id: 1,
  scale: 1,
  day: 43,
  night: 5,
  wall: { x: 215, y: -211 },
  light: 'arc',
  water: [pool(-104, 104, 60, 29, 176, true)],
  rocks: stones,
  goals: [{ x: 0, y: -355 }],
  gust: 0,
  store: 23,
  stemCost: 0.36,
  leaf: 'oval',
};
const deep = pool(-267, 186, 72, 32, 115, true);
const shallow = pool(-104, 104, 53, 24, 34);
const rain = pool(166, 160, 65, 32, 86, true);

// The spring in each landscape stays live after the temporary pools dry up.
// Amounts are seconds of supply once a root first finds that pocket.
export const levels: readonly Level[] = [
  {
    ...meadow,
    starter: true,
    wall: { x: 253, y: -156 },
    water: [...meadow.water, pool(114, 49, 34, 17, 59, true)],
  },
  { ...meadow, id: 2, water: [shallow, deep, rain], leaf: 'lance', store: 25 },
  {
    ...meadow,
    id: 3,
    light: 'low',
    day: 38,
    store: 48,
    stemCost: 0.38,
    leaf: 'heart',
    wall: { x: 203, y: -215 },
    water: [pool(-99, 101, 54, 25, 138, true), rain],
  },
  {
    ...meadow,
    id: 4,
    gust: 20,
    rehearsal: true,
    scale: 1.14,
    store: 36,
    stemCost: 0.29,
    span: 254,
    depth: 239,
    goals: [{ x: -49, y: -416 }],
    rocks: [...stones.slice(0, 4), rock(-153, 177, 62, 26)],
    water: [pool(-104, 104, 53, 24, 137, true), pool(217, 159, 54, 25, 95, true)],
  },
  {
    ...meadow,
    id: 5,
    day: 34,
    store: 48,
    leaf: 'lance',
    stemCost: 0.3,
    mark: 16,
    water: [pool(-90, 87, 41, 20, 18), pool(173, 104, 42, 20, 24), pool(-265, 178, 55, 27, 62, true)],
    rocks: [...stones, rock(100, 181, 38, 25)],
  },
  {
    ...meadow,
    id: 6,
    scale: 1.2,
    store: 35,
    gust: 20,
    day: 39,
    light: 'ridge',
    goals: [
      { x: -127, y: -402 },
      { x: 104, y: -350 },
    ],
    fork: 166,
    wall: { x: 284, y: -248 },
    leaf: 'heart',
    stemCost: 0.226,
    water: [
      pool(-105, 98, 48, 22, 21),
      pool(192, 128, 52, 24, 26),
      pool(-322, 222, 61, 32, 42, true),
      pool(351, 236, 56, 25, 37, true),
    ],
    rocks: [
      rock(58, 111, 54, 37),
      rock(-219, 143, 41, 34),
      rock(308, 92, 50, 31),
      rock(-355, 81, 58, 28),
      rock(180, 230, 45, 31),
      rock(-48, 226, 53, 29),
    ],
  },
];
