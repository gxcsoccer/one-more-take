import * as THREE from 'three';
import { base, manifest } from './manifest';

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
