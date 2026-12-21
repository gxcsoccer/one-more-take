/** The reporter's demonstrations use the toys and shadow geometry from the shoot.
 * Each option starts from the same arrangement, including the second try. */
import { DUCK, maskTop, shadowMask } from '../../sim/light';
import { GRID, lampAt, monster } from './rules';

export const home = { lampZ: 80, duckX: 0, duckZ: monster.duck.z, size: 1, power: 1, pale: 0, wall: 0 };
export type Pose = typeof home;
export const seat = 8;

export function heightOf(p: Pose) {
  const parts = p.size === 1 ? DUCK : DUCK.map(({ c, r }) => ({
    c: { x: c.x * p.size, y: c.y * p.size, z: c.z * p.size },
    r: { x: r.x * p.size, y: r.y * p.size, z: r.z * p.size },
  }));
  const mask = shadowMask(lampAt(p.lampZ - p.wall), parts, { x: p.duckX, z: p.duckZ - p.wall, yaw: 0 }, GRID);
  return maskTop(mask, GRID);
}

export function startPose(id: string) {
  return { ...home, lampZ: id === 'L-position' || id === 'L-fair' ? 60 : id === 'L-table' ? 70 : home.lampZ };
}

export interface Act {
  kind: 'measure' | 'position' | 'ray';
  from: Pose;
  to: Pose;
  /** Dotted comparison, then the actual measurement in gold. */
  compare?: number;
  actual?: number;
}

export function actFor(id: string, option: number): Act {
  const from = startPose(id);
  const move = (change: Partial<Pose>) => ({ ...from, ...change });
  const measure = (change: Partial<Pose>, compare = heightOf(from)): Act => {
    const to = move(change);
    return { kind: 'measure', from, to, compare, actual: heightOf(to) };
  };
  switch (id) {
    case 'L-size-lamp':
      return measure([{ lampZ: 60 }, { lampZ: 98 }, { power: 2.8 }, { duckZ: 18 }][option]);
    case 'L-table':
      return measure({ lampZ: 60 }, heightOf(move({ lampZ: [60, 70, 80, 90][option] })));
    case 'L-fair':
      return measure([{ lampZ: 92 }, { lampZ: 87, size: 1.28 }, { wall: 15 }, { lampZ: 85, duckZ: 28, wall: 10 }][option]);
    case 'L-brighter':
      return measure({ power: 2.8 }, heightOf(from) + [0, 10, -10, -heightOf(from)][option]);
    case 'L-object-screen':
      return measure({ duckZ: 18 }, heightOf(from) + [0, 10, 0, 0][option]);
    case 'L-position':
      return { kind: 'position', from, to: move([{ duckX: -10 }, { size: 1.18 }, { pale: .95 }, { power: 0 }][option]) };
    case 'L-see': case 'L-source': case 'L-why-shadow': {
      const off = id === 'L-source' ? option > 0 : id === 'L-see' ? option === 1 || option === 2 : option === 2;
      return { kind: 'ray', from, to: move({ power: off ? 0 : 1 }) };
    }
    default: throw new Error('Unknown experiment ' + id);
  }
}

export function interpolate(a: Pose, b: Pose, progress: number) {
  const v = Math.max(0, Math.min(progress, 1)), f = v * v * (3 - 2 * v);
  const result = { ...a };
  for (const k of Object.keys(result) as (keyof Pose)[]) result[k] += (b[k] - a[k]) * f;
  return result;
}
