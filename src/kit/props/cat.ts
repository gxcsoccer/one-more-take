import * as THREE from 'three';
import { CAT, catPoints } from '../../sim/cat';
import { ease, type Stage } from '../stage';
import { tabs } from './tabs';

/** The cat and its ledge travel together. Only the rider leaves the ledge. */
export class Cat {
  private cat = new THREE.Group();
  private ledge = new THREE.Group();
  private rider = new THREE.Group();
  private catEyes: THREE.Mesh[] = [];
  private catTail: THREE.Group | null = null;
  private catGlow: THREE.MeshStandardMaterial[] = [];
  private catPop = 0;
  private catShrink = 0;
  private visible = false;
  readonly meter = tabs();
  model?: Record<string, number>;

  constructor(private stage: Stage) {
    const fur = new THREE.MeshStandardMaterial({ color: 0x2d3836, roughness: 0.85 });
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.6, 5.4), new THREE.MeshStandardMaterial({ color: 0xf1e3c8, roughness: 0.9 }));
    ledge.position.set(CAT.seat.x, CAT.seat.y - .3, CAT.seat.z - .1);
    ledge.receiveShadow = true;
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), fur); body.scale.set(CAT.body.r.x, CAT.body.r.y, CAT.body.r.z); body.position.set(CAT.body.c.x, CAT.body.c.y, CAT.body.c.z);
    const head = new THREE.Mesh(new THREE.SphereGeometry(CAT.head.r, 24, 18), fur); head.position.set(CAT.head.c.x, CAT.head.c.y, CAT.head.c.z);
    this.cat.add(body, head);
    for (const x of [-1.1, 1.1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 12), fur); ear.position.set(x, 7.6, 0); this.cat.add(ear); }
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x3a2f10, emissive: 0xffd95e, emissiveIntensity: 1.6 });
    for (const x of [-0.75, 0.75]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), eyeMat); e.position.set(x, 6.1, 1.6); this.cat.add(e); this.catEyes.push(e); }
    this.catTail = new THREE.Group();
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.55 - i * 0.03, 10, 8), fur); s.position.set(i * 0.45, i * 0.78, 0); this.catTail.add(s); }
    this.catTail.position.set(1.8, 0.9, -0.6);
    this.cat.add(this.catTail);
    this.cat.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
    this.cat.position.set(CAT.seat.x, CAT.seat.y, CAT.seat.z);
    this.cat.scale.setScalar(0.001);
    this.meter.group.position.set(CAT.seat.x, CAT.seat.y - .65, 5.5);
    this.rider.add(this.cat);
    this.ledge.add(this.rider, this.meter.group, ledge);
    stage.scene.add(this.ledge);
    this.place();
  }

  place(x?: number) {
    this.visible = this.ledge.visible = x !== undefined;
    if (x !== undefined) this.ledge.position.x = x - CAT.seat.x;
    this.rider.position.y = 0;
  }

  hop(from: number, to: number, time: number) {
    const t = THREE.MathUtils.smoothstep(time, .08, .98);
    this.ledge.position.x = THREE.MathUtils.lerp(from, to, t) - CAT.seat.x;
    this.rider.position.y = Math.sin(Math.PI * t) * 5;
  }

  /** A scene with its own stand can seat the model without the ledge or meter. */
  perch(parent: THREE.Group) {
    parent.add(this.cat);
    this.cat.position.set(0, 0, 0);
    this.cat.scale.setScalar(1);
    return (lit: boolean) => {
      for (const mat of this.catGlow) mat.emissiveIntensity = lit ? 1 : 0;
      for (const eye of this.catEyes) (eye.material as THREE.MeshStandardMaterial).emissiveIntensity = lit ? 1.6 : 0;
    };
  }

  get x() { return this.ledge.position.x + CAT.seat.x; }

  update(dt: number, t: number, sulking: boolean) {
    this.catPop = ease(this.catPop, this.visible ? 1 : 0, dt, 7);
    this.cat.scale.setScalar(Math.max(0.001, this.catPop));
    this.catShrink = ease(this.catShrink, sulking ? 1 : 0, dt, 8);
    this.cat.scale.y *= 1 - 0.14 * this.catShrink;
    this.cat.rotation.z = Math.sin(t * 38) * 0.05 * this.catShrink;
    for (const m of this.catGlow) m.emissiveIntensity = 1 + 1.6 * this.catShrink;
    if (this.catTail) this.catTail.rotation.z = Math.sin(t * (sulking ? 13 : 2.6)) * (sulking ? 0.35 : 0.2) - 0.2;
    for (const e of this.catEyes) e.scale.y = ease(e.scale.y, sulking ? 0.25 : 1, dt, 10);
  }

  async dress() {
    const model = await this.stage.art.model('cat');
    if (!model) return;
    model.updateMatrixWorld(true);
    const pts: THREE.Vector3[] = [], yellow: THREE.Vector3[] = [];
    let triangles = 0;
    model.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = false;
      m.receiveShadow = true;
      const mat = m.material as THREE.MeshStandardMaterial;
      const pos = m.geometry.getAttribute('position'), uv = m.geometry.getAttribute('uv');
      triangles += (m.geometry.index ? m.geometry.index.count : pos.count) / 3;
      // Read the colour texture, to find the eyes: the only bright yellow on the head.
      let px: ImageData | null = null;
      const img = mat.map?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
      if (img && uv) {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d', { willReadFrequently: true });
        if (g) { g.drawImage(img, 0, 0); px = g.getImageData(0, 0, c.width, c.height); }
      }
      const isEye = (d: Uint8ClampedArray, at: number) => d[at] > 200 && d[at + 1] > 150 && d[at + 2] < 70;
      for (let i = 0; i < pos.count; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        pts.push(p);
        if (!px) continue;
        const x = Math.min(px.width - 1, Math.max(0, Math.floor(uv.getX(i) * px.width))), y = Math.min(px.height - 1, Math.max(0, Math.floor(uv.getY(i) * px.height)));
        if (isEye(px.data, (y * px.width + x) * 4)) yellow.push(p);
      }
      // A black cat in a black shadow cannot be seen. Its eyes shine by themselves, and the rest of
      // it keeps a faint glow of its own colours, so it can still be found and read in the dark.
      if (px && mat.map) {
        const d = px.data;
        for (let at = 0; at < d.length; at += 4) if (!isEye(d, at)) { d[at] *= 0.3; d[at + 1] *= 0.3; d[at + 2] *= 0.3; }
        const c = document.createElement('canvas');
        c.width = px.width; c.height = px.height;
        c.getContext('2d')!.putImageData(px, 0, 0);
        const glow = new THREE.CanvasTexture(c);
        glow.flipY = false;
        glow.colorSpace = THREE.SRGBColorSpace;
        mat.emissiveMap = glow; mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = 1;
        this.catGlow.push(mat);
      }
    });
    const box = new THREE.Box3().setFromPoints(pts), size = box.getSize(new THREE.Vector3());
    // The head is the ball between about 62% and 82% of the height; its middle is the cat's axis.
    const inHead = (p: THREE.Vector3) => p.y > box.min.y + size.y * 0.62 && p.y < box.min.y + size.y * 0.82;
    const headBox = new THREE.Box3().setFromPoints(pts.filter(inHead)), axis = headBox.getCenter(new THREE.Vector3());
    const headRadius = (headBox.max.x - headBox.min.x + headBox.max.z - headBox.min.z) / 4;
    const k = CAT.head.r / headRadius;
    if (!triangles || !(k > 0) || !Number.isFinite(k)) throw new Error('cat model has no usable geometry');
    // Which way it faces: from the head's axis towards its eyes. Without eyes to go by, glTF's own front (+z).
    const eyes = yellow.filter(inHead);
    let turn = 0;
    if (eyes.length >= 8) {
      const d = eyes.reduce((a, p) => a.add(new THREE.Vector3(p.x - axis.x, 0, p.z - axis.z)), new THREE.Vector3());
      turn = Math.atan2(-d.x, d.z);
    }
    model.position.set(-axis.x, -box.min.y, -axis.z);
    const holder = new THREE.Group();
    holder.add(model);
    holder.rotation.y = turn;
    holder.scale.setScalar(k);
    holder.updateMatrixWorld(true);
    // How well the judged shape sits on the model: look straight at the cat from the front, at each
    // point the shadow rule samples. `covered` is the share of them that land on the model at all;
    // `surfaceGap` is how far, on average, the model's surface is from the judged one there.
    const ray = new THREE.Raycaster(), samples = catPoints();
    let on = 0, gap = 0;
    for (const p of samples) {
      ray.set(new THREE.Vector3(p.x - CAT.seat.x, p.y - CAT.seat.y, 40), new THREE.Vector3(0, 0, -1));
      const hit = ray.intersectObject(holder, true)[0];
      if (hit) { on++; gap += Math.abs(hit.point.z - (p.z - CAT.seat.z)); }
    }
    const placed = new THREE.Box3().setFromObject(holder), placedSize = placed.getSize(new THREE.Vector3());
    for (const old of [...this.cat.children]) this.cat.remove(old);
    this.catEyes = [];
    this.catTail = null;
    this.cat.add(holder);
    this.model = { height: placedSize.y, width: placedSize.x, depth: placedSize.z, triangles, covered: on / samples.length, surfaceGap: on ? gap / on : Infinity, turned: (turn * 180) / Math.PI, eyeVerts: eyes.length };
    this.stage.art.loaded.push('model:cat');
  }
}
