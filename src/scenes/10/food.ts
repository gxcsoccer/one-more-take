import * as T from 'three';
import { clamp, ease } from '../../sim/body';
import { meshes } from '../../kit/assets';
import { joint, pivot, type Load, v } from './props';

export function bit(parent: T.Object3D, load: Load, which: 'drop' | 'grain' | 'crumb' | 'biscuit' | 'remnant') {
  const item = load(which);
  const base = pivot(parent, item, which === 'remnant' ? 'Core' : 'Centre');
  // Little highlights stay readable against both red blood and the dark backing.
  if (which === 'grain' || which === 'drop') {
    for (const mesh of meshes(item)) {
      mesh.castShadow = false;
      const light = mesh.material as T.MeshStandardMaterial;
      light.emissive.copy(light.color);
      light.emissiveIntensity = which === 'grain' ? 0.49 : 0.21;
    }
  }
  return base;
}

const phi = Math.PI * (3 - Math.sqrt(5));
// Both the puppet and the macro prop use the same crumb count and wetness.
export function bite(parent: T.Object3D, load: Load) {
  const base = joint(parent);
  const cookie = bit(base, load, 'biscuit');
  const crumbs = Array.from({ length: 13 }, () => bit(base, load, 'crumb'));
  const drops = Array.from({ length: 5 }, () => bit(base, load, 'drop'));
  function draw(n: number, wet: number, t: number, amount = 1, pop = 0) {
    cookie.visible = !n;
    cookie.scale.setScalar(1.47);
    cookie.rotation.set(0.074, -0.298, 0.23 + 0.058 * Math.sin(t * 3));
    const count = Math.min(13, 1 + n * 2);
    const r = amount * (1 + 0.18 * pop);
    crumbs.forEach((o, i) => {
      o.visible = n > 0 && i < count;
      if (!o.visible) return;
      const a = phi * i + Math.sin(2 * t + i) * 0.038;
      const f = Math.sqrt((i + 0.16) / count);
      o.position.set(Math.cos(a) * f * 1.32 * r, Math.sin(a) * f * 0.84 * r + 0.09 * pop * (i % 3), 0.3 - f * 0.29);
      o.scale.setScalar((1.42 / Math.sqrt(count) + 0.01 * (i % 3)) * amount);
      o.rotation.set(i * 2.3, i * 1.55, a + pop * 0.49);
    });
    drops.forEach((o, i) => {
      const w = ease((wet - i) * 1.4);
      o.visible = w > 0 && n > 0;
      if (!o.visible) return;
      const a = i * phi + 0.64;
      o.position.set(Math.cos(a) * r, 0.6 * r * Math.sin(a) + 0.15 * Math.sin(i + t * 4) + (1 - w) * 1.22, 0.62);
      o.scale.setScalar(0.19 * amount * w);
      o.rotation.z = Math.sin(i * 2.3) * 0.39;
    });
  }
  return { base, draw };
}

export function remnant(parent: T.Object3D, load: Load) {
  const food = bit(parent, load, 'remnant');
  const water = Array.from({ length: 5 }, () => bit(food, load, 'drop'));
  function draw(dry: number, t: number) {
    const n = clamp(dry);
    food.scale.set(1.06 - 0.4 * n, 1.05 - 0.35 * n, 1 - 0.33 * n);
    water.forEach((drop, i) => {
      const strength = clamp((1 - n) * 5 - i);
      drop.visible = strength > 0;
      drop.position.copy(v((i - 2) * 0.62, 0.51 + 0.16 * Math.cos(i * 2.62 + t * 2), 0.78));
      drop.scale.setScalar(0.27 * strength);
      drop.rotation.z = (2 - i) * 0.12;
    });
  }
  return { food, draw };
}
