import { begin, move, release, tip, world, type Plant, type Point } from '../../sim/grow';
import type { View } from './land';
import type { demo } from './demo';

export function controls(
  canvas: HTMLCanvasElement,
  plant: () => Plant,
  view: () => View,
  guide: () => ReturnType<typeof demo> | undefined,
  activate: () => void
) {
  let contact: number | undefined;
  let adjustment: Point = { x: 0, y: 0 };
  function point(e: PointerEvent) {
    const r = canvas.getBoundingClientRect(),
      v = view();
    return { x: (e.clientX - r.left) / v.unit - v.half, y: (e.clientY - r.top) / v.unit + v.top };
  }
  function cancel() {
    if (contact !== undefined && canvas.hasPointerCapture(contact)) canvas.releasePointerCapture(contact);
    contact = undefined;
    release(plant());
    canvas.style.cursor = 'grab';
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || contact !== undefined || plant().won) return;
    const p = plant(),
      pos = point(e);
    const radius = Math.max(48, 48 / view().unit);
    const ghost = guide()?.p;
    let hit = pos;
    if (ghost) {
      const near = (q: Point) => Math.hypot(pos.x - q.x, pos.y - q.y) < radius;
      if (pos.y < 0 && pos.y < tip(p.shoots[0].path).y && ghost.shoots[0].path.some(near))
        hit = world(p, tip(p.shoots[0].path));
      if (pos.y > 0 && pos.y > tip(p.roots[0].path).y && ghost.roots[0].path.some(near)) hit = tip(p.roots[0].path);
    }
    const held = begin(p, hit, radius, pos);
    if (!held || p.need) activate();
    if (!held) return;
    const snapped = p.drag!.from;
    adjustment = { x: snapped.x - pos.x, y: snapped.y - pos.y };
    contact = e.pointerId;
    canvas.setPointerCapture(contact);
    canvas.style.cursor = 'grabbing';
  };
  function track(e: PointerEvent) {
    const q = point(e);
    move(plant(), { x: q.x + adjustment.x, y: q.y + adjustment.y }, q);
    if (plant().started) activate();
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId === contact) track(e);
  };
  canvas.onpointerup = (e) => {
    if (e.pointerId !== contact) return;
    track(e);
    cancel();
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (e.pointerId === contact) cancel();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener('blur', cancel);
  return cancel;
}
