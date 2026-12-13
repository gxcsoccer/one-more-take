import { atRest, choices, dist, ease, grip, mix, nearest, p, pick, type Board, type Point, type Site } from './model';
import type { Drag } from './joints';
import type { theatre } from './theatre';

type Grip = Drag & { id: number; from: Point; moved: boolean };

/** A drag previews a move, but only the release can change the toy. Tap
 * piece, tap socket and the keyboard go through that same operation. */
export function controls(set: ReturnType<typeof theatre>, active: () => Board | null,
  fit: (i: number, site: Site) => void, attention: (pulse: boolean) => void,
  labels: (keys: {key: string; at: Point}[]) => void, press: () => void) {
  const { canvas } = set;
  let touch: Grip | undefined;
  let selected = -1, keyboard = false;
  const local = (e: PointerEvent) => set.model(p(e.clientX, e.clientY));
  function cancel() {
    const id = touch?.id;
    touch = undefined;
    selected = -1;
    keyboard = false;
    canvas.style.cursor = 'default';
    if (id != null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    labels([]);
  }
  function free(b: Board, i: number) {
    return choices(b, b.parts[i]).filter(site => !b.parts.some(q => q.site === site));
  }
  function keys(b: Board) {
    const points = selected < 0 ? b.parts.filter(q => !q.fixed).map(q => grip(b, q)) :
      free(b, selected).map(link => atRest(b, link));
    labels(points.map((a, i) => ({ key: String(i + 1), at: set.screen(a) })));
  }

  canvas.onpointerdown = e => {
    const b = active();
    if (!b || touch || !e.isPrimary || e.button !== 0) return;
    keyboard = false;
    labels([]);
    attention(false);
    const at = local(e), size = set.hitSize();
    const i = pick(b, at, size);
    if (selected >= 0) {
      const slot = nearest(b, selected, at, size);
      if (slot && slot !== b.parts[selected].site && (i < 0 || i === selected ||
          dist(grip(b, b.parts[i]), at) > size)) {
        fit(selected, slot);
        selected = -1;
        return;
      }
    }
    if (i < 0) {
      attention(b.parts.some((q, j) => !q.fixed && !!nearest(b, j, at, size)));
      selected = -1;
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    touch = { index: i, id: e.pointerId, from: at, at: grip(b, b.parts[i]), moved: false, target: null };
  };
  function move(e: PointerEvent) {
    const pos = local(e), b = active();
    if (!touch || touch.id !== e.pointerId || !b) {
      if (e.pointerType === 'mouse')
        canvas.style.cursor = b && pick(b, pos, set.hitSize()) >= 0 ? 'grab' : 'default';
      return;
    }
    const origin = grip(b, b.parts[touch.index]);
    const dx = pos.x - touch.from.x, dy = pos.y - touch.from.y;
    const length = Math.hypot(dx, dy);
    if (length > 6) touch.moved = true;
    if (!touch.moved) return;
    selected = touch.index;
    touch.at = mix(p(origin.x + dx, origin.y + dy), pos, ease(length, 0, 47));
    touch.target = nearest(b, selected, pos, set.hitSize()) ?? nearest(b, selected, touch.at, set.hitSize());
    canvas.style.cursor = 'grabbing';
  }
  canvas.onpointermove = move;
  canvas.onpointerup = e => {
    if (touch?.id !== e.pointerId) return;
    move(e);
    const { moved, index, target } = touch;
    const next = selected === index ? -1 : index;
    cancel();
    if (!moved) selected = next;
    else if (target) fit(index, target);
    else attention(true);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = e => {
    if (touch?.id === e.pointerId) cancel();
  };
  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable]'))) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || touch) return;
    if (active() && (e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      press();
      return;
    }
    const b = active();
    if (!b) return;
    if (e.key === 'Escape') { cancel(); return; }
    if (!/^[1-9]$/.test(e.key)) return;
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    attention(false);
    const digit = Number(e.key) - 1;
    if (keyboard && selected >= 0) {
      const next = free(b, selected)[digit];
      if (next) { fit(selected, next); selected = -1; }
    } else {
      selected = b.parts.map((part, i) => part.fixed ? -1 : i).filter(i => i >= 0)[digit] ?? -1;
    }
    keyboard = true;
    keys(b);
  });
  window.addEventListener('blur', cancel);
  return {
    cancel, held: () => !!touch, selected: () => selected,
    dragged: () => touch?.moved ? touch : null,
  };
}
