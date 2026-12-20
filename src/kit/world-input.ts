import type { View } from './world-scene';

type Point = { x: number; y: number };
export interface WorldInput {
  pressed?(held: boolean): void;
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
  // A declined contact still holds the picture. Only an accepted
  // contact can own a drag, even when another finger landed first.
  const contacts = input.pressed && new Set<number>();
  function end(id: number, cancel = true) {
    if (id !== finger && !contacts?.has(id)) return;
    if (contacts?.delete(id) && !contacts.size) input.pressed?.(false);
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    if (id === finger) {
      finger = undefined;
      canvas.style.cursor = 'grab';
      input.up(cancel);
    }
  }
  function reset() {
    if (finger !== undefined) end(finger);
    contacts?.forEach((id) => end(id));
  }
  canvas.onpointerdown = (e) => {
    const v = view();
    if (!v || canvas.inert) return;
    const id = e.pointerId;
    if (contacts) {
      if (contacts.has(id)) return;
      contacts.add(id);
      canvas.setPointerCapture(id);
      if (contacts.size === 1) input.pressed?.(true);
    }
    if (e.button !== 0 || finger !== undefined || !input.down(point(e, v), v)) return;
    finger = id;
    if (!contacts) canvas.setPointerCapture(id);
    canvas.style.cursor = 'grabbing';
  };
  canvas.onpointermove = (e) => {
    const v = view();
    if (v && finger === e.pointerId) input.move(point(e, v));
  };
  canvas.onpointerup = (e) => {
    const v = view();
    if (v && finger === e.pointerId) input.move(point(e, v));
    end(e.pointerId, !v);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => end(e.pointerId);
  canvas.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener('blur', reset);
  return reset;
}
