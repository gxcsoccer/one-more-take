import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { ease, type Stage } from '../stage';

interface Stand { x: number; z: number; turn: number; rest: number; ready: number }

export class Clapper {
  private body = new THREE.Group();
  private arm: THREE.Mesh;
  private handle = new THREE.Mesh(new THREE.SphereGeometry(13, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  private face: THREE.MeshStandardMaterial;
  private clapBoard: HTMLImageElement | null = null;
  private clapT = 1;
  private size: number;
  readonly paint: (text?: string) => void;

  constructor(private stage: Stage, private at: Stand, label: () => string) {
    this.size = at.rest;
    const c = document.createElement('canvas');
    c.width = 512; c.height = 384;
    const k = c.getContext('2d')!, tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.paint = (text = label()) => {
      k.fillStyle = '#1b2224'; k.fillRect(0, 0, 512, 384);
      if (this.clapBoard) k.drawImage(this.clapBoard, 0, 0, 512, 384);
      // The arm and glow signal when a take is ready. Keep the name visible on a retake.
      k.strokeStyle = '#b99b71';
      k.lineWidth = 5;
      k.strokeRect(12, 12, 488, 360);
      k.fillStyle = '#ffeac0';
      k.font = '900 103px system-ui, sans-serif';
      k.textAlign = 'center';
      k.fillText(text, 256, 236, 460);
      tex.needsUpdate = true;
    };
    this.paint();
    const board = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 0.9), [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ color: 0x1b2224, roughness: 0.6 })).concat([(this.face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.25 })), new THREE.MeshStandardMaterial({ color: 0x1b2224 })]));
    board.position.y = 7;
    const stripes = slateStripes();
    const armMat = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6, emissiveMap: stripes, emissive: 0x8e7960 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(16, 1.8, 1), armMat);
    base.position.y = 13.9;
    const armGeo = new THREE.BoxGeometry(16, 1.8, 1);
    armGeo.translate(8, 0.9, 0);
    this.arm = new THREE.Mesh(armGeo, armMat);
    this.arm.position.set(-8, 14.8, 0);
    this.body.add(board, base, this.arm);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0xefba65, emissive: 0x744523 }));
    pin.rotation.x = Math.PI / 2;
    pin.position.set(0.85, 0.9, 0.6);
    this.arm.add(pin);
    this.body.position.set(at.x, 0, at.z);
    this.body.rotation.set(0, at.turn, 0, 'YXZ');
    this.body.visible = false;
    stage.scene.add(this.body, this.handle);
  }

  async dress() {
    const board = await this.stage.art.texture('clapper-board');
    if (board) { this.clapBoard = board.image; this.paint(); }
  }

  place(x: number, z: number) {
    this.body.position.x = this.at.x = x;
    this.body.position.z = this.at.z = z;
  }

  /** Let the same slate rest on the table between takes. */
  lay(angle: number) {
    this.body.rotation.set(-angle, this.at.turn, 0, 'YXZ');
    this.body.position.y = .55 * this.size;
    const p = this.body.localToWorld(new THREE.Vector3(0, 7, .5));
    return this.stage.toClient(p.x, p.y, p.z);
  }
  clap() { this.clapT = 0; }
  get grip() { return this.stage.toClient(this.at.x, 7 * this.at.ready, this.at.z); }
  hit(x: number, y: number) { return this.body.visible && this.stage.hit(x, y, this.handle); }

  update(dt: number, t: number, visible: boolean, ready: boolean) {
    this.body.visible = visible;
    this.face.emissiveIntensity = ready ? .82 : .48;
    this.clapT = Math.min(1, this.clapT + dt * 3.5);
    this.arm.rotation.z = !ready ? 0 : this.clapT < .35 ? .55 * (1 - this.clapT / .35) : this.clapT < 1 ? 0 : .3 + Math.sin(t * 6) * .08;
    this.size = ease(this.size, ready ? this.at.ready : this.at.rest, dt, 7);
    this.body.scale.setScalar(this.size);
    const open = (this.size - this.at.rest) / (this.at.ready - this.at.rest);
    this.body.rotation.x = -.22 + .08 * open;
    this.body.position.y = .5 + (ready ? Math.abs(Math.sin(t * 4)) * .9 : 0);
    this.handle.scale.setScalar(this.size);
    this.handle.position.set(this.at.x, 8 * this.size, this.at.z);
  }
}

export const slateStripes = () => canvasTexture(512, 64, s => {
  s.fillStyle = '#f3e7c9'; s.fillRect(0, 0, 512, 64);
  s.fillStyle = '#1b2224';
  for (let i = -1; i < 9; i++) {
    s.beginPath(); s.moveTo(i * 64, 64);
    s.lineTo(i * 64 + 32, 64); s.lineTo(i * 64 + 64, 0);
    s.lineTo(i * 64 + 32, 0); s.fill();
  }
});
