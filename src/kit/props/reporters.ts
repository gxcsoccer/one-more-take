import * as THREE from 'three';
import type { Stage } from '../stage';
import { canvasTexture } from '../assets';
import { contactShadow } from './track';

export type Mood = 'asking' | 'idle' | 'pleased' | 'puzzled';
const moods: Mood[] = ['idle', 'asking', 'pleased', 'puzzled'];

/** A wind-up camera stands in for a missing cutout. Feet at (192, 488). */
function camera(i: number) {
  return canvasTexture(384, 512, k => {
    const block = (x: number, y: number, w: number, h: number, r: number, colour: string) => {
      k.fillStyle = colour; k.beginPath(); k.roundRect(x, y, w, h, r); k.fill();
    };
    const ink = '#132937', gold = '#ffbd54', ivory = '#fff3ce';
    for (const x of [112, 223]) {
      block(x, 337, 38, 110, 18, gold);
      block(x - 42, 432, 108, 56, 28, ink);
    }
    block(241, 77, 39, 116, 10, ink);
    block(184, 35, 151, 81, 23, ink);
    block(198, 47, 123, 56, 13, ivory);
    block(67, 115, 63, 48, 15, gold);
    block(18, 146, 348, 235, 55, ink);
    block(30, 156, 324, 202, 48, ['#eb6141', '#3b9f90', '#c78438'][i]);
    block(32, 226, 319, 60, 8, ink);
    block(271, 176, 58, 34, 9, ivory);
    for (const [j, colour] of [ink, gold, ink, '#276479', '#153d51'].entries()) {
      const r = 106 - j * 15;
      block(141 - r, 260 - r, 2 * r, 2 * r, r, colour);
    }
    block(102, 215, 39, 39, 20, ivory);
    block(149, 256, 17, 17, 9, ivory);
  });
}

type FrontView = Pick<Stage, 'scene' | 'art'> & { reporterFeet: THREE.Vector3 };

/** Only the speaker stands on the live set. The camera pulls back for the
 * demonstration, so place the cutout by its feet under the speech bubble. */
export function reporters(stage: Stage | FrontView, height = 25, front = 102) {
  const cast = [0, 1, 2].map(i => {
    const body = new THREE.Group(), fallback = camera(i);
    const material = new THREE.MeshBasicMaterial({ map: fallback, transparent: true, alphaTest: .066, depthWrite: false, toneMapped: false });
    const figure = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1), material);
    figure.scale.setScalar(height);
    figure.geometry.translate(0, 488 / 512 - .5, 0);
    body.add(figure);
    body.visible = false;
    contactShadow(body, .72 * height, .39 * height, 0);
    stage.scene.add(body);
    const poses = new Map<Mood, THREE.Texture>();
    return { body, figure, material, fallback, poses };
  });
  let active = -1, mood: Mood = 'asking', frame = '', dressed = false;
  function paint() {
    cast.forEach(({ body, poses, material, fallback }, i) => {
      body.visible = i === active;
      material.map = poses.get(i === active ? mood : 'idle') ?? poses.get('idle') ?? fallback;
    });
  }
  return {
    pose(index: number, next: Mood) {
      if (!dressed) {
        dressed = true;
        cast.forEach(({ poses }, i) => moods.forEach(async m => {
          const tex = await stage.art.texture(`reporter-${i + 1}-${m}`);
          if (tex) { poses.set(m, tex); paint(); }
        }));
      }
      active = index; mood = next; frame = '';
      paint();
    },
    hide() { active = -1; paint(); },
    update(t: number) {
      if (active < 0) return;
      if ('reporterFeet' in stage) cast[active].body.position.copy(stage.reporterFeet);
      else if (frame !== stage.fitted) {
        frame = stage.fitted;
        const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
        // Stay on the camera side of the far lamp stop, never in the light path.
        const p = stage.tablePoint(w * .742, h * .722, 0);
        const body = cast[active].body;
        if (p) body.position.set(p.x, 0, Math.max(front, p.z));
      }
      const me = cast[active].figure;
      me.rotation.z = (mood === 'puzzled' ? -.038 : 0) + .012 * Math.sin(t * 3);
    },
  };
}
