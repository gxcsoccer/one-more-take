import * as THREE from 'three';
import { meshes } from '../../kit/assets';
import { lightBoxes } from '../../kit/props/lightbox';
import { exitPanel } from '../../kit/props/lanterns';
import { box, brass, group, put } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { colour, sample } from './bench';
import { QUESTIONS } from './questions';
import type { Prop } from './rules';

/** All twelve choices stage an experiment. A retry keeps the previous pose
 * and observation, even after reloading or changing languages. */
export function demonstration(stage: Stage) {
  const single = lightBoxes(stage, 1), pair = lightBoxes(stage, 2);
  const booth = single.slots[0].mount;
  const path = group(booth);
  const sign = group(path, 0, 9.35, 0);
  exitPanel(sign);
  const screen = box(path, new THREE.MeshStandardMaterial({ color: 0xb56428, emissive: 0x592c0d }), 0, 7.36, 0, 10.56, .42, 6.6, .08);
  screen.castShadow = true;
  const spot = put(path, new THREE.SpotLight(0x74ffbd, 6, 0, .8, .43, 0), 0, 9.62, 2.56);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(512);
  spot.shadow.camera.near = .1;
  spot.shadow.camera.far = 55;
  spot.shadow.bias = -.0004;
  put(path, spot.target, 0, 1.8, 0);

  const shades = pair.slots.map(({ mount }) => {
    const hood = group(mount, 0, 11.42, 1.48);
    box(hood, brass, 0, .18, 0, 6.92, .69, 1.7, .16);
    const face = new THREE.MeshBasicMaterial();
    box(hood, face, 0, -.15, 0, 6.37, .44, 1.84, .15);
    const lamp = put(hood, new THREE.PointLight(0xffdfb4, 0, 15, 0), 0, -5.12, 3.12);
    return (power: number) => {
      lamp.intensity = power;
      lamp.distance = pair.frame.scale.x * 8.82;
      face.color.setHex(power > 2 ? 0xffedb0 : power ? 0xa67b38 : 0x34261e);
    };
  });
  // Reuse the samples across takes. The comparison needs one copy on each side.
  const racks = [booth, ...pair.slots.map(s => s.mount)].map(mount => {
    const store = new Map<Prop, { node: THREE.Group; animate?: (time: number) => void }>();
    return (item: Prop, time: number) => {
      if (!store.has(item)) {
        const node = group(mount);
        store.set(item, { node, animate: sample(node, item) || undefined });
        for (const m of meshes(node)) m.receiveShadow = true;
      }
      const chosen = store.get(item)!;
      for (const entry of store.values()) entry.node.visible = entry === chosen;
      chosen.animate?.(time);
      return chosen.node;
    };
  });

  let question = QUESTIONS[0], choice = -1, elapsed = 0, done: (() => void) | undefined;
  function place(time: number) {
    const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
    const comparison = question.round === 'test';
    single.frame.visible = !comparison;
    pair.frame.visible = comparison;
    const f = choice < 0 ? 0 : THREE.MathUtils.smoothstep(elapsed, .18, 1);
    const [item, other] = question.props;
    if (comparison) {
      pair.place(.286, .654, Math.min(w * .474, h * .647));
      const changed = choice === 2 && f > .45;
      pair.light(1, i => i && changed ? colour(other) : 0);
      racks[1](item, time);
      const right = racks[2](changed ? other : item, time);
      right.rotation.y = choice === 3 ? f * 2.34 : 0;
      right.scale.setScalar(changed ? .89 : 1);
      shades[0](5.6);
      shades[1](5.6 * (1 - f) + f * (choice === 3 ? 5.6 : choice === 1 ? .92 : 0));
      return;
    }
    single.place(.286, .65, Math.min(w * .25, h * .34));
    path.visible = question.round === 'path';
    if (path.visible) {
      single.light(1, () => 0);
      const obj = racks[0](item, time);
      obj.scale.setScalar(.59);
      obj.position.y = .21;
      const move = choice === 0 ? f * 12 : 0;
      screen.position.set(-move, 7.36 + f * (choice === 1 ? 1.48 : choice === 3 ? -1.68 : 0), 0);
      spot.intensity = 7.5 * (choice === 2 ? 1 + f : 1);
      screen.visible = move < 11;
    } else {
      const selected = question.props[choice < 0 ? 2 : choice];
      single.light(f, () => colour(selected));
      const obj = racks[0](selected, time);
      obj.scale.setScalar(.98);
      obj.position.y = Math.sin(f * Math.PI) * .85;
    }
  }
  return {
    begin(id: string, last: number) {
      question = QUESTIONS.find(q => q.id === id)!;
      choice = last;
      elapsed = last < 0 ? 0 : 2;
      place(0);
    },
    play(i: number) {
      choice = i;
      elapsed = 0;
      return new Promise<void>(resolve => { done = resolve; });
    },
    observation: () => question.observations[choice],
    update(dt: number, time: number) {
      elapsed += dt;
      place(time);
      if (elapsed >= 1.36 && done) { done(); done = undefined; }
    },
    hide() { single.frame.visible = pair.frame.visible = false; },
  };
}
