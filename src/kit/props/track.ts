import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { ease } from '../stage';

export const brassTrack = () => new THREE.MeshStandardMaterial(
  { color: 0xd69a4a, roughness: 0.48, metalness: 0.28, emissive: 0x724015, emissiveIntensity: 0.5 });

export function glowTexture() {
  return canvasTexture(128, 128, k => {
    const gradient = k.createRadialGradient(64, 64, 4, 64, 64, 64);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.4, 'rgba(255,255,255,.45)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    k.fillStyle = gradient;
    k.fillRect(0, 0, 128, 128);
  });
}

export function contactShadow(prop: THREE.Group, width: number, depth: number, z: number) {
  const glow = glowTexture();
  const contact = new THREE.MeshBasicMaterial({ map: glow, color: 0x100c0a, transparent: true, depthWrite: false });
  const foot = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), contact);
  foot.rotation.x = -Math.PI / 2;
  foot.position.set(0, 0.05, z);
  prop.add(foot);
}

export function railGuide(scene: THREE.Scene, axis: 'x' | 'z') {
  const along = axis === 'z';
  const mat = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    // Small ivory inlays on the rails show the two axes until the first move.
    const arrows = [-1, 1].map(side => {
      const shape = new THREE.Shape();
      const x = side * (along ? 4.2 : 11), y = 0;
      shape.moveTo(x, y - 2.2);
      shape.lineTo(x + side * 2.2, y);
      shape.lineTo(x, y + 2.2);
      shape.lineTo(x + side * 0.75, y);
      return shape;
    });
    const geo = new THREE.ShapeGeometry(arrows);
    mat.side = THREE.DoubleSide;
    if (along) geo.scale(1.21, 0.8, 1).rotateZ(Math.PI / 2).translate(9, 0, 0);
    const guide = new THREE.Mesh(geo, mat);
    guide.rotation.x = -Math.PI / 2;
    scene.add(guide);
  return (x: number, y: number, z: number, show: boolean, dt: number, time: number) => {
    guide.position.set(x, y, z);
    mat.opacity = ease(mat.opacity, show ? .68 + .3 * Math.sin(time * 4) : 0, dt, 8);
  };
}
