import * as THREE from 'three';
import { meshes } from '../assets';
import type { Stage } from '../stage';
import { type Get, unlitShadow } from './iceKitchen';

/** The same real frame goes in the album and on the 3D instant print.
 * Fit the prop to its responsive caption, away from the trays and grips. */
export function prints(stage: Stage, get: Get) {
  const cards: Array<ReturnType<typeof make>> = [];
  function make() {
    const frame = get('photo');
    const paper = frame.getObjectByName('Print'),
      seal = frame.getObjectByName('Seal');
    const print = new THREE.MeshBasicMaterial({ toneMapped: false });
    if (paper) for (const mesh of meshes(paper)) mesh.material = print;
    unlitShadow(frame);
    stage.scene.add(frame);
    frame.visible = false;
    return { frame, paper, seal, print, element: null as HTMLElement | null };
  }
  function hide() {
    for (const card of cards) {
      card.frame.visible = false;
      card.element = null;
      card.print.map?.dispose();
      card.print.map = null;
    }
  }
  function develop(i: number, canvas: HTMLCanvasElement, right: boolean | undefined, element: HTMLElement) {
    const card = (cards[i] ??= make());
    if (!card.paper || !card.seal) return;
    card.element = element;
    card.print.map = new THREE.CanvasTexture(canvas);
    card.print.map.colorSpace = THREE.SRGBColorSpace;
    card.print.needsUpdate = true;
    card.frame.rotation.z = i === 1 ? -0.07 : 0.07;
    card.seal.visible = right !== undefined;
    card.seal.rotation.y = right ? 0 : Math.PI;
    element.classList.add('modelled');
  }
  function fit() {
    const z = 77;
    for (const { element, frame } of cards) {
      if (!element) continue;
      const { width, height, x, y } = element.getBoundingClientRect();
      frame.visible = width > 2;
      if (!frame.visible) continue;
      frame.position.copy(stage.frontPoint(x + width / 2, y + height / 2, z));
      const w = stage.frontPoint(x + width, y, z).x - stage.frontPoint(x, y, z).x;
      frame.scale.setScalar(w / 20.64);
    }
  }
  return { develop, hide, fit };
}
