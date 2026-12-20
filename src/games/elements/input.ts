import { type Bridge } from '../../sim/elements/bridge';
import type { View } from './bench';

export function input(canvas: HTMLCanvasElement, game: () => Bridge, view: () => View, dismiss: () => void) {
  let finger: number | undefined;
  function point(e: PointerEvent) {
    const v = view();
    return {
      x: ((e.clientX * v.width) / canvas.clientWidth - v.left) / v.scale,
      y: ((e.clientY * v.height) / canvas.clientHeight - v.top) / v.scale,
    };
  }
  function cancel() {
    if (finger === undefined) return;
    game().up(true);
    const id = finger;
    finger = undefined;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.style.cursor = 'grab';
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || finger !== undefined) return;
    if (!game().down(point(e))) return;
    dismiss();
    finger = e.pointerId;
    canvas.setPointerCapture(finger);
    canvas.style.cursor = 'grabbing';
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId === finger) game().move(point(e));
  };
  canvas.onpointerup = (e) => {
    if (e.pointerId !== finger) return;
    game().move(point(e));
    game().up();
    cancel();
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (e.pointerId === finger) cancel();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener('blur', cancel);
  return cancel;
}
