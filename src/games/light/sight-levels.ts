import type { Route, SightLevel, Subject } from '../../sim/light/sight';

const targets: Subject[] = [
  { kind: 'bulb', x: 934, y: 230 },
  { kind: 'vessel', x: 610, y: 287 },
  { kind: 'sphere', x: 888, y: 451 },
];
const seeing: Route[] = [
  {
    targets,
    tools: ['lamp'],
    start: {
      lamp: { x: 170, y: 480 },
      eye: { x: 713, y: 610 },
      gate: { x: 610, y: 364, scale: 0.9 },
    },
    demo: [{ x: 488, y: 580 }],
  },
  {
    targets,
    tools: ['gate'],
    start: {
      lamp: { x: 503, y: 598 },
      eye: { x: 790, y: 518 },
      gate: { x: 591, y: 364, scale: 0.9 },
    },
    demo: [{ x: 625, y: 177.7 }],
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
      rest: { x: 889, y: 537 },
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
      night(['shield'], 470, 576, 341, 143, [{ x: 746, y: 543 }]),
      night(['lamp'], 514, 414, 493, 108, [{ x: 475, y: 571 }]),
      night(['lamp', 'shield'], 155, 455, 343, 119, [
        { x: 463, y: 588 },
        { x: 746, y: 541 },
      ]),
    ],
  },
];
