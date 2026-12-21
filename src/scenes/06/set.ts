import { Group } from 'three';
import type { Stage } from '../../kit/stage';
import { stockroom } from '../../kit/props/rig';
import { Clapper } from '../../kit/props/clapper';
import { returnRig } from './return';
import { theatre } from './theatre';
import { apparatus } from './machine';
import { magician } from './magician';
import { waterJug } from './jug';
import { light } from './lighting';
import { v, prop, node, shadow, project, align, bridge } from './props';
import { rim } from '../../sim/hat';
import { lampDelay, lerp, type Pose } from './pose';

const parts = [
  'bridge',
  'chamber',
  'chill',
  'clock',
  'collar',
  'column',
  'curtain',
  'gauge-ring',
  'heat',
  'ice',
  'key',
  'lift',
  'rostrum',
  'silk',
  'silver-pin',
  'stand',
  'stars',
  'thermo',
  'water',
  'whiskers',
];

export async function build(stage: Stage) {
  const { scene } = stage;
  const get = await stockroom(stage, ['soundstage', ...parts.map((n) => 'hat-' + n)]);
  const load = (name: string) => get('hat-' + name);
  const back = get('soundstage');
  const { stars, follow } = light(stage, load, back);
  const firstProp = scene.children.length;
  const machine = apparatus(stage, load);
  const rig = theatre(stage);
  const reverse = returnRig(stage);
  const duck = magician(stage, load);
  const pour = waterJug(scene, duck.tip, node(machine.water, 'Surface'));
  const wings = [load('curtain'), load('curtain')];
  scene.add(...wings);
  wings[0].scale.set(-1.689, 1.482, 1);
  wings[1].scale.set(1, 1.482, 1);
  const clock = prop(scene, load('clock'), 'Centre', v(26.211078, 26.381, 6.516));
  const lamps = Array.from({ length: 12 }, (_, i) => node(clock, 'Lamp' + (i + 1)));
  const hot = prop(scene, load('heat'), 'Desk', v(-15.899793, 0, 38.927));
  const cold = prop(scene, load('chill'), 'Desk', v(17.424441, 0, 38.927));
  for (const [key, x, z] of [
    [hot, -15.899793, 38.927],
    [cold, 17.424441, 38.927],
  ] as const) {
    key.scale.setScalar(1.19);
    align(key, 'Desk', v(x, 0, z));
  }
  const flame = node(hot, 'Key'),
    snow = node(cold, 'Key');
  const warmHit = node(hot, 'Press'),
    coldHit = node(cold, 'Press');
  const clap = new Clapper(stage, { x: 0.38, z: 43.62, turn: -0.086, rest: 0.47, ready: 0.502 }, () => '');
  let slatePoint = clap.grip;
  await clap.dress();
  clap.paint('');
  let lastSlate = -1,
    raised = false,
    slate = false;
  const duckPoint = (x: number, y: number) => {
    const pt = duck.body.localToWorld(v(x, y, 0));
    return stage.toClient(pt.x, pt.y, pt.z);
  };
  for (const base of [hot, cold]) shadow(stage, base.position, 11, 10);
  const slateShadow = shadow(stage, v(0.38, 0, 36.42), 14, 7);
  const silver = node(machine.pin, 'Shaft');
  const onShaft = () => {
    const pos = silver.localToWorld(v(0, 4.14, 0));
    return stage.toClient(pos.x, pos.y, pos.z);
  };
  let tapped = false;
  const targets = [node(machine.ring, 'Face'), node(machine.column, 'Meniscus'), node(machine.chamber, 'Tag')];
  const company = new Group();
  company.add(...scene.children.slice(firstProp));
  scene.add(company);
  return {
    load,
    back,
    company,
    machine,
    duck,
    stars,
    clap,
    points() {
      return {
        heat: project(stage, warmHit),
        cold: project(stage, coldHit),
        clap: slatePoint,
        raised,
        slate,
        tip: project(stage, duck.tip),
        ...rig.points(),
        reverse: machine.pin.visible ? null : reverse.points(),
        // Point to the top of the tray. Its mounting socket is lower
        // and would put the glint over the printed temperature.
        parts: [...targets.map((o) => project(stage, o)), stage.toClient(bridge.x, rim, bridge.z), onShaft()],
        pin: project(stage, node(machine.pin, 'Tongue')),
        duck: project(stage, node(duck.hair, 'Catch')),
        head: duckPoint(2.6, 12.3),
        belly: duckPoint(-1.5, 5),
        hat: project(stage, node(machine.lift, 'Top')),
        sign: project(stage, node(machine.sign, 'Read')),
        clock: project(stage, node(clock, 'Centre')),
        bulbs: lamps.map((l) => project(stage, l)),
        level: reverse.level(),
        star: project(stage, node(machine.dais, 'Medallion')),
        globe: project(stage, node(machine.pin, 'Finial')),
        brim: project(stage, node(machine.silk, 'Deck')),
        vial: stage.toClient(-21.2531, 11.76, 13.22),
        vent: project(stage, node(machine.column, 'Top')),
        mark: stage.toClient(-0.28, 9.1, 27.47),
        surface: project(stage, node(machine.water, 'Surface')),
        edge: project(stage, node(machine.ice, 'Edge')),
        duct: project(stage, node(machine.chamber, 'Pointer')),
        carpet: project(stage, node(machine.dais, 'Bow')),
      };
    },
    draw(p: Pose, dt: number) {
      machine.draw(p);
      rig.draw(p);
      reverse.draw(p);
      duck.draw(p);
      pour(p.s);
      follow.intensity = Math.max(3.8 * p.curtain, 1.27 * p.turn + 0.62 * p.applause);
      for (const [i, w] of wings.entries()) {
        w.visible = p.curtain > 0.001;
        if (w.visible)
          align(w, 'Rail', v(lerp(i ? 47.586 : -47.586, 27.55 + (i ? 5.948 : -5.948), p.curtain), -20.609, 30.67));
      }
      const tap = p.tapAge >= 0.69 && p.tapAge < 3.92 && (p.tapAge - 0.69) % 1.31 < 0.54;
      if ((tap && !tapped) || (lastSlate < 0 && p.slate >= 0)) clap.clap();
      tapped = tap;
      raised = p.raised > 0.34;
      slate = p.boardVisible;
      const slateX = lerp(0.38, 6.6, p.raised);
      slateShadow.visible = slate;
      slateShadow.position.set(slateX, 0, 36.42 + 1.52 * p.raised);
      clap.place(slateX, 40.53 - 2.57 * p.raised);
      clap.update(dt, p.time, slate, p.ready || p.arrow || (p.slate >= 0 && p.slate < 0.18));
      slatePoint = clap.lay(lerp(Math.PI / 2, 0.176, p.raised));
      lastSlate = p.slate;
      clock.visible = p.timer > 0 || p.expired;
      clock.position.y = 20.942 + 0.91 * p.hoist + 1.82 * Math.max(0, p.hoist - 1);
      clock.position.x = 26.211078 - 32.74 * p.hoist;
      lamps.forEach((l, i) => (l.visible = i < p.lights && p.earned <= i * lampDelay));
      flame.position.z = -0.332 * p.heat;
      snow.position.z = -0.332 * p.chill;
    },
  };
}
export type SetPiece = Awaited<ReturnType<typeof build>>;
export type Positions = ReturnType<SetPiece['points']>;
