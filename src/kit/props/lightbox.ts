import * as THREE from 'three';
import { canvasTexture } from '../assets';
import type { Stage } from '../stage';
import { box, group, oval, plaque, put } from './workshop';

const width = 12.5;
const enamel = new THREE.MeshBasicMaterial({ color: 0x16393e });
const gilt = new THREE.MeshBasicMaterial({ color: 0xc6853e });
const shadow = new THREE.MeshBasicMaterial({ color: 0x000000 });
const wood = new THREE.MeshBasicMaterial({ color: 0x502a1e });

/** A row of light-tight compartments. Trim and numbers sit on the audience
 * side. A lamp inside has less reach than the gap between neighbours. */
export function lightBoxes(stage: Stage, count: number) {
  const frame = group(stage.scene);
  frame.visible = false;
  const back = new THREE.MeshBasicMaterial({ map: canvasTexture(512, 512, k => {
    const curtain = k.createLinearGradient(0, 0, 0, 512);
    curtain.addColorStop(0, '#071319'); curtain.addColorStop(.51, '#184755'); curtain.addColorStop(1, '#05141a');
    k.fillStyle = curtain; k.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 16) {
      const fold = k.createLinearGradient(x, 0, x + 16, 0);
      fold.addColorStop(0, '#030817ab'); fold.addColorStop(.32, '#031019ad'); fold.addColorStop(.86, '#04141d00'); fold.addColorStop(1, '#04141d88');
      k.fillStyle = fold; k.fillRect(x, 0, 16, 512);
    }
  }) });
  back.map!.wrapS = THREE.RepeatWrapping;
  back.map!.repeat.x = 4;
  const curtain = box(frame, back, 0, 0, -7.1, 340, 106, 1);
  const slots = Array.from({ length: count }, (_, i) => {
    const casing = group(frame, (i - (count - 1) / 2) * width);
    box(casing, wood, 0, 6.3, -5.11, 12.38, 14, 1, .26);
    box(casing, shadow, 0, 6, -4.48, 11.94, 12.71, .48, .32);
    for (const s of [-1, 1]) {
      box(casing, enamel, 5.91 * s, 6, -.97, .64, 13.12, 7.53, .15);
      box(casing, gilt, 5.91 * s, 6, 2.78, .11, 12.91, .12);
      for (const y of [-.13, 12.14]) oval(casing, gilt, s * 5.91, y, 2.89, .18, .18, .1);
    }
    // The shelf inside the brass trim falls dark with its contents.
    box(casing, 0x194046, 0, -.28, -.54, 12.39, .56, 8.61, .12);
    box(casing, gilt, 0, -.46, 2.89, 12.26, .13, .12);
    box(casing, wood, 0, 12.74, -.98, 12.44, 1.06, 7.67, .17);
    const shade = group(casing, 0, 12.5, -4);
    box(shade, enamel, 0, 0, 3.47, 11.56, .43, 6.93, .12);
    box(shade, gilt, 0, 0, 6.96, 11.52, .22, .12);
    const label = canvasTexture(96, 96, k => {
      k.beginPath(); k.arc(48, 48, 44, 0, Math.PI * 2);
      k.fillStyle = '#ffcb6e'; k.fill();
      k.font = '900 62px system-ui'; k.textAlign = 'center'; k.fillStyle = '#241819';
      k.fillText(String(i + 1), 48, 70);
    });
    plaque(casing, 0, 13.08, 3.26, 2.38, 2.38, label);
    const lamp = put(casing, new THREE.PointLight(0xffc669, 0, 7.2, 0), 0, 4.28, 5.63);
    return { casing, mount: group(casing), shade, lamp };
  });
  return {
    frame, slots, curtain,
    /** Match the centres of real objects to the response buttons on resize. */
    place(centre: number, baseline: number, span: number, depth = 32) {
      const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
      frame.position.copy(stage.frontPoint(w * centre, h * baseline, depth));
      const right = stage.frontPoint(w * centre + span, h * baseline, depth);
      frame.scale.setScalar((right.x - frame.position.x) / (count * width));
    },
    light(closed: number, source: (i: number) => number) {
      const f = THREE.MathUtils.smoothstep(closed, 0, 1);
      stage.fill((curtain.visible ? 1.66 : .38) * (1 - f));
      for (const [i, { shade, lamp }] of slots.entries()) {
        shade.rotation.x = (f - 1) * .25;
        const colour = source(i);
        const fill = curtain.visible ? 0 : 3.25 * (1 - f);
        lamp.intensity = (colour ? 2.75 : 0) + fill;
        lamp.distance = frame.scale.x * 8.75;
        lamp.color.setHex(colour || 0xffecd3);
      }
    },
  };
}
