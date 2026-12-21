import * as T from 'three';
import { along, tip, world, type Node, type Plant } from '../../sim/grow';
import { arch, soil, stem } from './space';

const sides = 12;
const rootFinish = new T.MeshStandardMaterial({
  color: 0xffdfa1,
  vertexColors: true,
  roughness: 0.6,
  emissive: 0x4a220a,
});
const oldWood = rootFinish.clone();
oldWood.color.set(0xf3be78);
oldWood.emissive.set(0x421e0a);
const stemFinish = new T.MeshStandardMaterial({
  color: 0x8cbc38,
  vertexColors: true,
  roughness: 0.61,
  emissive: 0x0c1b00,
});

// Extrude a tapering skin along the *actual* route. Rings use a fixed forward
// axis so that a change in the direction of growth doesn't twist the ridges.
function strand(parent: T.Group, rows: number, green: boolean) {
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(rows * sides * 3), 3).setUsage(T.DynamicDrawUsage);
  const normal = new T.BufferAttribute(new Float32Array(rows * sides * 3), 3).setUsage(T.DynamicDrawUsage);
  const color = new T.BufferAttribute(new Float32Array(rows * sides * 3), 3);
  const index: number[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i,
        b = j * sides + ((i + 1) % sides);
      const light = 0.87 + 0.115 * Math.cos((6 * i * Math.PI) / sides) + 0.055 * Math.sin(0.62 * j + i);
      color.setXYZ(a, light, light, light);
      if (j < rows - 1) index.push(a, b, a + sides, a + sides, b, b + sides);
    }
  geo.setIndex(index);
  geo.setAttribute('position', pos);
  geo.setAttribute('normal', normal);
  geo.setAttribute('color', color);
  const mesh = new T.Mesh(geo, green ? stemFinish : rootFinish);
  mesh.frustumCulled = false;
  mesh.castShadow = green;
  mesh.receiveShadow = true;
  parent.add(mesh);
  const tangent = new T.Vector3(),
    left = new T.Vector3(),
    front = new T.Vector3();
  return (points: T.Vector3[], thick: number) => {
    const n = points.length;
    for (let j = 0; j < n; j++) {
      tangent.subVectors(points[Math.min(j + 1, n - 1)], points[Math.max(0, j - 1)]).normalize();
      left.set(-tangent.y, tangent.x, 0).normalize();
      front.crossVectors(tangent, left);
      const r = thick * (1 - ((green ? 0.29 : 0.56) * j) / (n - 1));
      for (let i = 0; i < sides; i++) {
        const a = (2 * Math.PI * i) / sides,
          k = j * sides + i;
        const dx = left.x * Math.cos(a) + front.x * Math.sin(a),
          dy = left.y * Math.cos(a) + front.y * Math.sin(a),
          dz = front.z * Math.sin(a);
        const width = r * (1 + 0.038 * Math.cos(3 * a + j * 0.15));
        normal.setXYZ(k, dx, dy, dz);
        pos.setXYZ(
          k,
          points[j].x + dx * width,
          points[j].y + dy * width,
          points[j].z + dz * width * (green ? 1 : 0.56)
        );
      }
    }
    geo.setDrawRange(0, (n - 1) * sides * 6);
    pos.needsUpdate = normal.needsUpdate = true;
  };
}

function sample(path: Node[], start: number, limit: number) {
  const end = tip(path).s;
  const n = Math.min(limit - 1, Math.max(1, Math.ceil((end - start) / 4)));
  return Array.from({ length: n + 1 }, (_, i) => along(path, start + ((end - start) * i) / n));
}

export function fibres(parent: T.Group) {
  const drawStem = strand(parent, 132, true);
  const roots: T.Group[] = [];
  const strands: ReturnType<typeof strand>[] = [];
  const ends: Node[] = [];
  const hairs: T.Group[] = [];
  return (p: Plant, bow: { x: number; y: number }, oldCount = 0) => {
    const path = p.shoots[0].path;
    const points = sample(path, 0, 128).map((q) => arch(stem(world(p, q)), (q.s - 43) / (tip(path).s - 43), bow));
    points[0].y -= 0.46;
    points.push(points[points.length - 1].clone().add(new T.Vector3(0, 2.05, 0)));
    drawStem(points, 0.61);
    for (let i = 0; i < Math.max(roots.length, p.roots.length); i++) {
      if (!roots[i]) {
        const root = new T.Group();
        roots.push(root);
        parent.add(root);
        strands.push(strand(root, 220, false));
        const fuzz = new T.Group();
        root.add(fuzz);
        hairs.push(fuzz);
      }
      const r = p.roots[i];
      roots[i].visible = !!r;
      const skin = roots[i].children[0] as T.Mesh;
      skin.material = i < oldCount ? oldWood : rootFinish;
      if (!r || tip(r.path) === ends[i]) continue;
      ends[i] = tip(r.path);
      const nodes = sample(r.path, r.start, 220);
      strands[i](
        nodes.map((q) => soil(q)),
        r.start ? 0.32 : i === 0 ? 0.48 : 0.37
      );
      const fuzz = hairs[i];
      // Lateral root hairs are part of the skin, never extra intake points.
      for (const m of fuzz.children) (m as T.Mesh).geometry.dispose();
      fuzz.clear();
      for (let s = r.start + 12; s < ends[i].s - 10 && s < r.start + 390; s += 17) {
        const q = along(r.path, s);
        const a = soil(q, -0.035);
        const d = soil(along(r.path, s + 3)).sub(a);
        const sign = Math.cos(s * 21) > 0 ? -1 : 1;
        const width = (1.15 + Math.sin(s) * 0.42) * sign;
        const x = a.x + width;
        if (Math.abs(q.x - width / 0.078) > 175 || q.y > 142) continue;
        const b = a.clone().add(new T.Vector3(width * 0.36 + d.x, 0.08 + d.y, 0));
        const e = a.clone().add(new T.Vector3(x - a.x, -0.62 - 0.33 * Math.sin(s * 3), 0));
        strand(fuzz, 6, false)(new T.QuadraticBezierCurve3(a, b, e).getPoints(5), 0.105);
      }
    }
  };
}
