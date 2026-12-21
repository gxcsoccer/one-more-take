import { type Brush, worldArt, type WorldSheet, type Stops } from '../../kit/sprites';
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

// Draw the fixed scenery in bitmap pixels. On a short screen the
// finished experiment can slide into the unused left margin. Extend
// only the distant scenery beyond the right edge of the board.
export function scenery(c: Brush, back: HTMLCanvasElement, left: number) {
  const shift = Math.min(0, c.getTransform().e - left);
  c.save();
  c.resetTransform();
  c.drawImage(back, shift, 0);
  if (shift < -0.01) {
    const w = Math.max(1, Math.floor(left * 0.76));
    c.drawImage(back, back.width - w, 0, w, back.height, back.width - w + shift, 0, w - shift, back.height);
  }
  c.restore();
}
