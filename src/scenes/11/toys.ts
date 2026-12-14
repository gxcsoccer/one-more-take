import * as T from 'three';
import { dist, mix, p, type Point } from './model';

type Parent = T.Object3D;
export type Paint = number | T.Material;
const orb = new T.SphereGeometry(1, 24, 16);
const drum = new T.CylinderGeometry(1, 1, 1, 32).rotateX(Math.PI / 2);
const palette = new Map<number, T.Material>();
export function paint(colour: Paint) {
  if (typeof colour !== 'number') return colour;
  if (!palette.has(colour)) palette.set(colour, new T.MeshPhongMaterial({
    color: colour, specular: 0x373635, shininess: 30,
  }));
  return palette.get(colour)!;
}
export const lamp = (color: number) => new T.MeshBasicMaterial({ color });
export const cream = 0xffefc6, brass = 0xf6af27, ink = 0x132840, navy = 0x11415a;
export const red = 0xf13f46, coral = 0xff7873, teal = 0x249d9c, mint = 0x8be0c7;
export const cyan = 0x34c6ff, gold = 0xffd329;

export function place<A extends Parent>(node: A, at: Point, z = 0) {
  node.position.set(at.x, -at.y, z);
  return node;
}

export function group(parent: Parent, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  parent.add(node);
  return place(node, p(x, y), z);
}

export function solid(parent: Parent, shape: T.BufferGeometry, paintId: Paint, x: number, y: number, z: number) {
  const node = new T.Mesh(shape, paint(paintId));
  parent.add(node);
  return place(node, p(x, y), z);
}

export function ball(parent: Parent, colour: Paint, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
  const node = solid(parent, orb, colour, x, y, z);
  node.scale.set(rx, ry, rz);
  return node;
}

export function disc(parent: Parent, colour: Paint, x: number, y: number, z: number, radius: number, depth = 6) {
  const node = solid(parent, drum, colour, x, y, z);
  node.scale.set(radius, radius, depth);
  return node;
}

export function ring(parent: Parent, colour: Paint, x: number, y: number, z: number, r: number, rim: number) {
  return solid(parent, new T.TorusGeometry(r, rim, 10, 40), colour, x, y, z);
}

export function relief(parent: Parent, colour: Paint, shape: T.Shape, x: number, y: number, z: number, depth: number, rim: number) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth, bevelEnabled: rim > 0, bevelSize: rim, bevelThickness: rim, bevelSegments: 3, curveSegments: 10,
  });
  return solid(parent, geo, colour, x, y, z);
}

export function panel(parent: Parent, colour: Paint, x: number, y: number, z: number,
  w: number, h: number, radius: number, depth = 4, rim = 2) {
  const a = w / 2 - rim, b = h / 2 - rim;
  const r = Math.min(a, b, Math.max(0, radius - rim));
  const shape = new T.Shape();
  shape.moveTo(-a + r, -b);
  shape.lineTo(a - r, -b);
  shape.quadraticCurveTo(a, -b, a, -b + r);
  shape.lineTo(a, b - r);
  shape.quadraticCurveTo(a, b, a - r, b);
  shape.lineTo(-a + r, b);
  shape.quadraticCurveTo(-a, b, -a, b - r);
  shape.lineTo(-a, -b + r);
  shape.quadraticCurveTo(-a, -b, -a + r, -b);
  return relief(parent, colour, shape, x, y, z, depth, rim);
}

export function link(parent: Parent, colour: Paint, a: Point, b: Point, z: number, radius: number, depth = 4) {
  const c = mix(a, b, 0.5);
  const bar = panel(parent, colour, c.x, c.y, z, dist(a, b) + radius * 2, radius * 2, radius, depth, Math.min(radius * 0.55, 5));
  bar.rotation.z = -Math.atan2(b.y - a.y, b.x - a.x);
  return bar;
}

/** Round the route on the set once. A moving bead then follows that exact
 * curve by distance, even while the audience winds the scene backwards. */
export function path(points: Point[], z: number) {
  return new T.CatmullRomCurve3(points.map(q => new T.Vector3(q.x, -q.y, z)));
}
export type Route = ReturnType<typeof path>;
export function hose(parent: Parent, colour: Paint, route: Route, radius: number) {
  return solid(parent, new T.TubeGeometry(route, 10 * route.points.length, radius, 10), colour, 0, 0, 0);
}

export function bolt(parent: Parent, x: number, y: number, z: number, r = 6) {
  disc(parent, ink, x, y, z, r + 1);
  disc(parent, brass, x, y, z + 2, r);
  panel(parent, 0x935532, x, y, z + 5, r * 1.4, r * 0.4, 1, 1, 0).rotation.z = 0.63;
}
