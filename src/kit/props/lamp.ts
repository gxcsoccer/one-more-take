import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { ease, type Stage } from '../stage';
import { brassTrack, contactShadow, glowTexture, railGuide } from './track';

const RAIL_TOP = .35;
interface Rail { x: number; y: number; min: number; max: number }

export class Lamp {
  private rig = new THREE.Group();
  private lampPlaceholder = new THREE.Group();
  private spot = new THREE.SpotLight(0xffbe70, 0, 0, .72, 1, 0);
  private lens: THREE.Mesh;
  private beam: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private rails: THREE.Mesh[] = [];
  private sleepers: THREE.Mesh[] = [];
  private lampModel: THREE.Object3D | null = null;
  private guide: ReturnType<typeof railGuide>;
  private trim: ReturnType<Lamp['enamel']>;
  private level = 0;
  private flicker = 0;
  model?: Record<string, number>;
  on = false;
  lensEnd = '';

  constructor(private stage: Stage, private rail: Rail, private stop: number, readonly gripHeight: number, readonly back: number) {
    const { scene } = stage;
    const s = this.spot;
    s.castShadow = true;
    s.shadow.mapSize.set(stage.shadowSize, stage.shadowSize);
    s.shadow.camera.near = 2;
    s.shadow.camera.far = 260;
    s.shadow.bias = -.0004;
    s.shadow.radius = 6;
    s.target.position.set(rail.x, 13, 0);
    scene.add(s, s.target);
    const steel = brassTrack(), wood = new THREE.MeshStandardMaterial({ color: 0x4d3b2f, roughness: 1 });
    const start = rail.min - 3, end = rail.max + 8;
    const len = end - start, mid = (end + start) / 2;
    for (const x of [-2.8, 2.8]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, len), steel); r.position.set(rail.x + x, 0.45, mid); this.stage.scene.add(r); this.rails.push(r); }
    for (let z = start + 2; z <= end - 2; z += 5) { const s = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.3, 1.1), wood); s.position.set(rail.x, 0.16, z); s.receiveShadow = true; this.stage.scene.add(s); this.sleepers.push(s); }
    const dark = new THREE.MeshPhysicalMaterial({ color: 0xc8432f, roughness: 0.4, clearcoat: 0.6, emissive: 0x7a1d10, emissiveIntensity: 0.55 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xc9b98f, roughness: 0.35, metalness: 0.8 });
    const dolly = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.2, 9), dark);
    dolly.position.set(0, 1.5, 4.5);
    this.lampPlaceholder.add(dolly);
    for (const [x, z] of [[-2.8, 1.5], [2.8, 1.5], [-2.8, 7.5], [2.8, 7.5]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.7, 16), trim);
      w.rotation.z = Math.PI / 2; w.position.set(x, 0.9, z);
      this.lampPlaceholder.add(w);
    }
    for (const x of [-3, 3]) { const y = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.4, 0.9), trim); y.position.set(x, 3.9, 3.4); this.lampPlaceholder.add(y); }
    const head = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.1, 6, 28), dark);
    head.rotation.x = Math.PI / 2; head.position.set(0, this.rail.y, 3.1);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.28, 10, 32), trim);
    rim.position.set(0, this.rail.y, 0.15);
    this.lens = new THREE.Mesh(new THREE.CircleGeometry(2.5, 28), new THREE.MeshStandardMaterial({ color: 0x1b1b18, emissive: 0xffe2a8, emissiveIntensity: 0 }));
    this.lens.rotation.y = Math.PI; this.lens.position.set(0, this.rail.y, 0.08);
    this.lampPlaceholder.add(head, rim);
    this.rig.add(this.lampPlaceholder, this.lens);
    this.stage.scene.add(this.rig);

    // A thin layer of illuminated dust along the axis of the real spotlight.
    // Feather it to nothing before it reaches the duck, never onto the wall.
    const map = canvasTexture(128, 128, k => {
      const g = k.createLinearGradient(0, 0, 128, 0);
      g.addColorStop(0, '#fff0'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#fff0');
      k.fillStyle = g;
      for (let i = 0; i < 128; i++) {
        k.globalAlpha = (1 - i / 128) ** 1.35;
        k.fillRect(0, i, 128, 1);
      }
    });
    const sheet = new THREE.PlaneGeometry(1, 1, 1, 20).translate(0, -0.5, 0).rotateX(-Math.PI / 2);
    const pos = sheet.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (0.16 + 0.84 * pos.getZ(i)));
    this.beam = new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({
      map, color: 0xffad50, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.stage.scene.add(this.beam);
    this.guide = railGuide(scene, 'z');
    this.trim = this.enamel(glowTexture());
    contactShadow(this.rig, 14, 18, 4);
  }

  grip(z: number) { return this.stage.toClient(this.rail.x, this.gripHeight, z + this.back); }

  private enamel(glow: THREE.Texture) {
    const red = new THREE.MeshStandardMaterial({ color: 0xdf3327, emissive: 0x77130f, roughness: 0.42 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xffcf7c, emissive: 0x88451c, roughness: 0.35, metalness: 0.48 });
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.55, 8.4, 36), red);
    shell.rotation.x = Math.PI / 2;
    shell.position.set(0, this.rail.y, 4.55);
    this.rig.add(shell);
    const trim = new THREE.TorusGeometry(2.7, 0.15, 8, 36);
    for (const z of [0.42, 1.35, 8.7]) {
      const ring = new THREE.Mesh(trim, brass);
      ring.position.set(0, this.rail.y, z);
      this.rig.add(ring);
    }
    const plate = new THREE.Group();
    plate.position.set(0, this.rail.y, 8.82);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(3.58, 32, 20), red);
    cap.scale.z = 0.31;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.54, 0.17, 8, 48), brass);
    plate.add(cap, rim);
    const pin = new THREE.SphereGeometry(0.3, 12, 10);
    for (let i = 0; i < 6; i++) {
      const rivet = new THREE.Mesh(pin, brass);
      rivet.position.set(2.73 * Math.cos(i * Math.PI / 3), 2.73 * Math.sin(i * Math.PI / 3), 1.14);
      plate.add(rivet);
    }

    plate.scale.setScalar(0.65);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.18, 8, 24), brass);
    loop.position.set(0, this.rail.y + 3.65, 4.1);
    this.rig.add(loop);
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.69, 6.25, 6, 24), red);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.89, 7.96);
    for (const side of [-1, 1]) {
      const bolt = new THREE.Mesh(pin, brass);
      bolt.position.set(side * 3.1, 1.9, 8.54);
      this.rig.add(bolt);
    }
    this.rig.add(plate, bar);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow, color: 0xffb55c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.58,
    }));
    halo.scale.set(12, 8, 1);
    halo.position.set(0, this.rail.y, -0.15);
    // Light spilling from the lens only reaches the nearby timber and the dolly.
    const spill = new THREE.PointLight(0xff9f45, 0, 22, 1.16);
    spill.position.set(0, this.rail.y, 0);
    this.rig.add(halo, spill);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
      map: glow, color: 0xff9e46, opacity: 0.38, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    pool.rotation.x = -Math.PI / 2;
    this.stage.scene.add(pool);
    return { halo, spill, pool };
  }

  /**
   * How the lamp model's wheels meet the rails, measured from the meshes as they stand in the
   * scene and not from the numbers used to place them. For each of the four wheels: how many of
   * the model's vertices lie over the rail, and the gap between the lowest of them and the rail
   * top (cm). `shift` moves the rails outwards for the measurement only, to prove the check bites.
   */
  lampContact(shift = 0): { wheel: string; over: number; gap: number }[] | null {
    if (!this.lampModel) return null;
    this.rig.updateMatrixWorld(true);
    const verts: THREE.Vector3[] = [];
    this.lampModel.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const pos = m.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) verts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
    });
    const midZ = (Math.min(...verts.map(v => v.z)) + Math.max(...verts.map(v => v.z))) / 2;
    return this.rails.flatMap(rail => {
      rail.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(rail), side = Math.sign(rail.position.x - this.rail.x) || 1;
      b.min.x += side * shift; b.max.x += side * shift;
      return (['front', 'back'] as const).map(end => {
        const over = verts.filter(v => v.x >= b.min.x && v.x <= b.max.x && (end === 'front' ? v.z < midZ : v.z >= midZ));
        return { wheel: `${side < 0 ? 'left' : 'right'}-${end}`, over: over.length, gap: over.length ? Math.min(...over.map(v => v.y)) - b.max.y : Infinity };
      });
    });
  }

  async dress() {
    const model = await this.stage.art.model('lamp');
    if (!model) return;
    const { holder, gauge, radius, end, dimensions } = fitLamp(model, this.rail.y);
    this.rig.remove(this.lampPlaceholder);
    this.rig.add(holder);
    this.lampModel = holder;
    // Keep the glowing disc just in front of the model's lens.
    this.lens.position.set(0, this.rail.y, -0.08);
    this.lens.scale.setScalar((radius / 2.5) * 0.78);
    this.rails.forEach((r, i) => { r.scale.y = 0.6; r.position.y = RAIL_TOP - 0.15; r.position.x = this.rail.x + (i ? gauge : -gauge); });
    for (const sl of this.sleepers) { sl.scale.y = 0.66; sl.position.y = 0.1; sl.scale.x = (gauge * 2 + 2.4) / 8.4; }
    this.lensEnd = end;
    this.model = { ...dimensions, wheelGauge: gauge, wheelBottom: RAIL_TOP, railTop: this.rails[0].position.y + 0.15, railX: Math.abs(this.rails[0].position.x - this.rail.x) };
    this.stage.art.loaded.push('model:lamp');
  }

  update(dt: number, time: number, z: number, showGrip: boolean, brightness = 1, stop = this.stop) {
    const { rail, on, trim, spot, beam } = this;
    if (on && this.level < .05) this.flicker = .35;
    this.level = on ? ease(this.level, 1, dt, 9) : 0;
    this.flicker = Math.max(0, this.flicker - dt);
    const power = this.level * brightness * (this.flicker > 0 ? .55 + .45 * Math.sin(time * 90) : 1);
    this.stage.warmth = this.level;
    spot.intensity = 2.54 * power;
    spot.angle = Math.atan2(58, z);
    spot.position.set(rail.x, rail.y, z);
    (this.lens.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2 * power;
    this.rig.position.set(rail.x, 0, z);
    const gap = z - stop, length = gap - 6;
    beam.visible = on;
    beam.position.copy(spot.position);
    beam.lookAt(spot.target.position);
    beam.scale.set(.68 * Math.tan(spot.angle) * length, 1, length);
    beam.material.opacity = Math.min(1, .86 * power);
    trim.pool.visible = trim.halo.visible = on;
    trim.pool.position.set(rail.x, .08, stop + .28 * gap);
    trim.pool.scale.set(116 * gap / z, gap * 1.42, 1);
    trim.spill.distance = Math.max(8, gap - 5);
    trim.spill.intensity = on ? 49 : 0;
    this.guide(rail.x, .45, z, showGrip, dt, time);
  }
}

/** Normalise the artist's mesh with its lens at (0, height, 0), pointing down −Z. */
export function fitLamp(model: THREE.Object3D, height: number) {
  model.updateMatrixWorld(true);
  // Gather every vertex in the model's own space.
  const pts: THREE.Vector3[] = [];
  let triangles = 0;
  model.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = false; // the lamp must not block its own light
    // A faint glow of its own colours, so it still reads as the thing to grab when the set is dark.
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = 0.3; }
    const pos = m.geometry.getAttribute('position');
    triangles += (m.geometry.index ? m.geometry.index.count : pos.count) / 3;
    for (let i = 0; i < pos.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  });
  const box = new THREE.Box3().setFromPoints(pts), size = box.getSize(new THREE.Vector3());
  // The barrel runs along the longer horizontal axis. The lens end is the one that is still
  // full-width at its tip; the back of the barrel is a dome that tapers.
  const axis: 'x' | 'z' = size.x >= size.z ? 'x' : 'z', len = size[axis];
  // Look only at the barrel: the wheels below it can stick out further than either end.
  const barrel = pts.filter(p => p.y > box.min.y + size.y * 0.4 && p.y < box.min.y + size.y * 0.85);
  const ends = { max: Math.max(...barrel.map(p => p[axis])), min: Math.min(...barrel.map(p => p[axis])) };
  const tip = (sign: 1 | -1) => barrel.filter(p => (sign > 0 ? ends.max - p[axis] : p[axis] - ends.min) < len * 0.04);
  const spread = (ps: THREE.Vector3[]) => Math.max(...ps.map(p => p.y)) - Math.min(...ps.map(p => p.y));
  const front = spread(tip(1)) >= spread(tip(-1)) ? 1 : -1;
  const other: 'x' | 'z' = axis === 'x' ? 'z' : 'x';
  // The lens rim is a circle. Its upper half is clear of the wheels, so measure there: the rim's
  // top, and its radius from how wide it is. The centre is one radius below the top.
  const face = front > 0 ? ends.max : ends.min;
  const lensPts = pts.filter(p => Math.abs(p[axis] - face) < len * 0.04 && p.y > box.min.y + size.y * 0.4);
  const sideMax = Math.max(...lensPts.map(p => p[other])), sideMin = Math.min(...lensPts.map(p => p[other]));
  const lensRadius = (sideMax - sideMin) / 2, lensSide = (sideMax + sideMin) / 2;
  const lensY = Math.max(...lensPts.map(p => p.y)) - lensRadius;
  // Scale so the lens centre sits at the height of the simulated light source. That height
  // decides where shadows fall, so it is the one measurement that must be exact.
  // The wheels ride on the rails, so the model stands on the rail tops, and the scale is what
  // puts the lens centre at the light source's height from there.
  const k = (height - RAIL_TOP) / (lensY - box.min.y);
  // Where the wheels touch down: the lowest sliver of the model, either side of the centre line.
  const treads = pts.filter(p => p.y < box.min.y + size.y * 0.02);
  const gauge = (treads.reduce((a, p) => a + Math.abs(p[other] - lensSide), 0) / Math.max(1, treads.length)) * k;
  // Refuse a model that cannot be placed, before anything of the placeholder is removed.
  if (!triangles || !lensPts.length || !treads.length || !(k > 0) || !Number.isFinite(k) || !(gauge > 0.5)) throw new Error('lamp model has no usable geometry');
  // Move the lens centre's foot to the origin, then turn the lens towards the wall (−z) and scale.
  const lensTip = front > 0 ? ends.max : ends.min;
  model.position.set(axis === 'x' ? -lensTip : -lensSide, -box.min.y + RAIL_TOP / k, axis === 'z' ? -lensTip : -lensSide);
  const holder = new THREE.Group();
  holder.add(model);
  holder.rotation.y = axis === 'x' ? (front > 0 ? Math.PI / 2 : -Math.PI / 2) : front > 0 ? Math.PI : 0;
  holder.scale.setScalar(k);
  const dimensions = { height: RAIL_TOP + size.y * k, width: size[other] * k, depth: len * k,
    lensHeight: RAIL_TOP + (lensY - box.min.y) * k, triangles };
  return { holder, gauge, radius: lensRadius * k, end: (front > 0 ? '+' : '-') + axis, dimensions };
}
