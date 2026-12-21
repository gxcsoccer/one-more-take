import * as T from 'three';
import { meshes } from '../../kit/assets';
import type { Stage } from '../../kit/stage';

const names = [
  'plant-flats',
  'plant-window',
  'plant-slider',
  'plant-loupe',
  'plant-pot',
  'plant-flower',
  'plant-canopy',
  'plant-drip',
  'plant-stage',
  'plant-hat',
  'plant-scarf',
  'plant-parasol',
  'cookie-tripod',
  'cookie-camera',
  'heat-photo',
] as const;
export type Props = Record<(typeof names)[number], T.Group>;

export async function loadProps(stage: Stage) {
  const props = {} as Props;
  await Promise.all(
    names.map(async (name) => {
      const g = await stage.art.model(name);
      if (!g) throw new Error('Missing ' + name);
      for (const m of meshes(g)) {
        const material = m.material as T.MeshStandardMaterial;
        m.receiveShadow = true;
        m.castShadow = !material.transparent;
      }
      props[name] = g;
      stage.art.loaded.push('model:' + name);
    })
  );
  return props;
}
