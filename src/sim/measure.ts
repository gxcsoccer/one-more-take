/** Different props have their own calibrated cross sections (cm²).
 * The free surface stays level even when part of the base is exposed. */
export const radius = 3.995126724, height = 13.382 - .865, full = 500;
type Cylinder = { radius: number; height: number; area: number };
const measure: Cylinder = { radius, height, area: 50 };

export function pour(angle: number, ml = full, cylinder = measure) {
  const { radius, height, area } = cylinder;
  const slope = Math.tan(Math.min(Math.PI / 2, angle));
  const rise = radius * slope, lip = height - rise;
  // Integrate the liquid depth over a circular segment. u is the point
  // where the surface meets the bottom, in units of the radius.
  function volume(mid: number) {
    if (mid >= rise) return mid * area;
    if (mid <= -rise) return 0;
    const u = -mid / rise, h = Math.sqrt(1 - u * u);
    return area / Math.PI * (mid * (Math.acos(u) - u * h) + rise * 2 / 3 * h ** 3);
  }
  let middle = Math.min(ml / area, lip);
  if (middle < rise && volume(middle) > ml) {
    // A small measure can uncover its base before the first drop spills.
    let low = -rise, high = middle;
    for (let i = 0; i < 34; i++) {
      middle = (low + high) / 2;
      if (volume(middle) < ml) low = middle;
      else high = middle;
    }
  }
  const remaining = Math.max(0, Math.min(ml, volume(middle)));
  const depth = (x: number) => Math.max(0, Math.min(height, middle + x * slope));
  return { depth, remaining, poured: ml - remaining, edge: slope ? Math.max(-radius, -middle / slope) : -radius };
}

/** Angle at which this much liquid just meets the rim. When part of
 * the floor is dry, invert the same circular segment used for pouring. */
export function tiltFor(ml: number, cylinder: Cylinder) {
  const { radius, height, area } = cylinder;
  if (ml <= 0) return Math.PI / 2;
  if (ml >= area * height / 2) return Math.atan(Math.max(0, height - ml / area) / radius);
  let low = Math.atan(height / (2 * radius)), high = Math.PI / 2;
  for (let i = 0; i < 32; i++) {
    const tilt = (low + high) / 2;
    if (pour(tilt, height * area, cylinder).remaining > ml) low = tilt;
    else high = tilt;
  }
  return (low + high) / 2;
}
