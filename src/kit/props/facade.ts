import * as THREE from 'three';
import { canvasTexture } from '../assets';
import type { Stage } from '../stage';

interface Front {
  wall: { x0: number; x1: number; height: number; storeys: number; storeyH: number };
  windows: { w: number; h: number; cols: number[]; y0: number };
  residents: [number, number][];
}

function dressFacade(scene: THREE.Group, wall: Front['wall']) {
  // The strips are layers of cut card. Batch them, including the little louvres
  // on the roof, so they all receive the same shadow in a single draw call.
  const pieces: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
  function strip(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    pieces.push({ matrix: new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z), color: new THREE.Color(color) });
  }
  const width = wall.x1 - wall.x0;
  const paper = 0xcdb492, edge = 0xf5dbb4, shade = 0x967053;
  const colors = [0xc49255, 0xda9841, 0x3f938c, 0xc55c40];
  for (let i = 0; i <= wall.storeys; i++) {
    const y = i * wall.storeyH + 0.75;
    if (i < wall.storeys) strip(0, y + 1, 0.2, width - 1, 1.45, 0.28, colors[i]);
    strip(0, y, 0.56, width + 1.4, 1.4, 1.28, paper);
    strip(wall.x0, y, -5, 1.4, 1.4, 10, paper);
    strip(wall.x0, y - 0.6, -5, 1.5, 0.18, 10, shade);
    strip(0, y + 0.6, 0.56, width + 1.5, 0.17, 1.38, edge);
    strip(0, y - 0.62, 0.56, width + 1.4, 0.16, 1.34, shade);
    if (i) strip(0, y - 0.78, 0.45, width, 0.17, 1.06, 0x675040);
  }
  for (const x of [-43.6, -30, -18, -6, 6, 18, 30, 43.6]) {
    strip(x, 25, 0.34, 1.4, 50, 0.8, paper);
    strip(x - 0.6, 25, 0.38, 0.13, 50, 0.82, edge);
    for (let i = 1; i <= wall.storeys; i++) {
      const y = i * wall.storeyH + 0.75;
      strip(x, y + 1.02, 0.7, 1.58, 0.85, 0.8, paper);
      strip(x, y, 1.1, 0.38, 0.42, 0.25, shade);
      strip(x - 0.06, y + 0.07, 1.2, 0.3, 0.3, 0.18, edge);
    }
    strip(x + 0.66, 25, 0.39, 0.12, 50, 0.82, shade);
  }
  strip(0, 52, -9.55, width, 1.5, 0.9, paper);
  strip(0, 52, -0.42, width, 1.15, 0.82, paper);
  for (const x of [wall.x0, wall.x1]) strip(x, 52, -5, 0.94, 1.5, 10, edge);
  for (const x of [-27, 0, 27]) {
    strip(x, 52.35, -4.2, 7.1, 2.6, 3.2, paper);
    strip(x, 53.65, -4.2, 7.8, 0.42, 3.7, paper);
    for (const y of [52.55, 53.05, 53.55]) strip(x, y, -2.6, 5.7, 0.2, 0.2, 0x493a32);
  }
  const card = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), pieces.length);
  pieces.forEach(({ matrix, color }, i) => { card.setMatrixAt(i, matrix); card.setColorAt(i, color); });
  card.receiveShadow = true;
  scene.add(card);
}

interface Faces { waiting: THREE.Texture; scared: THREE.Texture; spooked: THREE.Texture }
interface Resident {
  group: THREE.Group;
  standIn: THREE.Group;
  x: number;
  y: number;
  slide: number;
  card?: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>; idle: THREE.Texture; raised: THREE.Texture };
}

export class Facade {
  readonly block = new THREE.Group();
  private residents: Resident[] = [];
  private cast = new Map<number, Faces>();
  private facade: THREE.MeshStandardMaterial;
  private pane = new THREE.MeshLambertMaterial({ color: 0x101d2c });
  private bay = new THREE.MeshLambertMaterial({ color: 0xe7cba3 });

  constructor(private stage: Stage, private layout: Front) {
    const L = layout, W = L.wall, width = W.x1 - W.x0;
    const paint = canvasTexture(1800, 1040, k => {
      k.fillStyle = '#e6d2b3'; k.fillRect(0, 0, 1800, 1040);
      const band = ['#d98a5f', '#e8b85a', '#7fb5a6', '#d98a5f'];
      for (let s = 0; s < W.storeys; s++) {
        const y = 1040 - (s + 1) * W.storeyH * 20;
        k.fillStyle = band[s]; k.fillRect(0, y + 196, 1800, 30);
        k.fillStyle = 'rgba(255,255,255,.35)'; k.fillRect(0, y + 226, 1800, 8);
        k.fillStyle = 'rgba(70,50,35,.18)'; k.fillRect(0, y + 234, 1800, 6);
      }
      k.fillStyle = '#b9a58a'; k.fillRect(0, 0, 1800, 1040 - W.storeys * W.storeyH * 20);
      for (let i = 0; i < 2600; i++) { k.fillStyle = `rgba(${i % 2 ? 255 : 60},${i % 2 ? 250 : 45},${i % 2 ? 235 : 30},.05)`; k.fillRect((i * 7919) % 1800, (i * 104729) % 1040, 3, 2); }
    });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, W.height, 10), [
      new THREE.MeshStandardMaterial({ color: 0xbfa98c, roughness: 1 }), new THREE.MeshStandardMaterial({ color: 0xbfa98c, roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: 0x8c7867, roughness: 1 }), new THREE.MeshStandardMaterial({ color: 0x8c7867, roughness: 1 }),
      (this.facade = new THREE.MeshStandardMaterial({ map: paint, roughness: 0.95 })), new THREE.MeshStandardMaterial({ color: 0xbfa98c, roughness: 1 }),
    ]);
    wall.position.set((W.x0 + W.x1) / 2, W.height / 2, -5);
    wall.receiveShadow = true;
    this.block.add(wall);
    const frame = new THREE.MeshStandardMaterial({ color: 0xb1997d, roughness: 0.9 });
    const sill = new THREE.MeshStandardMaterial({ color: 0xc4ad8f, roughness: 0.9 });
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(84, 48), this.bay);
    bay.position.set(0, 25, 0.03);
    bay.receiveShadow = true;
    this.block.add(bay);
    const home = new Set(L.residents.map(([c, s]) => `${c}:${s}`));
    L.windows.cols.forEach((cx, ci) => {
      for (let s = 0; s < W.storeys; s++) {
        const cy = L.windows.y0 + s * W.storeyH;
        const f = new THREE.Mesh(new THREE.BoxGeometry(L.windows.w + 1, L.windows.h + 1, 0.5), frame);
        f.position.set(cx, cy, 0.2);
        const g = new THREE.Mesh(new THREE.PlaneGeometry(L.windows.w, L.windows.h), this.pane);
        g.position.set(cx, cy, 0.47);
        const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, L.windows.h, 0.2), frame), bar2 = new THREE.Mesh(new THREE.BoxGeometry(L.windows.w, 0.35, 0.2), frame);
        bar1.position.set(cx, cy, 0.55); bar2.position.set(cx, cy + 0.6, 0.55);
        const led = new THREE.Mesh(new THREE.BoxGeometry(L.windows.w + 2, 0.5, 1.4), sill);
        led.position.set(cx, cy - L.windows.h / 2 - 0.6, 0.7);
        led.scale.z = 0.8; // Keep the sill behind the projected eye (z = 1.3).
        for (const part of [f, g, bar1, bar2, led]) part.receiveShadow = true;
        this.block.add(f, g, bar1, bar2, led);
        if (home.has(`${ci}:${s}`)) this.addResident(cx, cy);
      }
    });
    dressFacade(this.block, layout.wall);
    stage.scene.add(this.block);
  }

  private addResident(x: number, y: number) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x2b3a3d, roughness: 1 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 1.6, 4, 12), m), head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12), m);
    body.position.y = -2.6; head.position.y = -0.4;
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.7, 3, 8), m), armR = armL.clone();
    armL.position.set(-1.5, -1.9, 0); armR.position.set(1.5, -1.9, 0);
    armL.name = 'armL'; armR.name = 'armR';
    g.add(body, head, armL, armR);
    const room = new THREE.Mesh(new THREE.PlaneGeometry(this.layout.windows.w, this.layout.windows.h), new THREE.MeshBasicMaterial({ color: 0xffb753 }));
    room.position.z = -0.08;
    g.add(room);
    const group = new THREE.Group();
    group.add(g);
    group.position.set(x, y, .9);
    this.block.add(group);
    group.visible = false;
    this.residents.push({ group, standIn: g, x, y, slide: 0 });
  }

  async dress(actors: number[] = []) {
    const { art } = this.stage;
    const face = async (name: string) => {
      const image = await art.texture(name);
      if (image) image.name = name;
      return image;
    };
    const [facade, pane, bay, idle, raised, trios] = await Promise.all([
      art.texture('facade', 'slots'), art.texture('night-pane', 'slots'), art.texture('night-bay', 'slots'),
      face('target-waiting'), face('target-scared'),
      Promise.all(actors.map(id => Promise.all(['waiting', 'scared', 'spooked'].map(pose => face(`target-${id}-${pose}`))))),
    ]);
    trios.forEach(([waiting, scared, spooked], i) => {
      if (waiting && scared && spooked) this.cast.set(actors[i], { waiting, scared, spooked });
    });
    if (idle && raised) this.cast.set(0, { waiting: idle, scared: raised, spooked: raised });
    if (facade) { this.facade.map = facade; this.facade.needsUpdate = true; }
    if (pane) {
      this.pane.map = this.pane.emissiveMap = pane;
      this.pane.color.setHex(0xffffff);
      this.pane.emissive.setScalar(2);
      this.pane.needsUpdate = true;
    }
    if (bay) {
      bay.wrapS = bay.wrapT = THREE.RepeatWrapping;
      bay.repeat.set(this.layout.windows.cols.length, this.layout.wall.storeys);
      this.bay.map = bay;
      this.bay.color.setHex(0xffffff);
      this.bay.needsUpdate = true;
    }
  }

  clearHomes() {
    for (const r of this.residents) r.group.visible = false;
  }

  /** Seat the whole trio or the original pair for this take. The rim travels with the actor. */
  seat(i: number, actor: number, repeat: boolean, rim: THREE.Group) {
    const r = this.residents[i];
    // Separate side-by-side portraits without moving either target while aiming.
    const other = this.residents.find(a => a.group.visible && a.y === r.y);
    r.slide = other ? Math.sign(r.x - other.x) * this.layout.windows.w / 2 : 0;
    if (other) other.slide = -r.slide;
    r.group.add(rim);
    r.group.visible = true;
    const faces = this.cast.get(actor) ?? this.cast.get(0);
    r.standIn.visible = !faces;
    if (r.card) r.card.mesh.visible = !!faces;
    if (!faces) return;
    if (!r.card) {
      const mat = new THREE.MeshStandardMaterial({ map: faces.waiting, alphaTest: .5, roughness: 1, side: THREE.DoubleSide,
        emissiveMap: faces.waiting, emissive: 0xffebc9, emissiveIntensity: .93 });
      const { w, h } = this.layout.windows;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.receiveShadow = true;
      r.group.add(mesh);
      r.card = { mesh, idle: faces.waiting, raised: faces.scared };
    }
    r.card.idle = faces.waiting;
    r.card.raised = repeat ? faces.spooked : faces.scared;
    const mat = r.card.mesh.material;
    mat.map = mat.emissiveMap = r.card.idle;
  }

  get residentSpots() {
    return this.residents.map(r => {
      const { x, y, z } = r.group.position;
      const mat = r.card?.mesh.visible ? r.card.mesh.material : undefined;
      return { x, y, z, scale: r.group.scale.x, face: mat?.map?.name, glow: mat?.emissiveMap?.name };
    });
  }

  update(cheer?: number) {
    const t = cheer ?? 0;
    // Leave a full frame back on the sill, even at the 50 ms simulation cap.
    const pop = THREE.MathUtils.smoothstep(t, 0, .18) * (1 - THREE.MathUtils.smoothstep(t, .72, .94));
    const scale = 1 + pop * (1.08 + .12 * Math.sin(t * Math.PI * 2));
    for (const r of this.residents) {
      if (!r.group.visible) continue;
      // Lift ground-floor windows clear of the tabletop.
      const lift = r.y === this.layout.windows.y0 ? this.layout.windows.h / 2 : 0;
      r.group.scale.set(scale, scale, 1);
      r.group.position.set(r.x + r.slide * pop, r.y + lift * pop, .9 + 2.3 * pop);
      if (r.card?.mesh.visible) {
        const mat = r.card.mesh.material;
        mat.map = mat.emissiveMap = cheer === undefined ? r.card.idle : r.card.raised;
      } else {
        const up = Math.sin(t * Math.PI);
        for (const side of ['armL', 'armR']) {
          const arm = r.standIn.getObjectByName(side)!;
          arm.position.y = -1.9 + up * 2.4;
          arm.rotation.z = (side === 'armL' ? -1 : 1) * (.3 + up * 2);
        }
      }
    }
  }
}
