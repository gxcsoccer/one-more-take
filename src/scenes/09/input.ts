import {
  onBoard,
  distance,
  propAt,
  seatAt,
  seats,
  installed,
  type SetUp,
  type Drag,
  type Item,
  type Place,
} from './layout';
import type { Point } from './model';
type Key = 'clap' | 'replay' | 'pause' | 'reset' | 'prev' | 'next' | 'rest';
export function input(
  canvas: HTMLCanvasElement,
  editable: () => SetUp | undefined,
  place: (p: Item, s?: Place | 'tray') => void,
  key: (action: Key) => void,
  wake: () => void
) {
  let down: { id: number; start: Point; prop: Item; dragging: boolean; was?: Item } | undefined;
  let selected: Item | undefined,
    drag: Drag | undefined,
    keyboard = false;
  function cancel() {
    const id = down?.id;
    down = selected = drag = undefined;
    canvas.style.cursor = 'default';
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
    if (selected && seatAt(start, b, selected) && id !== selected) {
      place(selected, seatAt(start, b, selected));
      cancel();
      return;
    }
    if (!id) {
      if (b.level === 7 && selected && start.y < 530) place(selected);
      if (selected && installed(b, selected) && start.y >= 530) place(selected, 'tray');
      cancel();
      return;
    }
    if (selected && id !== selected && installed(b, selected) && !installed(b, id)) {
      // Selecting a different tray part replaces the pending pick.
      selected = undefined;
    }
    canvas.setPointerCapture(e.pointerId);
    down = { id: e.pointerId, start, prop: id, dragging: false, was: selected };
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
      drag = { prop: down.prop, at };
      canvas.style.cursor = 'grabbing';
    }
  };
  canvas.onpointerup = e => {
    if (!down || e.pointerId !== down.id) return;
    const { start, prop, dragging, was } = down;
    const at = coord(e);
    down = drag = undefined;
    canvas.style.cursor = 'default';
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    const b = editable();
    if (!b) {
      cancel();
      return;
    }
    if (dragging || distance(at, start) > 7) {
      const site = seatAt(at, b, prop);
      const overTray = at.y >= 530 && at.y < 662 && at.x > 6 && at.x < 1018;
      if (site || (overTray && installed(b, prop))) place(prop, site ?? 'tray');
      else if (b.level === 7 && !overTray) place(prop);
      selected = undefined;
    } else if (was === prop) selected = undefined;
    wake();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = e => {
    if (down?.id === e.pointerId) cancel();
  };
  window.addEventListener('blur', cancel);
  window.addEventListener(
    'pointerdown',
    () => {
      keyboard = false;
    },
    { capture: true }
  );
  window.addEventListener('keydown', e => {
    if (
      e.target instanceof HTMLElement &&
      (e.target.closest('textarea,input,[contenteditable],#modal,.press-quiz') ||
        document.body.classList.contains('press-mode'))
    )
      return;
    if (e.isComposing || !e.code || e.code === 'Unidentified' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || down)
      return;
    if (
      e.target instanceof HTMLButtonElement &&
      (e.code === 'Space' || e.key === 'Enter') &&
      e.target.matches(':focus-visible')
    )
      return;
    keyboard = true;
    const b = editable();
    if (b?.level === 7 && ['ArrowRight', 'ArrowLeft', '0'].includes(e.key)) {
      e.preventDefault();
      cancel();
      wake();
      key(e.key === 'ArrowRight' ? 'next' : e.key === 'ArrowLeft' ? 'prev' : 'rest');
      return;
    }
    if (b && /^[1-9]$/.test(e.key)) {
      const n = Number(e.key) - 1;
      e.preventDefault();
      keyboard = true;
      wake();
      if (selected) {
        const available = seats(b, selected).map(s => s.site);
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
