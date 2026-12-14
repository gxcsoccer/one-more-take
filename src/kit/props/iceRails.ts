import * as THREE from 'three';
import { group, put } from './workshop';
import { hook } from './rig';
import { contactShadow } from './track';
import { cameraZ, paintPart, type Get } from './iceKitchen';
import { span, type Board, type Pulse } from '../../sim/ice';

export const scaleAt = (z: number) => 1 - z / cameraZ;
export type Slot = { x: number; y: number; z: number; scale: number; shadowY: number };

/** Both ends of a fixed link may heat independently. The distance supplied
 * by the model is in spoon lengths, even for a stretched, diagonal mesh. */
export function indicator(pipe: THREE.Group, name: string) {
  const fill = new THREE.Vector2();
  paintPart(pipe, name, (m) => {
    m.customProgramCacheKey = () => 'ice-link';
    m.onBeforeCompile = (shader) => {
      shader.uniforms.fronts = { value: fill };
      shader.vertexShader =
        'varying float run, lateral;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n run=.5+transformed.x/17.5; lateral=transformed.z;'
        );
      shader.fragmentShader =
        'varying float run, lateral; uniform vec2 fronts;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float depth=max(fronts.x-run,fronts.y+run-1.);
        float strength=smoothstep(-.009,.012,depth)*step(.0001,max(fronts.x,fronts.y));
        float tip=1.-smoothstep(.0,.079,abs(depth-.025));
        float core=1.-smoothstep(.27,.493,abs(lateral));
        vec3 ember=mix(vec3(2.1,.102,.004),vec3(2.96,.52,.022),core);
        outgoingLight=mix(outgoingLight,ember+vec3(1.41,1.394,.425)*tip,strength);
        #include <opaque_fragment>
      `
        );
    };
  });
  return fill;
}

export function rails(parent: THREE.Group, get: Get, board: Board, withTray = true) {
  const root = group(parent);
  root.visible = false;
  const points = board.nodes.map(({ x, z }) => ({ x: x * scaleAt(z), z }));
  const joins = new Map<number, number>();
  const slots: Slot[] = [],
    tubes: { index: number; centre: THREE.Vector3 }[] = [];
  const animate: ((run: Pulse) => void)[] = [];
  for (const [index, { a, b, length, slot }] of board.links.entries()) {
    const p = points[a],
      q = points[b],
      dx = q.x - p.x,
      dz = q.z - p.z;
    const x = (p.x + q.x) / 2,
      z = (p.z + q.z) / 2;
    if (slot >= 0) {
      const rail = put(root, get('rail'), x, 0, z);
      rail.scale.x = scaleAt(z);
      slots[slot] = { x, y: 5.38, z, scale: rail.scale.x, shadowY: 3.702 };
      contactShadow(rail, 22, 13, 0);
      continue;
    }
    if (!joins.has(a)) joins.set(a, b);
    if (!joins.has(b)) joins.set(b, a);
    const pipe = put(root, get('pipe'), x, 4.35, z);
    pipe.scale.x = Math.hypot(dx, dz) / span;
    pipe.rotation.y = -Math.atan2(dz, dx);
    tubes.push({ index, centre: pipe.position });
    const glow = indicator(pipe, 'HeatLine');
    animate.push((run) => {
      const { a, b } = run.pipes[index];
      glow.set(a / length, b / length);
    });
  }
  for (const [i, other] of joins) {
    const { x, z } = points[i];
    const joint = put(root, get('joint'), x, 0, z);
    const left = board.links.some((e) => e.slot >= 0 && e.b === i);
    const right = board.links.some((e) => e.slot >= 0 && e.a === i);
    const anchor = board.stoves.includes(i) || board.actors.some((p) => p.at === i);
    if (right && !left) joint.rotation.y = Math.PI;
    if (anchor || (left && right)) {
      const bolt = hook(joint, 'Bolt');
      const sign = Math.sign(points[other].z - z) || 1;
      bolt.position.set(anchor ? 0.615 : -0.436, 0, (joint.rotation.y ? -1 : 1) * sign * 2.12);
      bolt.scale.set(0.58, 1, 0.58);
      if (anchor) hook(joint, 'Foot').visible = false;
    }
    contactShadow(joint, 8.68, 7.87, 0);
    paintPart(joint, 'SignalRing', (m) => {
      const cold = m.emissive.clone();
      animate.push((run) => {
        if (run.contacts[i]) m.emissive.setRGB(1.33, 0.165, 0.014);
        else m.emissive.copy(cold);
      });
    });
  }
  const z = board.nodes.some((p) => p.z > 0) ? 36.6 : 23.4;
  const paired = board.gift !== undefined;
  const seat = (x: number): Slot => ({ x: x * scaleAt(z), y: 3.39, z, scale: scaleAt(z), shadowY: 2.1 });
  // Allow room for three full instant prints beside the pair of trays.
  // Keep these same seats from setup through the shutter flash.
  const offset = board.actors.length === 3 ? 9.6 : 0;
  const pad = seat((paired ? -41.1 : -27.4) + offset),
    spare = group(root);
  if (withTray) {
    const tray = (parent: THREE.Group, slot: Slot) => {
      const prop = put(parent, get('tray'), slot.x, 0, z);
      prop.scale.x = slot.scale * (offset ? 0.925 : 0.99);
      contactShadow(prop, 37.3, 23.4, 2.1);
    };
    const centre = offset ? 12.75 : 13.7;
    for (const x of paired ? [-centre, centre] : [0]) {
      const place = seat(x + offset);
      tray(root, place);
      slots.push(place);
    }
    tray(spare, pad);
  }
  spare.visible = false;
  return {
    root,
    slots,
    pad,
    spare,
    tubes,
    show(run: Pulse) {
      for (const paint of animate) paint(run);
    },
  };
}
