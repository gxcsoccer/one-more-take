import * as THREE from 'three';
import { meshes } from '../assets';
import type { Profile } from '../../sim/projection';
import { group } from './workshop';

export type Insert = Profile & { lightPass: number; model: THREE.Group };

// The emergency cutouts use the same pivot, tips and thickness as the stock.
const moon = [[-1.189, -.473], [-1.036, -.099], [-.762, .183], [-.404, .36], [0, .422], [.404, .36],
  [.762, .183], [1.036, -.099], [1.189, -.473], [.653, -.156], [0, -.05], [-.653, -.156]];
const mask = [[-1.237, .464], [-.827, .587], [-.31, .494], [.147, .436], [.657, .574], [1.124, .536],
  [1.246, .254], [1.169, -.095], [1.032, -.385], [.727, -.56], [.332, -.489], [-.174, -.423], [-.607, -.561],
  [-.938, -.475], [-1.128, -.204], [-1.231, .138]];

/** Seat the actual insert on its pin. Its outline, thickness and optical
 * properties travel with it, including on the demonstration set. */
export function stencil(source: THREE.Group | undefined, pass?: number): Insert {
  const model = new THREE.Group();
  const data = source?.children[0]?.userData;
  if (source && data?.outlineXY && data.opticalCentre) {
    const root = source.clone();
    model.add(root);
    root.position.fromArray(data.opticalCentre).negate();
    root.traverse(m => {
      if (m instanceof THREE.Mesh && m.material.transparent) m.material.depthWrite = false;
    });
    return { model, lightPass: data.lightPass, outlineXY: data.outlineXY, depthCm: data.depthCm };
  }
  const outlineXY = pass === undefined ? moon : mask;
  const shape = new THREE.Shape(outlineXY.map(([x, y]) => new THREE.Vector2(x, y)));
  const depthCm = .064;
  const material = new THREE.MeshStandardMaterial({ color: pass === undefined ? 0xf6bc42 : pass ? 0xffe2b3 : 0xbe3122,
    transparent: !!pass, opacity: pass ? 1.25 - pass : 1, depthWrite: !pass, side: THREE.DoubleSide });
  const sheet = new THREE.ExtrudeGeometry(shape, { depth: depthCm, bevelEnabled: false });
  group(model, 0, 0, -depthCm / 2).add(new THREE.Mesh(sheet, material));
  return { model, outlineXY, lightPass: pass ?? 0, depthCm };
}

export function fixToPin(parent: THREE.Object3D, item: Insert, cast: boolean, size = 1) {
  const node = item.model.clone();
  node.scale.setScalar(size);
  for (const m of meshes(node)) {
    m.castShadow = cast && item.lightPass < 1;
    m.receiveShadow = false;
  }
  parent.add(node);
  return node;
}
