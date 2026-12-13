import * as THREE from 'three';
import { expect, it } from 'vitest';
import { meshes } from './assets';

it('finds all meshes under a named part, including a single mesh or a split material', () => {
  const part = new THREE.Group(), nested = new THREE.Group();
  const a = new THREE.Mesh(), b = new THREE.Mesh();
  new THREE.Group().add(part, new THREE.Mesh());
  part.add(a, nested, new THREE.SpotLight());
  nested.add(b);
  expect(meshes(a)).toEqual([a]);
  expect(meshes(part)).toEqual([a, b]);
  expect(meshes(new THREE.Group())).toEqual([]);
});
