import * as T from 'three';
import { meshes } from '../../kit/assets';
import { v } from './props';
import { clamp } from './pose';

// Revolve the concertina's leather folds and their rolled brass seams.
// The concertina is the visible actuator of the gas cylinder, not a
// second volume reading. It follows the same lever as the duck.
export function bellows(parent: T.Object3D) {
  const folds: T.Vector2[] = [];
  const seams: T.Vector2[] = [];
  for (let i = 0; i < 5; i++) {
    for (const [h, r] of [
      [0, 1.51],
      [0.18, 1.94],
      [0.37, 2.25],
      [0.54, 2.34],
      [0.68, 2.22],
      [0.88, 1.77],
    ])
      folds.push(new T.Vector2(r, (i + h) / 5));
  }
  folds.push(new T.Vector2(1.51, 1));
  for (const [y, x] of [
    [-0.06, 2.22],
    [-0.03, 2.36],
    [0.04, 2.36],
    [0.06, 2.2],
  ])
    seams.push(new T.Vector2(x, y / 5));
  const skin = new T.MeshPhysicalMaterial({
    color: 0x30c9cd,
    roughness: 0.35,
    metalness: 0.24,
    clearcoat: 0.62,
    emissive: 0x043f4a,
  });
  const fabric = new T.Mesh(new T.LatheGeometry(folds, 48), skin);
  const lip = new T.LatheGeometry(seams, 48);
  const gold = new T.MeshStandardMaterial({ color: 0xffd276, metalness: 0.45, roughness: 0.29, emissive: 0x6e3a0c });
  const stack = new T.Group();
  stack.position.copy(v(0, 1.4025, 1.895));
  stack.scale.z = 0.194;
  stack.add(fabric);
  for (let i = 0; i < 5; i++) {
    const stitch = new T.Mesh(lip, gold);
    stitch.position.y = (i + 0.535) / 5;
    stack.add(stitch);
  }
  parent.add(stack);
  const red = new T.Color(0xff5531),
    frost = new T.Color(0x9feaff);
  return (height: number, temperature: number) => {
    stack.scale.y = height;
    stack.scale.x = 0.86 + 0.14 * clamp(height / 6.2);
    skin.color.setHex(0x28bcce).lerp(temperature > 20 ? red : frost, clamp(Math.abs(temperature - 20) / 25));
    skin.emissive.copy(skin.color).multiplyScalar(0.3);
  };
}

// Give the prop its own material instances. Heating one brass object
// must not colour the others in the same GLB or the other hand.
export function thermalTint(root: T.Object3D, metal = false) {
  const warm = new T.Color(0xff4917),
    cool = new T.Color(0x53c7ff);
  const surfaces: { m: T.MeshStandardMaterial; base: T.Color; light: T.Color }[] = [];
  for (const mesh of meshes(root)) {
    const clone = (material: T.Material) => {
      if (!(material instanceof T.MeshStandardMaterial)) return material;
      const m = material.clone();
      surfaces.push({ m, base: m.color.clone(), light: m.emissive.clone() });
      return m;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(clone) : clone(mesh.material);
  }
  return (temp: number) => {
    const strength = clamp(Math.abs(temp - 20) / (temp < 20 ? 20 : 27)) * (metal && temp < 20 ? 0.23 : 1);
    const target = temp > 20 ? warm : cool;
    for (const { m, base, light } of surfaces) {
      m.color.copy(base).lerp(target, strength * 0.52);
      m.emissive.copy(light);
      m.emissive.r += target.r * strength * 0.43;
      m.emissive.g += target.g * strength * 0.43;
      m.emissive.b += target.b * strength * 0.43;
    }
  };
}

export function jack(parent: T.Object3D) {
  const cradle = new T.Group();
  cradle.position.y = 4.04;
  const shaft = new T.MeshStandardMaterial({ color: 0xd08b34, metalness: 0.58, roughness: 0.26 });
  const ring = new T.MeshStandardMaterial({ color: 0xffdc7d, metalness: 0.45, roughness: 0.24, emissive: 0x472501 });
  // Stepped telescopic rams emerge from the existing stop and retract
  // under it, leaving the bottom of the pin in view once they disengage.
  for (let i = 0; i < 3; i++) {
    const r = 0.97 - i * 0.235;
    const segment = new T.Mesh(
      new T.LatheGeometry(
        [
          [r + 0.04, 0],
          [r, 0.03],
          [r, 0.34],
          [r - 0.11, 0.36],
        ].map(([x, y]) => new T.Vector2(x, y)),
        28
      ),
      shaft
    );
    segment.position.y = i * 0.32;
    const collar = new T.Mesh(new T.TorusGeometry(r, 0.074, 6, 32), ring);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = segment.position.y + 0.331;
    cradle.add(segment, collar);
  }
  parent.add(cradle);
  return (height: number) => {
    cradle.visible = height > 0.04;
    cradle.scale.y = Math.max(0.001, height);
  };
}
