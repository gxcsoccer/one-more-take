import { Group } from 'three';
import { keyPositions } from './rim';
import type { Stage } from '../../kit/stage';
import { point, stockroom } from '../../kit/props/rig';
import { project, node } from './props';
import { light } from './light';
import { puppet } from './puppet';
import { loupe } from './loupe';
import { press } from './press';
import { finder } from './finder';
import { request } from './request';
import type { Film } from './film';

const keys = [
  'player',
  'profile-head',
  'pin-note',
  'teeth',
  'throat',
  'stomach',
  'small-bowel',
  'large-bowel',
  'crumb',
  'drop',
  'grain',
  'biscuit',
  'remnant',
  'velour',
  'cap',
  'books',
  'camera',
  'tripod',
  'shutter',
  'film',
  'easel',
  'loupe',
  'bite',
  'push',
  'mix',
  'absorb',
  'vessel',
  'wring',
  'brief',
  'gust',
];
export async function build(stage: Stage) {
  const stock = await stockroom(stage, ['blackout-stage', 'viewfinder-corner', ...keys.map((n) => 'cookie-' + n)]);
  const load = (name: string) => stock('cookie-' + name);
  light(stage, load, stock('blackout-stage'));
  const company = new Group();
  const start = stage.scene.children.length;
  const p = puppet(stage, load);
  const glass = loupe(stage, load);
  const camera = press(stage, load, p);
  const frame = finder(stage, p, stock);
  const order = request(stage, load);
  await camera.slate.dress();
  camera.slate.paint('');
  // Keep the studio, curtain and lamps for the press. All of the
  // tabletop pieces, including their contact shadows, travel together.
  company.add(...stage.scene.children.slice(start));
  stage.scene.add(company);
  const { duck, box } = camera;
  const at = (target: Parameters<typeof project>[1]) => project(stage, target);
  const points = () => {
    const radius = Math.abs(glass.pixel(9.9, 0).x - glass.pixel().x);
    const shutter = camera.tap();
    const film = camera.photos.map(at);
    const u = radius / 160;
    return {
      organs: p.marks.map(at),
      eye: at(node(p.head, 'Eye')),
      face: at(p.glimmer),
      bite: at(p.marker),
      mouth: p.walk(0, 0),
      neck: [p.walk(1, 0), p.walk(1, 1)],
      lump: at(p.marker),
      outlet: [p.walk(2, 0.84), glass.pixel(-6.48, -2.25)],
      edge: Array.from({ length: 27 }, (_, i) => p.walk(4, i / 26)),
      arms: p.sleeves.map(at),
      arrivals: p.tips.map(at),
      glass: glass.pixel(),
      labels: glass.labels(),
      lead: at(glass.lead),
      radius,
      pin: at(p.note),
      letters: order.centres(),
      pumps: Array.from({ length: 5 }, (_, i) => p.walk(4, 0.025 + (0.79 * i) / 5)),
      pressure: keyPositions(glass.pixel(), radius),
      throat: glass.pixel(5.27, -0.25),
      exit: glass.pixel(5.58, 3.21),
      hat: at(duck.hat),
      duck: at(duck.middle),
      beak: at(duck.beak),
      lens: at(box.lens),
      stand: at(box.axis),
      flash: at(box.flash),
      shutter,
      film,
      sample: { x: shutter.x + 251 * u, y: film[0].y - 3 * u },
      wing: at(duck.tip),
      clap: camera.grip(),
      frame: frame.points(),
      centre: frame.centre(),
    };
  };
  function draw(f: Film, dt: number) {
    camera.draw(f, dt);
    p.pose(f, point(duck.beak));
    glass.draw(f);
    frame.draw(f);
    order.draw(f);
  }
  return { points, draw, camera, glass, p, company, load };
}
export type SetProps = Awaited<ReturnType<typeof build>>;
export type Places = ReturnType<SetProps['points']>;
