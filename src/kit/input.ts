import type { Stage } from './stage';
import type { Run } from './run';

type Point = { x: number; y: number };
export interface Grip {
  position(): Point;
  height: number;
  drag(point: { x: number; z: number }): void;
}

/** Bind a finger to the nearest free grip until release. Preserve the
 * screen offset from the grip when projecting back onto its rail. */
export function controls(stage: Stage, run: Run, grips: Grip[], on: {
  tap(x: number, y: number): boolean;
  action(): void;
  pause(paused: boolean): void;
  checkpoint(): void;
}) {
  const canvas = stage.renderer.domElement;
  const hands = new Map<number, { grip: Grip; dx: number; dy: number }>();
  const keys = new Set<string>();
  let touches = 0;
  function clear() { keys.clear(); hands.clear(); }
  canvas.addEventListener('pointerdown', e => {
    if (!run.canMove || on.tap(e.clientX, e.clientY)) return;
    const held = new Set([...hands.values()].map(h => h.grip));
    let best = Infinity;
    for (const grip of grips) {
      if (held.has(grip)) continue;
      const p = grip.position(), dx = p.x - e.clientX, dy = p.y - e.clientY;
      const dist = Math.hypot(dx, dy);
      if (dist >= best) continue;
      best = dist;
      hands.set(e.pointerId, { grip, dx, dy });
    }
    if (hands.has(e.pointerId)) { canvas.setPointerCapture(e.pointerId); touches++; }
  });
  canvas.addEventListener('pointermove', e => {
    const h = hands.get(e.pointerId);
    if (!h || !run.canMove) return;
    const p = stage.tablePoint(e.clientX + h.dx, e.clientY + h.dy, h.grip.height);
    if (p) h.grip.drag(p);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(type, e => { if (hands.delete(e.pointerId)) on.checkpoint(); });
  }
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' && run.playing && !e.repeat) return on.pause(!run.paused);
    if (!run.canMove) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (run.phase === 'blind') { e.preventDefault(); if (!e.repeat) on.action(); }
      return;
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', e => { if (keys.delete(e.code)) on.checkpoint(); });
  window.addEventListener('blur', clear);
  window.addEventListener('pagehide', on.checkpoint);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && run.playing) on.pause(true);
  });
  return {
    clear,
    get touches() { return touches; },
    get x() { return Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')); },
    get z() { return Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')); },
  };
}
