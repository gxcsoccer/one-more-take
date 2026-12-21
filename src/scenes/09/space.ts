import { pinch } from './days';
import { Vector3 } from 'three';
import type { Stage } from '../../kit/stage';
import type { Point } from '../../sim/grow';

export const pot = { x: -5.5, y: 0, z: 22 };
export const scale = 0.078;
export const rise = 5.1;
export const stem = (q: Point, z = 0) => new Vector3(pot.x - scale * q.x, 16.34 - scale * q.y, pot.z + z);
export const soil = (q: Point, z = 0) => new Vector3(pot.x - scale * q.x, 14.16 - 0.07 * q.y, 29 + z);
export const centre = (q: Point) => stem(q, 0.35).add(new Vector3(0, rise, 0));
export const screen = (stage: Stage, v: Vector3) => stage.toClient(v.x, v.y, v.z);
export function intoGlass(stage: Stage, at: Point) {
  const v = stage.frontPoint(at.x, at.y, 29);
  return { x: (pot.x - v.x) / scale, y: (14.16 - v.y) / 0.07 };
}
export function intoAir(stage: Stage, at: Point, from: Point, anchor: Point) {
  const v = stage.frontPoint(at.x, at.y, pot.z + 1.6);
  const start = stage.frontPoint(from.x, from.y, pot.z + 1.6);
  return { x: anchor.x + (start.x - v.x) / scale, y: anchor.y + (start.y - v.y) / scale };
}

export function shot(aspect: number, push = 0, focus = new Vector3(), extra = 0) {
  const pos = new Vector3(0, 54, 160);
  const k = pos.z / (pos.z - pot.z);
  const height = Math.max(60 + extra, 77 / aspect) * k * (1 - 0.58 * push);
  const low = 20 + extra * 0.5;
  const aim = low + (focus.y - low) * push;
  return { pos, width: height * aspect, height, centreY: pos.y + (aim - pos.y) * k, centreX: focus.x * k * push };
}

// Fit the entire glass box and flower into the left of the frame.
// The strip of prints, speech bubble and answers occupy the other edges.
export function interviewView(aspect: number, top: Vector3) {
  const pos = new Vector3(0, 54, 160);
  const k = pos.z / (pos.z - pot.z);
  const height = Math.max((top.y + 10) / 0.59, 85 / aspect);
  return {
    pos,
    width: height * k * aspect,
    height: height * k,
    centreX: (pot.x + height * aspect * 0.233) * k,
    centreY: pos.y + (height * 0.21 - pos.y) * k,
  };
}

/** A bow is a pose, not negative growth. Keep the bases of the leaves
 * planted and bend the visible stalk above them with the same transform. */
export function arch(v: Vector3, fraction: number, bow: Point & { kink?: number }) {
  const f = Math.max(0, Math.min(1, fraction));
  if (bow.kink) {
    const h = (v.y - 16.34) / scale;
    const elbow = Math.exp(-(((h - pinch) / 15.5) ** 2)),
      above = Math.min(1, Math.max(0, (h - pinch) / 50));
    v.x += bow.kink * (elbow * 2.94 - above * 1.95);
    v.y -= bow.kink * (above * 1.67 + 0.23 * elbow);
    v.z += elbow * bow.kink * 0.42;
  }
  const dip = bow.y * scale;
  v.x -= bow.x * scale * f * f;
  v.y -= dip * f * f;
  v.z += Math.sin(f * 2.85) * Math.max(0, dip) * 0.7;
  return v;
}
