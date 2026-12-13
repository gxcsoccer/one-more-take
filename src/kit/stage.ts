import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { AdaptiveResolution } from './quality';
import { Art, canvasTexture } from './assets';

export interface View {
  pos: { x: number; y: number; z: number };
  width: number;
  height: number;
  centreY: number;
  centreX?: number;
}
export const ease = (cur: number, to: number, dt: number, rate: number) => cur + (to - cur) * Math.min(1, dt * rate);
// Continue the existing grain beyond the pulled-back interview frame.
const TABLE = { w: 495, d: 300, z0: -48 };
const ROOM_FLOOR = 82;
const NIGHT_WOOD = new THREE.Color(0x6c9fc2), WARM_WOOD = new THREE.Color(0.84, 0.48, 0.23);
const MOON = { sky: new THREE.Color(0x5f86e6), ground: new THREE.Color(0x1c2440), key: new THREE.Color(0x86a8ff) };

/** A tabletop, a shifted camera and the room light. The scene supplies
 * the framing and installs only the props it uses. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 100, 3300);
  readonly art = new Art();
  readonly shadowSize: number;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private raycaster = new THREE.Raycaster();
  private hemi = new THREE.HemisphereLight(0x8cbae0, 0x3a2c24, .67);
  private rim = new THREE.DirectionalLight(0xa4cfff, .8);
  private work = new THREE.DirectionalLight(0xb8d7ff, 1.12);
  private quality: AdaptiveResolution;
  private ratio: number;
  private skins!: { floor: THREE.MeshStandardMaterial; sky: THREE.MeshBasicMaterial };
  private house = 1;
  private moonT = 0;
  private timber = WARM_WOOD;
  private bloomStrength?: number;
  houseLights = 1;
  moon = 0;
  warmth = 0;
  fitted = '';
  lowestRatio: number;

  constructor(private host: HTMLElement, private view: (aspect: number) => View) {
    const knob = new URLSearchParams(location.search);
    this.ratio = Number(knob.get('pr')) || 0;
    this.shadowSize = Number(knob.get('sm')) || 2048;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(this.ratio || Math.min(window.devicePixelRatio || 1, 2));
    this.quality = new AdaptiveResolution(r.getPixelRatio());
    this.lowestRatio = r.getPixelRatio();
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1;
    host.appendChild(r.domElement);
    this.scene.background = new THREE.Color(0x0f2d31);

    this.work.position.set(-100, 155, 112);
    this.rim.position.set(35, 60, -70);
    this.scene.add(this.hemi, this.work, this.rim);
    this.skins = { floor: this.buildTable(), sky: this.buildBackdrop() };
    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.6, 0.9);
    if (knob.get('bloom') !== '0') this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** Artistic fill is independent of the sources under test. */
  fill(amount: number) {
    this.hemi.intensity = .67 * amount;
    this.work.intensity = 1.12 * amount;
    this.rim.intensity = .8 * amount;
  }

  /** Calibrate the tabletop once for a shoot with a measured exposure. */
  grade(wood: number, roughness: number, exposure: number, bloom: { strength: number; radius: number; threshold: number }) {
    this.timber = new THREE.Color(wood);
    this.skins.floor.roughness = roughness;
    this.renderer.toneMappingExposure = exposure;
    this.bloomStrength = bloom.strength;
    this.bloom.radius = bloom.radius;
    this.bloom.threshold = bloom.threshold;
  }

  async dress(backdrop = true) {
    const [wood, sky] = await Promise.all([this.art.texture('floor', 'slots'), backdrop ? this.art.texture('sky', 'slots') : null]);
    if (wood) {
      wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
      wood.repeat.set(TABLE.w / 180, TABLE.d / 180);
      wood.rotation = Math.PI / 2;
      wood.offset.set((330 - TABLE.w) / 180, (TABLE.d - 200) / 360);
      this.skins.floor.map = wood;
      this.skins.floor.needsUpdate = true;
    }
    if (sky) {
      sky.wrapS = THREE.MirroredRepeatWrapping;
      sky.repeat.set(3, 1);
      sky.offset.set(-1, 0);
      this.skins.sky.map = sky;
      this.skins.sky.needsUpdate = true;
    }
  }

  private buildTable() {
    const tex = canvasTexture(1024, 1024, k => {
      k.fillStyle = '#7a5c44'; k.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 8; i++) {
        k.fillStyle = ['#7f6149', '#73553f', '#86664c', '#6d503b'][i % 4];
        k.fillRect(i * 128, 0, 126, 1024);
        k.strokeStyle = 'rgba(40,26,18,.35)'; k.lineWidth = 1.2;
        for (let j = 0; j < 9; j++) { k.beginPath(); const x = i * 128 + 10 + j * 13; k.moveTo(x, 0); k.bezierCurveTo(x + 8, 300, x - 8, 700, x + 3, 1024); k.stroke(); }
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(TABLE.w / 180, TABLE.d / 180);
    tex.offset.set((330 - TABLE.w) / 360, (200 - TABLE.d) / 180);
    // The set stands on a wooden table, as in the concept art: a top with an edge, an apron,
    // four legs, and the room's floor far below.
    const top = new THREE.MeshStandardMaterial({ map: tex, roughness: .62 });
    const side = new THREE.MeshStandardMaterial({ color: 0x6a3f24, roughness: 0.7 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(TABLE.w, 5, TABLE.d), [side, side, top, side, side, side]);
    slab.position.set(0, -2.5, TABLE.z0 + TABLE.d / 2);
    slab.receiveShadow = true;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(TABLE.w - 14, 9, TABLE.d - 14), new THREE.MeshStandardMaterial({ color: 0x55321c, roughness: 0.8 }));
    apron.position.set(0, -9.5, TABLE.z0 + TABLE.d / 2);
    this.scene.add(slab, apron);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x4a2b18, roughness: 0.8 });
    for (const x of [-1, 1]) for (const z of [0, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(10, ROOM_FLOOR - 14, 10), legMat);
      leg.position.set(x * (TABLE.w / 2 - 14), -14 - (ROOM_FLOOR - 14) / 2, z ? TABLE.z0 + TABLE.d - 14 : TABLE.z0 + 14);
      this.scene.add(leg);
    }
    const room = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: 0x23160f, roughness: 0.95 }));
    room.rotation.x = -Math.PI / 2;
    room.position.set(0, -ROOM_FLOOR, 200);
    this.scene.add(room);
    return top;
  }

  private buildBackdrop() {
    const sky = canvasTexture(1024, 512, k => {
      const g = k.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#0d2029'); g.addColorStop(0.7, '#2c5a5e'); g.addColorStop(1, '#5b8d84');
      k.fillStyle = g; k.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 90; i++) { k.fillStyle = `rgba(240,235,200,${0.3 + (i % 5) * 0.14})`; k.beginPath(); k.arc((i * 331 + 57) % 1024, (i * 97) % 300, i % 4 ? 1 : 1.8, 0, 7); k.fill(); }
      k.fillStyle = '#f6dc9b'; k.beginPath(); k.arc(820, 110, 34, 0, 7); k.fill();
      for (let i = 0; i < 26; i++) {
        const x = i * 42 - 10, h = 70 + ((i * 53) % 130);
        k.fillStyle = '#1f4247'; k.fillRect(x, 512 - h, 36, h);
        k.fillStyle = '#d4b877';
        for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) if ((i + a * 2 + b) % 4 === 0) k.fillRect(x + 5 + a * 10, 512 - h + 8 + b * 16, 5, 4);
      }
    });
    const skyMat = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, color: 0x31718c });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1560, 260), skyMat);
    sky.wrapS = THREE.MirroredRepeatWrapping;
    sky.repeat.set(3, 1);
    sky.offset.set(-1, 0);
    this.scene.add(back);
    // The backdrop carries on below the painting, down past the table's back edge.
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(1560, 60), new THREE.MeshBasicMaterial({ color: 0x1b4f43, toneMapped: false }));
    skirt.position.set(0, -64, -70);
    this.scene.add(skirt);
    back.scale.setScalar(.36);
    back.position.set(0, 41, -16);
    return skyMat;
  }

  private ndc(cx: number, cy: number) {
    const r = this.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  }
  hit(cx: number, cy: number, handle: THREE.Object3D) {
    this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera);
    return this.raycaster.intersectObject(handle).length > 0;
  }
  tablePoint(cx: number, cy: number, height = 0): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera);
    const out = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), out) ? out : null;
  }
  /** Intersect the pointer with an upright aiming plane through the set. */
  frontPoint(cx: number, cy: number, z: number) {
    this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera);
    return this.raycaster.ray.at((z - this.camera.position.z) / this.raycaster.ray.direction.z, new THREE.Vector3());
  }

  /** Screen position of a point on the set, for hints and automated tests. */
  toClient(x: number, y: number, z: number) {
    const v = new THREE.Vector3(x, y, z).project(this.camera), r = this.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.reframe(this.view);
    this.fitted = `${w}x${h}`;
  }

  /** Change the framing without stretching the image or resizing the drawing buffer. */
  reframe(view: (aspect: number) => View) {
    this.view = view;
    const { pos, width, height, centreY, centreX = 0 } = view(this.camera.aspect);
    this.camera.position.set(pos.x, pos.y, pos.z);
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * pos.z)));
    this.camera.setViewOffset(width, height, centreX - pos.x, pos.y - centreY, width, height);
    this.camera.updateMatrixWorld();
  }

  /** Shoot square stills at their own resolution. A print is independent of
   * the display size and game clock. Leave CSS and the camera to the caller. */
  squareStills<T>(pixels: number, shoot: (expose: () => HTMLCanvasElement) => T) {
    const r = this.renderer, before = r.getSize(new THREE.Vector2());
    const side = Math.ceil(pixels / r.getPixelRatio());
    const fit = (w: number, h: number) => {
      r.setSize(w, h, false);
      this.composer.setSize(w, h);
    };
    try {
      fit(side, side);
      return shoot(() => {
        this.composer.render(0);
        return r.domElement;
      });
    } finally {
      fit(before.x, before.y);
      // Redraw the table without counting the photo as a frame of play
      // or draining the readers waiting for the next game frame.
      this.composer.render(0);
    }
  }

  /** Read the finished frame before WebGL discards its drawing buffer. */
  private readers: ((canvas: HTMLCanvasElement) => void)[] = [];
  nextFrame<T>(read: (canvas: HTMLCanvasElement) => T) {
    return new Promise<T>((resolve, reject) => {
      this.readers.push(canvas => { try { resolve(read(canvas)); } catch (error) { reject(error); } });
    });
  }

  render(dt: number) {
    this.house = ease(this.house, this.houseLights, dt, 4);
    this.moonT = ease(this.moonT, this.moon, dt, 3);
    this.hemi.groundColor.setHex(0x3a2c24).lerp(MOON.ground, this.moonT);
    this.hemi.color.setHex(0x8cbae0).lerp(MOON.sky, this.moonT);
    this.work.color.setHex(0xb8d7ff).lerp(MOON.key, this.moonT);
    this.skins.floor.color.copy(NIGHT_WOOD).lerp(this.timber, this.warmth);
    this.bloom.strength = this.bloomStrength ?? (.22 + .16 * (1 - this.house));
    this.composer.render();
    if (this.readers.length) for (const read of this.readers.splice(0)) read(this.renderer.domElement);

    // If frames are slow, render fewer pixels.
    if (!this.ratio) {
      const next = this.quality.step(dt);
      if (next !== null) {
        this.renderer.setPixelRatio(next);
        this.composer.setPixelRatio(next);
        this.resize();
        this.lowestRatio = Math.min(this.lowestRatio, next);
      }
    }
  }

  /** A deep set can hang its own curtains behind the painted flats. */
  get backdrop() { return this.skins.sky; }
  /** Pixel ratio the game is currently rendering at. */
  get pixelRatio() { return this.renderer.getPixelRatio(); }
}
