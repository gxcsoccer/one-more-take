import type { View } from './world-scene';

type Point = { x: number; y: number };
export interface WorldInput {
  down(p: Point, view: View): boolean;
  move(p: Point): void;
  up(cancel: boolean): void;
}

export function worldInput(canvas: HTMLCanvasElement, view: () => View | undefined, input: WorldInput) {
  let finger: number | undefined;
  function point(e: PointerEvent, v: View) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (((e.clientX - r.left) * v.width) / r.width - v.left) / v.scale,
      y: (((e.clientY - r.top) * v.height) / r.height - v.top) / v.scale,
    };
  }
  function end(cancel = true) {
    const id = finger;
    if (id === undefined) return;
    finger = undefined;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.style.cursor = 'grab';
    input.up(cancel);
  }
  canvas.onpointerdown = (e) => {
    const v = view();
    // A thumb resting on empty space can be the primary pointer.
    // Claim only the first gesture the world accepts.
    if (!v || canvas.inert || e.button !== 0 || finger !== undefined) return;
    if (!input.down(point(e, v), v)) return;
    finger = e.pointerId;
    canvas.setPointerCapture(finger);
    canvas.style.cursor = 'grabbing';
  };
  canvas.onpointermove = (e) => {
    const v = view();
    if (v && finger === e.pointerId) input.move(point(e, v));
  };
  canvas.onpointerup = (e) => {
    if (finger !== e.pointerId) return;
    const v = view();
    if (v) input.move(point(e, v));
    end(!v);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (e.pointerId === finger) end();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener('blur', () => end());
  return () => end();
}
