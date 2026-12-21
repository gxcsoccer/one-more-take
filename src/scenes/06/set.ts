import type { Stage } from '../../kit/stage';
import { stockroom } from '../../kit/props/rig';
import { Clapper } from '../../kit/props/clapper';
import { apparatus } from './machine';
import { magician } from './magician';
import { light } from './lighting';
import { v, prop, node, shadow, project, align, bridge } from './props';
import { rim } from '../../sim/hat';
import { ease, lerp, type Pose } from './pose';
import { clapAt } from './rules';

const parts = [
  'bridge',
  'chamber',
  'chill',
  'clock',
  'collar',
  'column',
  'curtain',
  'fork',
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
  const { stars, follow } = light(stage, load, get('soundstage'));
  const machine = apparatus(stage, load);
  const duck = magician(stage, load);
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
  const clap = new Clapper(stage, { x: 0.38, z: 43.62, turn: -0.086, rest: 0.52, ready: 0.739 }, () => '');
  let slatePoint = clap.grip;
  await clap.dress();
  clap.paint('');
  let lastSlate = -1;
  const duckPoint = (x: number, y: number) => {
    const pt = duck.body.localToWorld(v(x, y, 0));
    return stage.toClient(pt.x, pt.y, pt.z);
  };
  for (const base of [hot, cold]) shadow(stage, base.position, 11, 10);
  shadow(stage, v(0.38, 0, 40.42), 15, 8);
  const silver = node(machine.pin, 'Shaft');
  const onShaft = () => {
    const pos = silver.localToWorld(v(0, 4.14, 0));
    return stage.toClient(pos.x, pos.y, pos.z);
  };
  const targets = [node(machine.ring, 'Face'), node(machine.column, 'Meniscus'), node(machine.chamber, 'Tag')];
  return {
    machine,
    duck,
    stars,
    clap,
    points() {
      return {
        heat: project(stage, warmHit),
        cold: project(stage, coldHit),
        clap: slatePoint,
        // Point to the top of the tray. Its mounting socket is lower
        // and would put the glint over the printed temperature.
        parts: [...targets.map((o) => project(stage, o)), stage.toClient(bridge.x, rim, bridge.z), onShaft()],
        pin: project(stage, node(machine.pin, 'Tongue')),
        fork: project(stage, node(machine.linkage, 'Gap')),
        duck: project(stage, node(duck.hair, 'Catch')),
        head: duckPoint(2.6, 12.3),
        belly: duckPoint(-1.5, 5),
        hat: project(stage, node(machine.lift, 'Top')),
        sign: project(stage, node(machine.sign, 'Read')),
        clock: project(stage, node(clock, 'Centre')),
        star: project(stage, node(machine.dais, 'Medallion')),
        globe: project(stage, node(machine.pin, 'Finial')),
        brim: project(stage, node(machine.silk, 'Deck')),
        vial: stage.toClient(-21.2531, 11.76, 13.22),
        vent: project(stage, node(machine.column, 'Top')),
        duct: project(stage, node(machine.chamber, 'Pointer')),
        carpet: project(stage, node(machine.dais, 'Bow')),
      };
    },
    draw(p: Pose, dt: number) {
      machine.draw(p);
      duck.draw(p);
      follow.intensity = Math.max(3.8 * p.curtain, 1.27 * p.turn + 0.62 * p.applause);
      for (const [i, w] of wings.entries()) {
        w.visible = p.curtain > 0.001;
        if (w.visible)
          align(w, 'Rail', v(lerp(i ? 47.586 : -47.586, 27.55 + (i ? 5.948 : -5.948), p.curtain), -20.609, 30.67));
      }
      const rising = p.slate >= 0;
      if (rising !== lastSlate >= 0) clap.paint(rising ? '06' : '');
      if (lastSlate < clapAt - 0.1 && p.slate >= clapAt - 0.1) clap.clap();
      const up = ease(p.slate / 0.32) * (1 - ease((p.slate - 0.68) / 0.49));
      const elapsed = rising ? Math.min(dt, p.slate - lastSlate) : dt;
      clap.update(elapsed, p.time, true, rising && p.slate < clapAt + 0.15);
      slatePoint = clap.lay(lerp(Math.PI / 2, 0.176, up));
      lastSlate = p.slate;
      clock.visible = p.timer > 0;
      clock.position.y = 26.381 - 5.439 + 16 * p.hoist;
      clock.position.x = lerp(26.211078, 6.372961, p.clock);
      lamps.forEach((l, i) => (l.visible = i < p.lights));
      flame.position.z = -0.332 * p.heat;
      snow.position.z = -0.332 * p.chill;
    },
  };
}
export type SetPiece = Awaited<ReturnType<typeof build>>;
export type Positions = ReturnType<SetPiece['points']>;
