import * as THREE from 'three';
import { canvasTexture } from '../assets';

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
