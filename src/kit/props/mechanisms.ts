import * as THREE from 'three';
import { lerp, parts, smooth, type Part, type V } from '../../sim/stunt';
import type { Stage } from '../stage';
import { colour, title, type Toys } from './circus';
import { cable, sockets, type Wiring } from './plugs';
import { between, hook, mount } from './rig';
import { spare } from './spares';
import { group, oval } from './workshop';

export interface Drive {
  fault: Part | null; effort: number; clock: number; speed: number; cover: number;
  lead?: Wiring; cue?: Part; carry?: 'food' | 'air'; solo?: Part; show?: Part; action?: number;
}
export function mechanisms(stage: Stage, stock: Toys, torso: THREE.Group, arm: THREE.Object3D) {
  const loc: V[] = [[-5.62, -1.06, 4.197], [-5.854, 3.355, 5.147], [-.469, 3.118, 4.967],
    [5.376, 3.208, 4.365], [5.465, -1.138, 4.744]];
  const units = {} as Record<Part, THREE.Group>, hoses = {} as Record<Part, THREE.Object3D>;
  const centres = {} as Record<Part, THREE.Object3D>;
  parts.forEach((key, i) => {
    const pin = hook(torso, title(key) + 'Mount', ...loc[i]), unit = stock(key);
    if (!unit.children.length) spare(unit, key);
    units[key] = mount(pin, unit, 'Mount');
    hoses[key] = hook(unit, 'Hose');
    centres[key] = group(pin, 0, 0, 1.3);
  });
  const plugs = sockets(stage, stock, torso, hoses);
  const { air, food, pump, reel, frame } = units;
  const folds = hook(air, 'Pleats'), handle = hook(air, 'Handle'), horn = hook(air, 'Horn');
  const nutrient = hook(food, 'Nutrient');
  const wheel = hook(food, 'Grinder'), biscuit = hook(food, 'Biscuit'), crumbs = hook(food, 'Crumbs');
  const piston = hook(pump, 'Piston'), circuit = hook(pump, 'Circuit');
  const beads = [1, 2, 3].map(i => hook(pump, 'Bead' + i));
  const points: V[] = hook(pump, 'stunt-pump').userData.loop ?? [[0, -2, 0], [3, 0, 0], [0, 2, 0], [-3, 0, 0]];
  const loop = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), true);
  const upper = hook(frame, 'Upper'), lower = hook(frame, 'Lower'), catchPin = hook(frame, 'Catch');
  const winding = hook(reel, 'Spool'), a = hook(reel, 'TakeUp', -2, 0, 1), b = hook(frame, 'Pull', 1, 0, 1);
  const rope = cable(torso, .189, colour.reel);
  rope.material.emissive.setHex(0x074b14);
  const flow = [
    [hook(air, 'Exchange'), hook(pump, 'OxygenIn'), 0x79eeff],
    [hook(food, 'Absorption'), hook(pump, 'NutrientIn'), 0xffc821],
    [hook(pump, 'ToArm'), arm, 0xfff7c4],
  ] as const;
  const dots = flow.map(([, , c]) => oval(torso, new THREE.MeshBasicMaterial({ color: c }), 0, 0, 0, .62, .62, .62));
  const vessel = cable(torso, .314, 0xca142b);
  const roots = hook(torso, 'ShoulderR');
  const gust = Array.from({ length: 4 }, () => oval(torso, 0xa6f0ff, 0, 0, 0, .47, .32, .32));
  function drive(f: Drive) {
    const { clock: t, speed, fault, solo, show, effort, action = 0 } = f;
    const run = (k: Part) => fault !== k && (!solo || k === solo);
    const airPhase = show === 'air' ? action * Math.PI * 2 : t * 4.23 * speed;
    const breath = run('air') ? f.cue === 'air' ? .16 * (1 + Math.sin(t * 9)) : .5 - .5 * Math.cos(airPhase) : 0;
    folds.scale.x = .616 + .426 * breath;
    handle.position.x = -2.111 + 4.111 * folds.scale.x;
    const cycling = !run('food') || f.cue === 'food' ? 0 : show === 'food' ? action : (t * .175) % 1;
    wheel.rotation.z = cycling * 6.28;
    biscuit.scale.setScalar(1 - .93 * smooth((cycling - .17) / .35) +
      (show === 'food' ? 0 : .93 * smooth((cycling - .84) / .16)));
    nutrient.visible = cycling > .29 && (show !== 'food' || cycling < .42);
    biscuit.visible = f.cue !== 'food' && (show !== 'food' || action >= .215 || !run('food'));
    crumbs.visible = cycling > .23 && cycling < .85;
    const source = f.carry === 'food' ? 1 : 0;
    const start = flow[source][1].userData.phase ?? .513, gate = flow[2][0].userData.phase ?? .252;
    const passing = (1 + gate - start) * action / .364;
    const phase = run('pump') ? f.cue === 'pump' ? .024 * Math.sin(t * 5) : show === 'pump' ? passing : t * speed * .46 : 0;
    piston.position.x = lerp(-1.137, 1.118, .5 - .5 * Math.cos(phase * Math.PI * 4));
    beads.forEach(bead => {
      loop.getPointAt(THREE.MathUtils.euclideanModulo((bead.userData.phase || 0) + phase, 1), bead.position);
      bead.position.z += bead.userData.front || 0;
    });
    const taut = run('reel') && f.cue !== 'reel' ? effort : 0;
    const pull = fault === 'frame' || f.cue === 'frame' ? 0 : taut;
    upper.rotation.z = -lerp(.3585, .1035, pull);
    lower.rotation.z = -upper.rotation.z;
    catchPin.position.z = -.083 - (fault === 'frame' ? .312 : 0);
    frame.rotation.z = f.cue === 'frame' ? .211 * Math.sin(t * 19) : 0;
    winding.rotation.x = 3.83 * taut;
    const from = between(torso, a), to = between(torso, b), mid = from.clone().lerp(to, .49);
    mid.y -= (f.cue === 'reel' ? 2.3 + .55 * Math.sin(t * 7) : 1.19) * (1 - taut);
    rope.material.emissiveIntensity = .12 + 1.36 * taut;
    rope.path([from, mid, to]);
    gust.forEach((g, i) => {
      g.visible = run('air') && (f.cue === 'air' || show === 'air' && action > .04 && action < .96);
      if (g.visible) {
        g.position.copy(between(torso, horn));
        g.position.x -= (.9 + i * 1.67) * (1 - .9 * breath);
        g.position.y += .89 * Math.sin(i * 4.37 + airPhase);
        g.position.z += 1.03;
      }
    });
    const delivery = f.cue === 'pump' || show === 'pump';
    vessel.mesh.visible = delivery;
    let path: THREE.CatmullRomCurve3 | undefined;
    if (delivery) {
      const start = between(torso, flow[2][0]), end = between(torso, arm);
      const elbow = between(torso, arm.parent!);
      const nodes = [start, between(torso, roots).add(new THREE.Vector3(1.15, .79, 3.29)),
        elbow.add(new THREE.Vector3(.33, .16, 2.38)), end];
      vessel.path(nodes);
      path = new THREE.CatmullRomCurve3(nodes);
    }
    dots.forEach((dot, i) => {
      const prop = (['air', 'food', 'pump'] as const)[i];
      if (i === 2) (dot.material as THREE.MeshBasicMaterial).color.setHex(
        f.carry === 'air' ? flow[0][2] : f.carry === 'food' ? flow[1][2] : flow[2][2]);
      // Continue the coloured marker from its inlet along the same loop
      // as the other beads, then follow the tube to the moving forearm.
      if (i === 2 && delivery && run('pump') && action < .364) {
        dot.visible = true;
        loop.getPointAt((start + phase) % 1, dot.position);
        dot.position.add(between(torso, circuit));
        dot.position.z += .591;
        return;
      }
      const u = i === 2 ? smooth((action - .364) / .403) : smooth((action - .38) / .55);
      dot.visible = run(prop) && (show === prop || i === 2 && delivery) && (i === 2 || u > 0) && u < 1;
      if (!dot.visible) return;
      if (i === 2 && path) {
        path.getPointAt(u, dot.position);
        dot.position.z += .458;
        return;
      }
      dot.position.copy(between(torso, flow[i][0])).lerp(between(torso, flow[i][1]), u);
      dot.position.y += (i === 0 ? 4.43 : 1) * Math.sin(Math.PI * u);
      dot.position.z += 2.4 * Math.sin(Math.PI * u) + .82;
    });
    plugs.dress(fault, f.cover, f.lead);
  }
  return { drive, plugs, units, centres, upper, lower, winding, beads, folds, piston, biscuit, dots, vessel, arm, flow };
}
