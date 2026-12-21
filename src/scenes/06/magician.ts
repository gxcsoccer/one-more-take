import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { meshes } from '../../kit/assets';
import { windUpDuck } from '../../kit/props/duck';
import { point } from '../../kit/props/rig';
import { hat, carpet, node, v, align, prop, type Load } from './props';
import { ease, lerp, type Pose } from './pose';
import { coronet } from './costume';
import { rim } from '../../sim/hat';
import { footClearance } from './pose';

// Record support vertices once in the whiskers' own frame. Their
// contact with the carpet must survive a full bow after the jump.
function support(model: T.Group) {
  const points: T.Vector3[] = [];
  for (const mesh of meshes(model)) {
    const a = mesh.geometry.getAttribute('position');
    const matrix = new T.Matrix4().multiplyMatrices(model.matrixWorld.clone().invert(), mesh.matrixWorld);
    for (let i = 0; i < a.count; i++) points.push(v().fromBufferAttribute(a, i).applyMatrix4(matrix));
  }
  return (q: T.Quaternion, size: number) => {
    const y = v(0, 1, 0).applyQuaternion(q.clone().invert());
    let min = Infinity;
    for (const a of points) min = Math.min(min, y.dot(a));
    return rim - min * size;
  };
}
export function magician(stage: Stage, load: Load) {
  const { scene } = stage;
  const { body, key } = windUpDuck();
  scene.add(body);
  body.scale.setScalar(1.054);
  const feet = body.children.filter((part) => part.position.y === 0.85 && part instanceof T.Mesh) as T.Mesh[];
  function lowestFoot() {
    const p = v();
    let y = Infinity;
    for (const mesh of feet) {
      const vertices = mesh.geometry.getAttribute('position');
      for (let i = 0; i < vertices.count; i++)
        y = Math.min(y, p.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).y);
    }
    return y;
  }
  const eyes = body.children.filter((part) => Math.abs(part.position.y - 13.05) < 0.3);
  // Articulate the two enamelled kit wings, including their raised rims.
  // The visible tip also anchors the duck's travelling glint.
  const wings = [-1, 1].map((side) => {
    const pivot = new T.Group();
    pivot.position.set(-5.2, 5.4, 4.7 * side);
    const feathers = body.children.filter((mesh) => mesh.position.x === -2.2 && Math.sign(mesh.position.z) === side);
    body.add(pivot);
    for (const m of feathers) pivot.attach(m);
    return pivot;
  });
  const tip = new T.Object3D();
  tip.position.set(7.2, 0, 0);
  wings[1].add(tip);
  const crown = coronet(body);
  crown.position.set(2.24, 15.79, 0);

  const bowTie = prop(body, load('collar'), 'Neck', v(2.143, 8.733));
  prop(key, load('key'), 'Seat', v(-3.611 - key.position.x, 11.229, 0.786));
  const hair = prop(body, load('whiskers'), 'Catch', v());
  const centre = node(hair, 'Centre');
  const stolen = coronet(hair);
  stolen.position.copy(node(hair, 'Centre').position).add(v(0, 1.18, 0));
  const start = v(),
    orientation = new T.Quaternion(),
    endRotation = new T.Quaternion();
  hair.updateWorldMatrix(true, true);
  const height = support(hair);
  const groom = (turn: number, wag: number) => {
    if (hair.parent !== body) body.add(hair);
    const side = 1 - 2 * turn,
      a = 0.912 * side;
    hair.scale.setScalar(1);
    hair.rotation.set(0, Math.PI / 2 - a, 0.143 * side + wag * 0.45);
    align(hair, 'Catch', v(7.4 + 1.993 * Math.cos(a), 11.473 + wag * 0.48, 1.894 * Math.sin(a)));
  };
  function fly(p: Pose) {
    if (hair.parent === body) {
      start.copy(point(centre));
      scene.attach(hair);
      orientation.copy(hair.quaternion);
    }
    const u = ease(p.flight),
      b = p.bow;
    endRotation.setFromEuler(new T.Euler(0.997 * b, 0.042, 0.033 - 0.089 * b));
    hair.quaternion.slerpQuaternions(orientation, endRotation, u);
    hair.rotateZ(p.reach * Math.PI * 4);
    const scale = lerp(1.054, 1.316, u);
    hair.scale.setScalar(scale);
    const landing = carpet.clone().add(v(0, 0, 1.254 - 0.732 * b));
    // A take can expire before the counterweight drops. The bow is
    // then on the lid, 3.19 cm above the exposed stage.
    landing.y = height(endRotation, 1.316) + 3.19 * (1 - p.open);
    // Interpolate centres for the arc. Convert the final contact
    // position to that same anchor before bringing it to rest.
    const anchor = centre.position.clone().multiplyScalar(1.316).applyQuaternion(endRotation);
    const at = start.clone().lerp(landing.add(anchor), u);
    at.y += 4 * 3.004 * p.flight * (1 - p.flight);
    at.z += 0.674 * Math.sin(Math.PI * p.flight);
    align(hair, 'Centre', at);
  }
  return {
    body,
    hair,
    key,
    tip,
    lowestFoot,
    draw(p: Pose) {
      const f = 7 * p.stride,
        n = Math.floor(f),
        u = f - n;
      const direction = p.returnLift > 0 ? p.turn : ease(f < 6 ? 0 : f < 7 ? 0.47 * (f - 6) : 0.47 + 0.53 * p.turn);
      const e = Math.max(p.look, direction, p.homeward);
      crown.visible = p.prize > 0;
      crown.scale.setScalar(p.prize);
      crown.rotation.z = 0.12 + 0.043 * Math.sin(p.time * 4) + 0.12 * p.bow;
      stolen.visible = p.reach > 0;
      stolen.scale.setScalar(p.reach * 0.8);
      body.scale.setScalar(1.054 * (1 - 0.366 * ease(p.sink * 1.45)));
      body.visible = p.hidden < 0.998;
      const front = wings[e > 0.5 ? 0 : 1];
      if (tip.parent !== front) front.add(tip);
      for (const wing of wings) {
        const reach = p.point * (wing === front ? 1 : 0.35);
        wing.position.x = -5.2 + 6.96 * reach;
        wing.position.y = 5.4 + 2.01 * reach;
        wing.rotation.y = -0.36 * reach * Math.sign(wing.position.z);
        wing.scale.set(1 + 0.49 * reach, 1 - 0.35 * reach, 1);
        wing.rotation.z = (0.23 - 0.72 * p.dip + 0.06 * Math.sin(p.time * 14)) * reach;
      }
      const turnLift = Math.sin(Math.PI * e);
      const step = Math.sin(Math.PI * u);
      const distance = p.homeward > 0 ? 32.648 * p.stride : (33.182 * (n + ease(u))) / 7 - 0.534 * direction;
      const bow = p.flight ? 0 : p.bow,
        duck = p.peck + bow;
      const deck = p.returnLift > 0 ? lerp(p.deck, rim, p.stride) : f > 0 ? rim : p.deck;
      const rise = 0.409 * step ** 2 + 1.131 * turnLift ** 2 + p.bounce;
      const shudder = p.shiver * 0.096 * Math.sin(p.time * 41);
      const pitch = -0.19 * duck - 0.55 * bow + 0.034 * Math.sin(f * Math.PI * 2) + p.pitch + shudder * 0.25;
      body.position.set(
        hat.x + distance + p.excursion + shudder,
        deck + rise + footClearance(pitch) + 4.12 * p.returnLift + p.jump - 14.56 * p.sink - p.hidden * 19,
        hat.z + 0.693 * turnLift - 1.66 * p.sink
      );
      body.rotation.set(0, -0.316 + e * (-Math.PI + 0.52 + 0.316) + p.spin, pitch, 'YXZ');
      const blink = Math.max(0.04, 1 - 12 * Math.max(0, 0.08 - Math.abs(((p.time + 1.36) % 3.72) - 0.82)));
      for (const eye of eyes) {
        eye.scale.y = blink;
        eye.position.y = (eye.position.x > 5.4 ? 13.32 : 13.05) - 0.32 * p.point * p.dip;
      }
      key.rotation.y = p.wind;
      bowTie.rotation.y = 2 * Math.atan2(2.049, 2.394) * e;
      align(bowTie, 'Neck', v(2.143, 8.733));
      if (!p.flight) groom(e, p.moustache);
      else fly(p);
    },
  };
}
