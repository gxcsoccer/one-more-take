import * as T from 'three';
import { group } from '../../../kit/props/workshop';
import { smooth } from './model';

// The slap starts at the left tub. The crest rolls towards the camera,
// spreads across the stage and leaves a shallow sheet draining off the edge.
export function tide(at: number) {
  const age = at - 1.05;
  const run = smooth(age / 1.98), drain = smooth((age - 1.52) / 1.78);
  const force = smooth(age / 1.1) * (1 - smooth((age - 1.39) / .59));
  const depth = 10.51 * smooth(age / .91) * (1 - drain);
  return {
    age, force, depth, run, drain, z: 6 + 86 * run,
    x: -18.9 + 18.9 * smooth(age / 1.81),
    half: 10.6 + 77 * smooth(age / 1.53),
    active: age > 0 && age < 3.3,
    soak: smooth((age - .99) / .47) * (1 - drain),
  };
}

export function tidalWave(parent: T.Group) {
  const tank = group(parent);
  const nx = 70, nz = 42, vertices = (nx + 1) * (nz + 1);
  const geo = new T.PlaneGeometry(1, 1, nx, nz);
  const pos = geo.getAttribute('position') as T.BufferAttribute;
  const pigments = new T.BufferAttribute(new Float32Array(vertices * 3), 3);
  pos.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('color', pigments);
  const deep = new T.Color(0x026b89), shallow = new T.Color(0x2ed9ce), white = new T.Color(0xeeffff);
  const ink = new T.Color();
  const surface = new T.Mesh(geo, new T.MeshStandardMaterial({
    side: T.DoubleSide, vertexColors: true, roughness: .25, metalness: .12,
    emissive: 0x094559, emissiveIntensity: .65,
  }));
  surface.frustumCulled = false;
  tank.add(surface);
  const spray = new T.InstancedMesh(new T.SphereGeometry(1, 10, 7),
    new T.MeshStandardMaterial({ color: 0xeeffff, emissive: 0xaeffff, emissiveIntensity: .58 }), 230);
  spray.frustumCulled = false;
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
  tank.add(spray);
  const dummy = new T.Object3D();
  const put = (i: number, x: number, y: number, z: number, radius: number, stretch: number) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(radius, radius * stretch, radius);
    dummy.updateMatrix();
    spray.setMatrixAt(i, dummy.matrix);
  };
  return (at: number) => {
    const { active, x, z, half, force, run, depth, drain, age } = tide(at);
    tank.visible = active;
    if (!active) return;
    const elev = (s: number) => force * (42 - 18 * s * s
      + 1.55 * Math.sin(15 * s - age * 4) + 1.08 * Math.cos(32 * s + 13 * age));
    const spread = smooth(age / 1.26);
    const span = (s: number) => z - (5 + 10 * run) * s * s + 1.56 * Math.cos(7 * s + age * 6);
    // Rear wall, curling lip and face share a continuous grid. Each row
    // includes shorter ripples moving back from the face after impact.
    for (let j = 0; j <= nz; j++) {
      const v = j / nz;
      const roll = Math.max(0, (v - .52) / .48);
      const crest = Math.sin(roll * Math.PI);
      const curl = Math.sin(roll * Math.PI * 2);
      for (let i = 0; i <= nx; i++) {
        const s = i / nx * 2 - 1, index = j * (nx + 1) + i;
        const pz = -48 + (span(s) + 48) * Math.min(1, v / .8) + 19 * Math.max(0, (v - .8) * 5)
          - 8.8 * curl * force;
        const px = x + half * s;
        const ripple = Math.sin(.58 * px + .26 * pz + age * 6) + .72 * Math.sin(.73 * pz - age * 9 + s * 4);
        const edge = smooth((1 - Math.abs(s)) / (.43 - .25 * spread));
        const py = ((depth + ripple * (1 - drain)) * smooth(v / .3) * smooth((1 - v) / .12)
          + elev(s) * crest) * edge + (v < .08 || v > .98 || !edge ? -1 : 0);
        pos.setXYZ(index, px, py, pz);
        ink.copy(deep).lerp(shallow, .45 + .21 * ripple + .18 * crest);
        ink.lerp(white, smooth((crest + .047 * ripple - .83) / .18) * force);
        pigments.setXYZ(index, ink.r, ink.g, ink.b);
      }
    }
    pos.needsUpdate = pigments.needsUpdate = true;
    geo.computeVertexNormals();
    // Small droplets carry their launch velocity and arc back down.
    for (let i = 0; i < spray.count; i++) {
      const s = ((i * .61803399) % 1) * 2 - 1;
      const u = (age * 1.31 + i * .3701) % 1;
      const flight = 4 * u * (1 - u);
      const radius = (.24 + .44 * Math.cos(i * 3.71) ** 2) * flight;
      const px = x + half * s;
      const edge = smooth((1 - Math.abs(s)) / (.43 - .25 * spread));
      if (i < 137) {
        put(i, px + 3.1 * s * u, (depth + elev(s)) * edge + (flight * (5 + i % 12) - 3) * force,
          span(s) + u * 12, radius * force, 1.42);
      } else {
        put(i, px, depth * edge + Math.sin(i + age * 4), 5 + Math.min(z, 64) * ((i * .71) % 1),
          radius * 1.93 * smooth(depth / 3) * edge, .28);
      }
    }
    spray.instanceMatrix.needsUpdate = true;
  };
}
