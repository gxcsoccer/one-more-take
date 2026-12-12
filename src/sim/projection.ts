/** Parallel cutout and receiving planes, with a point source on an oblique
 * axis. Distances run along the ray. The outline is relative to the pivot. */
export type Profile = { outlineXY: number[][]; depthCm: number };
export type Path = { toProp: number; toScreen: number; incidence: number };

export function silhouette(profile: Profile, path: Path, rotation: number) {
  const { toProp: a, toScreen: b, incidence } = path;
  const normal = Math.cos(incidence), along = Math.sin(incidence);
  const c = Math.cos(rotation), s = Math.sin(rotation);
  const mid = (a + b) / a;
  let left = Infinity, right = -Infinity;
  // The far and near edges of thick card separate under side lighting.
  const faces = [-.5, .5].map(side => {
    const k = (a + b) * normal / (a * normal - side * profile.depthCm);
    const shift = along * (a * k - a - b);
    return profile.outlineXY.map(([x, y]) => {
      const u = (c * x - s * y) * k + shift;
      left = Math.min(left, u);
      right = Math.max(right, u);
      return { x: u, y: (x * s + y * c) * k };
    });
  });
  return { faces, left, right, width: right - left, magnification: mid };
}
