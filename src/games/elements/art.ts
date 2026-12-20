import { worldArt, type WorldSheet, type Stops } from '../../kit/sprites';
export { dot, arc, tau, glow, type Brush } from '../../kit/sprites';

interface Kit extends WorldSheet {
  sky: Stops;
  depth?: Stops;
}
export function artFor(world: 'heat' | 'matter', level: number) {
  return worldArt<Kit>(world, level);
}
export type Art = Awaited<ReturnType<typeof artFor>>;

export function layer(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}
