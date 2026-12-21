import type { Vec3 } from './light';

/**
 * The cat as the stage draws it at rest, facing front: where it sits on its ledge, and its
 * body and head relative to that. It stands out from the wall, so it is judged where it
 * really is, not on the wall behind it. The stage builds the cat from these numbers.
 */
export const CAT = {
  seat: { x: 18, y: 25, z: 2.8 },
  body: { c: { x: 0, y: 1.9, z: -0.25 }, r: { x: 1.9, y: 2.2, z: 1.75 } },
  head: { c: { x: 0, y: 5.9, z: 0 }, r: 1.8 },
};

/**
 * Points on the cat's front surface, the side that faces the lamp and the audience, spread
 * evenly over what can be seen of its body and head. Evenly by area, so the share of points
 * in shadow is the share of the visible cat in shadow. The tail and the animation are left
 * out on purpose.
 */
export function catPoints(step = 0.55): Vec3[] {
  const { seat, body, head } = CAT, out: Vec3[] = [];
  const front = (c: Vec3, rx: number, ry: number, rz: number, skip?: (x: number, y: number) => boolean) => {
    for (let y = -ry + step / 2; y < ry; y += step) for (let x = -rx + step / 2; x < rx; x += step) {
      const u = x / rx, v = y / ry, d = 1 - u * u - v * v;
      if (d <= 0) continue;
      const p = { x: seat.x + c.x + x, y: seat.y + c.y + y, z: seat.z + c.z + rz * Math.sqrt(d) };
      if (!skip?.(p.x, p.y)) out.push(p);
    }
  };
  front(head.c, head.r, head.r, head.r);
  // The part of the body that the head stands in front of is not seen.
  front(body.c, body.r.x, body.r.y, body.r.z, (x, y) => Math.hypot(x - seat.x - head.c.x, y - seat.y - head.c.y) < head.r);
  return out;
}
