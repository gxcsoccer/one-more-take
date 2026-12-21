import * as THREE from 'three';
import { contactShadow } from './track';

const DUCK = [
  { part: 'body', c: { x: -1.5, y: 5.0, z: 0 }, r: { x: 7.4, y: 4.0, z: 5.0 } },
  { part: 'body', c: { x: 2.6, y: 12.3, z: 0 }, r: { x: 4.0, y: 3.9, z: 4.1 } },
  { part: 'body', c: { x: -8.0, y: 7.9, z: 0 }, r: { x: 1.3, y: 1.5, z: 1.2 } },
  { part: 'body', c: { x: -8.75, y: 9.0, z: 0 }, r: { x: 0.75, y: 1.0, z: 0.7 } },
  { part: 'body', c: { x: -2.2, y: 5.4, z: 4.7 }, r: { x: 4.2, y: 2.3, z: 0.8 } },
  { part: 'body', c: { x: -2.2, y: 5.4, z: -4.7 }, r: { x: 4.2, y: 2.3, z: 0.8 } },
  { part: 'bill', c: { x: 7.4, y: 11.4, z: 0 }, r: { x: 2.0, y: 0.95, z: 1.9 } },
  { part: 'key', c: { x: -3.6, y: 9.5, z: 0 }, r: { x: 0.45, y: 1.1, z: 0.45 } },
  { part: 'key', c: { x: -4.5, y: 11.2, z: 0 }, r: { x: 1.05, y: 0.95, z: 0.35 } },
  { part: 'key', c: { x: -2.7, y: 11.2, z: 0 }, r: { x: 1.05, y: 0.95, z: 0.35 } },
  { part: 'foot', c: { x: -4.4, y: 0.85, z: 2.2 }, r: { x: 1.5, y: 0.85, z: 1.3 } },
  { part: 'foot', c: { x: 2.2, y: 0.85, z: 2.2 }, r: { x: 1.5, y: 0.85, z: 1.3 } },
  { part: 'foot', c: { x: -4.4, y: 0.85, z: -2.2 }, r: { x: 1.5, y: 0.85, z: 1.3 } },
  { part: 'foot', c: { x: 2.2, y: 0.85, z: -2.2 }, r: { x: 1.5, y: 0.85, z: 1.3 } },
] as const;

export function windUpDuck(ambient = true) {
  const body = new THREE.Group(), key = new THREE.Group();
  const mats = {
    body: new THREE.MeshPhysicalMaterial({ color: 0xffca16, roughness: .43, clearcoat: .33, clearcoatRoughness: .29, emissive: 0xffbd16, emissiveIntensity: .25 }),
    bill: new THREE.MeshPhysicalMaterial({ color: 0xf07a3c, roughness: .34, clearcoat: .6, emissive: 0xee5d18, emissiveIntensity: .32 }),
    foot: new THREE.MeshPhysicalMaterial({ color: 0xf07a3c, roughness: .34, clearcoat: .6, emissive: 0xd35410, emissiveIntensity: .32 }),
    key: new THREE.MeshStandardMaterial({ color: 0xb8973f, roughness: .42, metalness: .4, emissive: 0x89501c, emissiveIntensity: .45 }),
  };
  const big = new THREE.SphereGeometry(1, 32, 20), small = new THREE.SphereGeometry(1, 16, 10);
  // The key turns about its own stem.
  const keyAxis = DUCK.find(p => p.part === 'key')!.c.x;
  for (const p of DUCK) {
    const m = new THREE.Mesh(Math.max(p.r.x, p.r.y, p.r.z) > 3 ? big : small, mats[p.part]);
    m.castShadow = true;
    m.scale.set(p.r.x, p.r.y, p.r.z);
    if (p.part === 'key') { m.position.set(p.c.x - keyAxis, p.c.y, p.c.z); key.add(m); }
    else { m.position.set(p.c.x, p.c.y, p.c.z); body.add(m); }
  }
  key.position.x = keyAxis;
  const hole = new THREE.CircleGeometry(0.55, 16);
  const inset = new THREE.MeshStandardMaterial({ color: 0x513017, roughness: 0.9 });
  for (const p of DUCK.filter(p => p.part === 'key' && p.r.x > 1)) {
    const dent = new THREE.Mesh(hole, inset);
    dent.position.set(p.c.x - keyAxis, p.c.y, p.c.z + p.r.z + 0.01);
    key.add(dent);
  }
  const head = DUCK[1], seam = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.24, 10, 40), new THREE.MeshStandardMaterial({ color: 0xc99414, roughness: 0.5, metalness: 0.3 }));
  seam.rotation.x = Math.PI / 2;
  seam.position.set(head.c.x - 0.5, 8.75, 0);
  seam.scale.setScalar(0.71);
  seam.material.emissive.setHex(0x965411);
  body.add(seam);
  for (const z of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 40), new THREE.MeshStandardMaterial({ color: 0xc99414, roughness: 0.5, metalness: 0.3 }));
    rim.scale.set(3.9, 2.05, 1);
    rim.position.set(-2.2, 5.4, z * 5.42);
    rim.material.emissive.setHex(0x915011);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), new THREE.MeshPhysicalMaterial({ color: 0x15191a, roughness: 0.08, clearcoat: 1 }));
    eye.position.set(head.c.x + 2.55, head.c.y + 0.75, z * 3.05);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(head.c.x + 2.95, head.c.y + 1.02, z * 3.38);
    body.add(rim, eye);
    if (ambient) body.add(glint);
  }
  body.add(key);
  if (!ambient) body.traverse(o => {
    if (o instanceof THREE.Mesh) {
      o.receiveShadow = true;
      o.material.emissiveIntensity = 0;
    }
  });
  contactShadow(body, 22, 16, 0);
  return { body, key };
}
