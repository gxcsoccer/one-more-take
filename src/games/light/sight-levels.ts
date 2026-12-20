import type { Route, SightLevel, Subject } from '../../sim/light/sight';

const targets: Subject[] = [
  { kind: 'bulb', x: 934, y: 230 },
  { kind: 'vessel', x: 610, y: 287 },
  { kind: 'sphere', x: 888, y: 451 },
];

const seeing: Route[] = [
  {
    targets: targets.slice(0, 2),
    ask: 'vessel',
    tools: ['lamp'],
    start: {
      lamp: { x: 265, y: 254 },
      eye: { x: 713, y: 475 },
      gate: { x: 610, y: 364, scale: 0.9 },
    },
  },
  {
    targets,
    ask: 'sphere',
    tools: ['gate'],
    start: {
      lamp: { x: 550, y: 598 },
      eye: { x: 780, y: 590 },
      gate: { x: 700, y: 339, scale: 0.92 },
    },
  },
];

function night(ask: Route['ask'], tools: Route['tools'], x: number, y: number, top: number, h: number): Route {
  return {
    ask,
    tools,
    targets: [
      { kind: 'vessel', x: 568, y: 285 },
      { kind: 'sphere', x: 893, y: 257 },
    ],
    start: {
      lamp: { x, y },
      eye: { x: 623, y: 601 },
      gate: { x: 568, y: 350, scale: 0.8 },
      shield: { x: 733, y: top, w: 26, h },
      flower: { x: 889, y: 564 },
    },
  };
}
export const sightLevels: SightLevel[] = [
  { id: 7, sight: true, stages: seeing },
  {
    id: 8,
    sight: true,
    stages: [
      night('sphere', ['shield'], 470, 576, 341, 212),
      night('vessel', ['lamp'], 514, 414, 493, 108),
      night('sphere', ['lamp', 'shield'], 155, 455, 343, 143),
    ],
  },
];
