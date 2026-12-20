import type { Route, SightLevel, Subject } from '../../sim/light/sight';

const targets: Subject[] = [
  { kind: 'bulb', x: 934, y: 230 },
  { kind: 'vessel', x: 610, y: 287 },
  { kind: 'sphere', x: 888, y: 451 },
];
const seeing: Route[] = [
  {
    targets: targets.slice(0, 2),
    tools: ['lamp'],
    start: {
      lamp: { x: 265, y: 254 },
      eye: { x: 713, y: 475 },
      gate: { x: 610, y: 364, scale: 0.9 },
    },
    demo: [{ x: 410, y: 431 }],
  },
  {
    targets,
    tools: ['gate'],
    start: {
      lamp: { x: 550, y: 598 },
      eye: { x: 790, y: 518 },
      gate: { x: 597, y: 382, scale: 0.9 },
    },
    demo: [{ x: 614, y: 195.7 }],
  },
];

function night(tools: Route['tools'], x: number, y: number, top: number, h: number, demo: Route['demo']): Route {
  return {
    tools,
    demo,
    targets: [
      { kind: 'vessel', x: 568, y: 285 },
      { kind: 'sphere', x: 893, y: 335 },
    ],
    start: {
      lamp: { x, y },
      eye: { x: 616, y: 544 },
      gate: { x: 568, y: 350, scale: 0.8 },
      shield: { x: 733, y: top, w: 26, h },
      photo: { x: 889, y: 537 },
    },
  };
}
export const sightLevels: SightLevel[] = [
  { id: 7, sight: true, objectives: ['L01'], par: 92, stages: seeing },
  {
    id: 8,
    sight: true,
    objectives: ['L01', 'L02', 'I04'],
    par: 110,
    stages: [
      night(['shield'], 470, 576, 341, 143, [{ x: 746, y: 555 }]),
      night(['lamp'], 514, 414, 493, 108, [{ x: 495, y: 454 }]),
      night(['lamp', 'shield'], 155, 455, 343, 119, [
        { x: 366, y: 531 },
        { x: 746, y: 465 },
      ]),
    ],
  },
];
