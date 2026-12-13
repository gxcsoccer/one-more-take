import * as THREE from 'three';
import { meshes } from '../assets';
import type { Picture } from '../../sim/stunt';
import type { Toys } from './circus';
import { hook } from './rig';
import { contactShadow } from './track';
import { box, brass, group, hoop, oval, plaque, spool } from './workshop';

export interface Selection { prints: Picture[]; choice: number }

/** A brass tack and the lifted print hold the prediction on the set. */
export function prints(world: THREE.Group, stock: Toys, photos: Map<Picture, THREE.Texture>, models: Record<Picture, THREE.Object3D>) {
  const yellow = new THREE.MeshStandardMaterial({ color: 0xffca37, emissive: 0xdd7719, emissiveIntensity: .71 });
  // An undelivered photo gets a miniature of the real prop instead
  // of a blank print. Never copy a moving part after the fault is set.
  const minis = new Map<Picture, THREE.Object3D>();
  for (const key of Object.keys(models) as Picture[]) {
    if (photos.has(key)) continue;
    const mini = models[key].clone();
    const bounds = new THREE.Box3().setFromObject(mini), size = bounds.getSize(new THREE.Vector3());
    const mid = bounds.getCenter(new THREE.Vector3());
    const k = Math.min(8.56 / size.x, 5.56 / size.y, 3.2);
    mini.scale.multiplyScalar(k);
    mini.position.sub(mid).multiplyScalar(k).z += size.z * k / 2 + .171;
    minis.set(key, mini);
  }
  const cards = [-7.64491, 3.48375, 14.61242].map((x, i) => {
    const card = stock('photo'), bare = !card.children.length;
    world.add(card);
    card.position.set(x, 0, 42.009);
    card.rotation.y = [-.049, .02, .08][i];
    const planes = meshes(hook(card, 'Print', 0, 3.561, .174));
    const material = new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xffffff });
    for (const plane of planes) {
      plane.material = material;
      plane.castShadow = plane.receiveShadow = false;
    }
    if (bare) {
      box(card, 0xffe9bc, 0, 3.624, 0, 10.06, 7.52, .187, .037);
      plaque(card, 0, 3.561, .184, 9.511, 6.794, new THREE.Texture()).material = material;
    }
    const centre = hook(card, 'Centre', 0, 3.561, .217);
    const chosen = group(centre);
    for (const sign of [-1, 1]) {
      box(chosen, yellow, 0, sign * 3.62, .02, 10.15, .286, .176, .07);
      box(chosen, yellow, sign * 4.937, 0, .02, .293, 7.32, .172, .064);
    }
    const pin = group(chosen, 0, 3.693, .343);
    spool(pin, brass, 0, 0, 0, .38, .619).rotation.x = Math.PI / 2;
    oval(pin, yellow, 0, 0, .286, .619, .619, .42);
    contactShadow(card, 12.18, 8.53, 0);
    return { card, material, centre, chosen };
  });
  const band = group(world);
  const ring = hoop(band, yellow, 0, 0, 0, 2.41, .153);
  for (const sign of [-1, 1]) oval(band, brass, sign * 2.41, 0, 0, .25, .25, .277);
  function dress(selection: Selection | undefined, unit: THREE.Object3D | undefined, t: number) {
    cards.forEach(({ card, chosen, material }, i) => {
      card.visible = !!selection;
      if (!selection) return;
      chosen.visible = selection.choice === i;
      card.position.z = 42.009 + (chosen.visible ? 1.343 : 0);
      const map = photos.get(selection.prints[i]) ?? null;
      if (material.map !== map) { material.map = map; material.needsUpdate = true; }
      material.color.setHex(map ? 0xffffff : 0x0b232b);
      if (minis.size) {
        const mini = minis.get(selection.prints[i]);
        for (const other of minis.values()) if (other.parent === cards[i].centre && other !== mini) other.removeFromParent();
        if (mini && mini.parent !== cards[i].centre) cards[i].centre.add(mini);
      }
    });
    band.visible = !!unit;
    if (!unit) return;
    unit.getWorldPosition(band.position);
    unit.getWorldQuaternion(band.quaternion);
    band.translateZ(1.628);
    band.translateY(.613);
    band.scale.set(1.291, .851, 1);
    ring.scale.setScalar(1 + .039 * Math.sin(t * 6));
  }
  return { cards, band, dress };
}
