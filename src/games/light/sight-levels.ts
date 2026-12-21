import type { Route, SightLevel, Subject } from '../../sim/light/sight';
const vase = (x: number, y: number): Subject => ({ x, y, kind: 'vessel' });
const ball = (x: number, y: number): Subject => ({ x, y, kind: 'sphere' });
const seeing: Route[] = [
  {
    targets: [{ kind: 'bulb', x: 937, y: 208 }, vase(598, 270), ball(937, 429)],
    ask: 'sphere',
    examples: [null, { lamp: { x: 462, y: 526 } }],
    tools: ['lamp'],
    start: {
      gate: { x: 598, y: 353, scale: 0.94 },
      eye: { x: 761, y: 609 },
      lamp: { x: 265, y: 390 },
      baffle: { x: 664, y: 509, w: 23, h: 161 },
      spread: [-75, -7],
    },
  },
  {
    targets: [vase(570, 260), ball(887, 442)],
    ask: 'vessel',
    examples: [{ gate: { x: 535, y: 98 } }, { gate: { x: 593, y: 98 } }],
    tools: ['gate'],
    start: {
      gate: { x: 525, y: 382, scale: 1.26 },
      eye: { x: 772, y: 565 },
      lamp: { x: 552, y: 595 },
      spread: [-89, -10],
    },
  },
  {
    targets: [ball(518, 261), vase(886, 375)],
    ask: 'sphere',
    examples: [null, { lamp: { x: 390, y: 475 } }],
    tools: ['lamp'],
    start: {
      gate: { x: 518, y: 338, scale: 0.9 },
      eye: { x: 694, y: 529 },
      lamp: { x: 300, y: 580 },
      baffle: { x: 604, y: 462, w: 24, h: 194 },
      spread: [-72, -6],
    },
  },
];
// Looking through two distinct openings bounds the working area of the
// lamp without an invisible exclusion zone along any edge of the room.
function night(both: boolean): Route {
  return {
    targets: [vase(568, 285), both ? ball(934, 318) : ball(898, 401)],
    examples: [
      { lamp: { x: 425, y: 538 }, ...(both && { shield: { x: 870, y: 527 } }) },
      { lamp: { x: 478, y: 472 }, ...(both && { shield: { x: 870, y: 527 } }) },
    ],
    ask: both ? 'sphere' : 'vessel',
    tools: both ? ['lamp', 'shield'] : ['lamp'],
    start: {
      gate: { x: 583, y: 350, scale: 0.92 },
      eye: both ? { x: 675, y: 602 } : { x: 817, y: 597 },
      lamp: both ? { x: 173, y: 540 } : { x: 494, y: 431 },
      baffle: both ? { x: 787, y: 391, w: 18, h: 47 } : { x: 809, y: 434, w: 18, h: 36 },
      spread: [-78, -5],
      shield: both ? { x: 860, y: 315, w: 19, h: 170 } : { x: 681, y: 480, w: 24, h: 130 },
      opening: both ? 157 : undefined,
      flower: both ? { x: 947, y: 507 } : { x: 922, y: 499 },
    },
  };
}
export const sightLevels: SightLevel[] = [
  { id: 7, sight: true, comparisons: ['blocked', 'seen'], stages: seeing },
  {
    id: 8,
    sight: true,
    comparisons: ['by-shield', 'by-lamp'],
    stages: [
      {
        tools: ['shield'],
        ask: 'vessel',
        examples: [{ shield: { x: 746, y: 605 } }, null],
        targets: [vase(568, 285), ball(893, 257)],
        start: {
          lamp: { x: 470, y: 576 },
          eye: { x: 623, y: 601 },
          gate: { x: 568, y: 350, scale: 0.8 },
          shield: { x: 733, y: 341, w: 26, h: 212 },
          flower: { x: 889, y: 564 },
          spread: [-87, 27],
        },
      },
      night(false),
      night(true),
    ],
  },
];
