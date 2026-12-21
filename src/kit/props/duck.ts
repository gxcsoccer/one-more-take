import * as THREE from 'three';
import { DUCK } from '../../sim/light';
import type { Stage } from '../stage';
import { brassTrack, contactShadow, railGuide } from './track';

/** Keep the silhouette rigid. All shadow casters use the simulation geometry. */
export class Duck {
  private body: THREE.Group;
  private track = new THREE.Group();
  private paint: THREE.MeshPhysicalMaterial;
  private finishes: { mat: THREE.MeshStandardMaterial; color: THREE.Color; glow: number }[];
  private white = new THREE.Color(0xffffff);
  private guide: ReturnType<typeof railGuide>;

  constructor(private stage: Stage, private rail: { min: number; max: number; z: number }, readonly gripHeight: number) {
    const steel = brassTrack();
    const dl = rail.max - rail.min + 15, dm = (rail.max + rail.min) / 2;
    for (const z of [-2.3, 2.3]) { const r = new THREE.Mesh(new THREE.BoxGeometry(dl, 0.25, 0.82), steel); r.position.set(dm, 0.13, z); this.track.add(r); }
    stage.scene.add(this.track);
    const toy = windUpDuck();
    this.body = toy.body;
    this.paint = toy.paint;
    this.finishes = toy.finishes;
    stage.scene.add(this.body);
    this.guide = railGuide(stage.scene, 'x');
  }

  grip(x: number) { return this.stage.toClient(x, this.gripHeight, this.rail.z); }

  update(dt: number, time: number, x: number, showGrip: boolean, z = this.rail.z, size = 1, pale = 0, inShade = false) {
    this.track.position.z = z;
    this.body.position.set(x, 0, z);
    this.body.scale.setScalar(size);
    for (const { mat, color, glow } of this.finishes) {
      mat.color.copy(color);
      if (mat === this.paint) mat.color.lerp(this.white, pale);
      if (inShade) mat.color.multiplyScalar(.035);
      mat.emissiveIntensity = inShade ? 0 : glow;
    }
    this.guide(x, .32, z, showGrip, dt, time);
  }
}

/** The same silhouette can ride a rail, a box or the slate. */
export function windUpDuck(ambient = true) {
  const body = new THREE.Group(), key = new THREE.Group();
  const mats = {
    body: new THREE.MeshPhysicalMaterial({ color: 0xffca16, roughness: .43, clearcoat: .33, clearcoatRoughness: .29, emissive: 0xffbd16, emissiveIntensity: .25 }),
    bill: new THREE.MeshPhysicalMaterial({ color: 0xf07a3c, roughness: .34, clearcoat: .6, emissive: 0xee5d18, emissiveIntensity: .32 }),
    foot: new THREE.MeshPhysicalMaterial({ color: 0xf07a3c, roughness: .34, clearcoat: .6, emissive: 0xd35410, emissiveIntensity: .32 }),
    key: new THREE.MeshStandardMaterial({ color: 0xb8973f, roughness: .42, metalness: .4, emissive: 0x89501c, emissiveIntensity: .45 }),
  };
  const paint = mats.body;
  const finishes = Object.values(mats).map(mat => ({ mat, color: mat.color.clone(), glow: mat.emissiveIntensity }));
  // The judge uses the exact ellipsoids; the meshes only have to look round at toy size.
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
  return { body, key, paint, finishes };
}
