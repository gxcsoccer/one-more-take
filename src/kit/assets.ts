import * as THREE from 'three';
import { base, manifest } from './manifest';

/** GLTFLoader can turn a named part with several materials into a group.
 * Shadow flags belong to each mesh, including the part itself if it is a mesh. */
export function meshes(root: THREE.Object3D) {
  const parts: THREE.Mesh[] = [];
  root.traverse(node => { if (node instanceof THREE.Mesh) parts.push(node); });
  return parts;
}

/** Finish even if a model is missing. Leave its procedural stand-in in place. */
export class Art {
  readonly loaded: string[] = [];
  ready = false;

  async load(...parts: Array<Promise<unknown>>) {
    await Promise.allSettled(parts);
    this.ready = true;
  }

  async texture(name: string, section: 'slots' | 'props' = 'props') {
    const file = (await manifest)[section]?.[name];
    if (!file) return null;
    try {
      const tex = await new THREE.TextureLoader().loadAsync(`${base}assets/${file}`);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      this.loaded.push(name);
      return tex;
    } catch { return null; }
  }

  /** Keep each stand-in independent of the other downloads on the same set. */
  async mount(name: string, parent: THREE.Object3D, fallback: THREE.Object3D, fit?: (model: THREE.Group) => void) {
    const model = await this.model(name);
    if (!model) return;
    fit?.(model);
    parent.add(model);
    fallback.removeFromParent();
    this.loaded.push('model:' + name);
  }

  async model(name: string) {
    const file = (await manifest).models?.[name];
    if (!file) return;
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    return (await new GLTFLoader().loadAsync(`${base}assets/${file}`)).scene;
  }
}

export function canvasTexture(w: number, h: number, paint: (k: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
