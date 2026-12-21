import standIn from './stand-in.jpg?inline';
import type { Vector3 } from 'three';
import type { Stage } from '../../kit/stage';

// Compose in the existing camera, then expose the same instant at print
// resolution even if the device is running a low-resolution live preview.
export function still(stage: Stage, target: Vector3, span: number) {
  const focus = target.clone();
  return stage.nextFrame(() => {
    const camera = stage.camera;
    const { fullWidth, fullHeight, offsetX, offsetY, width, height } = camera.view!;
    const p = stage.toClient(focus.x, focus.y, focus.z);
    const rect = stage.renderer.domElement.getBoundingClientRect();
    const right = stage.toClient(focus.x + span / 2, focus.y, focus.z);
    const size = (2 * (right.x - p.x) * width) / rect.width;
    const left = offsetX + ((p.x - rect.left) * width) / rect.width - size / 2;
    const top = offsetY + ((p.y - rect.top) * height) / rect.height - size / 2;
    return stage.squareStills(896, (shoot) => {
      try {
        camera.setViewOffset(fullWidth, fullHeight, left, top, size, size);
        const render = shoot();
        const page = document.createElement('canvas');
        page.width = page.height = render.width;
        page.getContext('2d')!.drawImage(render, 0, 0);
        return page;
      } finally {
        camera.setViewOffset(fullWidth, fullHeight, offsetX, offsetY, width, height);
      }
    });
  });
}

// The six photos and their JSON wrapper stay below 600k characters.
// Leave room for the run id and the album keys.
function printJPEG(canvas: HTMLCanvasElement): string {
  for (const quality of [0.92, 0.86, 0.8, 0.72, 0.6]) {
    const src = canvas.toDataURL('image/jpeg', quality);
    if (!src.startsWith('data:image/jpeg;base64,')) throw new Error('Empty print');
    if (src.length < 98000) return src;
  }
  if (canvas.width <= 256) throw new Error('Print exceeds album budget');
  const smaller = document.createElement('canvas');
  smaller.width = smaller.height = Math.floor(canvas.width * 0.8);
  const ctx = smaller.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
  return printJPEG(smaller);
}

// Both the readback and JPEG encoder can fail independently. Retry from a
// new frame. The illustrated card is already encoded and works offline.
export async function capturePrint(capture: () => Promise<HTMLCanvasElement>, missed = false) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const frame = await capture();
      return { frame, src: printJPEG(frame) };
    } catch {
      // The first attempt may have lost the drawing buffer on a resize.
    }
  }
  // An unexposed negative must never show a smiling flower.
  return { frame: undefined, src: missed ? '' : standIn };
}
