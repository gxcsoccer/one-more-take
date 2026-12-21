/** The tabletop seen through a shifted lens. The wall at z = 0 is parallel
 * to the image. Lengths are in centimetres on the set. */
export function nightView(aspect: number) {
  const pos = { x: -800, y: 570, z: 2000 };
  const height = Math.max(91.6, 122.6 / aspect);
  return { pos, height, width: height * aspect, centreY: 13.8 };
}

export const gripHeight = { lamp: 3.8, duck: 8.5 };
export const lampBack = 4;

/** Signed distances along the two grips' paths, in CSS pixels at the smaller tablet size. */
const { height, pos } = nightView(1180 / 820);
const px = 820 / height;
export const duckTravel = (x: number, z: number) => px * x * pos.z / (pos.z - z);
export const lampTravel = (z: number) =>
  px * Math.hypot(pos.x, pos.y - gripHeight.lamp) * (z + lampBack) / (pos.z - z - lampBack);

/** Leave the right side of the table free for the press and the bottom for choices. */
export function interviewView(aspect: number) {
  const height = Math.max(142, 196 / aspect), width = height * aspect;
  return { pos: nightView(aspect).pos, height, width, centreY: 1, centreX: .21 * width };
}
