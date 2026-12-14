import { onBoard, distance, propAt, seatAt } from './layout';
import { mounted, open, slots, type Board, type Part, type Point, type Slot } from './model';
import type { Drag } from './set';

type Key = 'clap' | 'replay' | 'pause' | 'reset';
export function input(
  canvas: HTMLCanvasElement,
  editable: () => Board | undefined,
  place: (p: Part, s?: Slot | 'tray') => void,
  key: (action: Key) => void,
  wake: () => void
) {
  let down: { id: number; start: Point; prop: Part; hood: boolean; dragging: boolean; was?: Part } | undefined;
  let selected: Part | undefined,
    drag: Drag | undefined,
    keyboard = false;
  function cancel() {
    const id = down?.id;
    down = selected = drag = undefined;
    if (id != null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  const coord = (e: PointerEvent) => onBoard(e.clientX, e.clientY);
  canvas.onpointerdown = e => {
    const b = editable();
    if (!b || down || e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    wake();
    keyboard = false;
    const start = coord(e);
    const id = propAt(b, start);
    if (selected && seatAt(start) && (!id || id !== selected)) {
      place(selected, seatAt(start));
      cancel();
      return;
    }
    if (!id) {
      if (selected && mounted(b, selected) && start.y >= 530) place(selected, 'tray');
      cancel();
      return;
    }
    if (selected && id !== selected && mounted(b, selected) && !mounted(b, id)) {
      // Selecting a different tray part replaces the pending pick.
      selected = undefined;
    }
    canvas.setPointerCapture(e.pointerId);
    const hood = id === 'shade' && mounted(b, id) && Math.abs(start.x - 512) > 28 && start.y <= 224;
    down = { id: e.pointerId, start, prop: id, hood, dragging: false, was: selected };
    selected = id;
  };
  canvas.onpointermove = e => {
    if (!down) {
      if (e.pointerType === 'mouse') {
        const b = editable();
        canvas.style.cursor = b && propAt(b, coord(e)) ? 'grab' : 'default';
      }
      return;
    }
    if (e.pointerId !== down.id) return;
    const at = coord(e);
    if (distance(at, down.start) > 7) down.dragging = true;
    if (down.dragging) {
      drag = { prop: down.prop, at, hood: down.hood };
      canvas.style.cursor = 'grabbing';
    }
  };
  canvas.onpointerup = e => {
    if (!down || e.pointerId !== down.id) return;
    const { start, prop, dragging, was, hood } = down;
    const at = coord(e);
    down = drag = undefined;
    canvas.style.cursor = 'default';
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (!editable()) {
      cancel();
      return;
    }
    if (dragging || distance(at, start) > 7) {
      const site = seatAt(at);
      const overTray = at.y >= 530 && at.y < 662 && at.x > 6 && at.x < 1018;
      if (hood) {
        if (overTray) place('leaves', 'crown');
      } else if (site || overTray) place(prop, site ?? 'tray');
      selected = undefined;
    } else if (was === prop) selected = undefined;
    wake();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = e => {
    if (down?.id === e.pointerId) cancel();
  };
  window.addEventListener('blur', cancel);
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || down) return;
    if (
      e.target instanceof HTMLButtonElement &&
      (e.code === 'Space' || e.key === 'Enter') &&
      e.target.matches(':focus-visible')
    )
      return;
    const b = editable();
    if (b && /^[1-9]$/.test(e.key)) {
      const n = Number(e.key) - 1;
      e.preventDefault();
      keyboard = true;
      wake();
      if (selected) {
        const available = slots.filter(s => open(b.level, s));
        if (available[n]) {
          place(selected, available[n]);
          selected = undefined;
        } else if (n === available.length) {
          place(selected, 'tray');
          selected = undefined;
        }
      } else if (b.tray[n]) selected = b.tray[n];
      return;
    }
    if (e.key === 'Escape' && selected) {
      cancel();
      wake();
      return;
    }
    const op =
      e.key === 'Escape' || e.key.toLowerCase() === 'p'
        ? 'pause'
        : e.key === 'Enter' || e.code === 'Space'
          ? 'clap'
          : e.key.toLowerCase() === 'r'
            ? 'replay'
            : e.key === 'Backspace'
              ? 'reset'
              : null;
    if (op) {
      e.preventDefault();
      key(op);
    }
  });
  return { cancel, status: () => ({ selected, drag, keyboard, active: !!down }) };
}
