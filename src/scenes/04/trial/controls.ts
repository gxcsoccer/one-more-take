import { onBoard, probeLength } from './frame';
import { type Board, type Item, type Move, type Point, type Prop } from './model';
import type { Drag, Drawn, Grip } from './set';

type Dest = Move;
type Holding = { prop: Prop; id: number; down: Point; offset: Point };
function within(g: Grip, p: Point) {
  if (g.prop === 'probe') return Math.abs(g.at.x - p.x) <= 44 && p.y >= g.top.y - 21 && p.y <= g.foot.y + 36;
  return Math.abs(g.at.x - p.x) <= g.w * .53 && p.y >= g.top.y - 44 && p.y <= g.foot.y + 49;
}
function closest(p: Point, grips: Grip[]) {
  return grips.filter(g => within(g, p)).sort((a, b) => {
    const d = (g: Grip) => Math.hypot(g.at.x - p.x, g.at.y - p.y);
    return d(a) - d(b);
  })[0];
}
// A direct drop inside the jug wins. In the gap between two jugs use the
// visible bulb first: a padded hit area under the top shelf must not steal it.
export function probeTarget(p: Point, vessels: Grip[], handle?: Point) {
  const body = closest(p, vessels.filter(g => p.y >= g.top.y - 21 && p.y <= g.foot.y + 5));
  if (body) return body.prop as Item;
  const tip = handle && closest({ x: handle.x, y: handle.y + probeLength }, vessels);
  return (tip ?? closest(p, vessels))?.prop as Item | undefined;
}
export function destination(prop: Prop, p: Point, frame: Drawn, at?: Point): Dest | undefined {
  if (prop === 'probe') {
    if (Math.abs(p.x - 81) < 65 && p.y > 265) return 'home';
    const vessels = frame.grips.filter(g => g.prop !== prop);
    return probeTarget(p, vessels, at);
  }
  // Only a finger that actually reaches a place can commit a move.
  // The overlap between adjacent drop areas goes to the closest centre.
  const near = frame.spots.filter(({ at }) =>
    Math.abs(at.x - p.x) <= 104 && p.y >= at.y - 142 && p.y <= at.y + 146
  ).sort((a, b) => Math.abs(a.at.x - p.x) - Math.abs(b.at.x - p.x))[0];
  const duet = frame.slots.length === 2;
  if (near && (prop === 'stone' || frame.spots.length === 5 || duet && p.y > 391)) return near.site;
  const target = frame.slots.filter(({ at }) =>
    Math.abs(at.x - p.x) <= (frame.slots.length === 1 ? 124 : 98)
    && p.y >= at.y - 129 && p.y <= at.y + 142
  ).sort((a, b) => Math.abs(a.at.x - p.x) - Math.abs(b.at.x - p.x))[0];
  if (target && prop !== 'stone') return target.site;
  const home = frame.homes[prop];
  if (home && Math.abs(home.x - p.x) < (prop === 'stone' ? 123 : 88) &&
    p.y > home.y - 185 && p.y < home.y + 59) return 'home';
  if (frame.spots.length) return;
  const other = closest(p, frame.grips.filter(g => g.prop !== 'probe' && g.prop !== prop));
  if (other) return other.prop as Item;
}

export function controls(
  canvas: HTMLElement, editing: () => Board | undefined, frame: () => Drawn,
  assign: (item: Prop, at: Dest) => void, event: (type: 'touch' | 'miss' | 'pick' | 'drop') => void,
  command: (action: 'clap' | 'pause' | 'back' | 'replay') => void,
) {
  canvas.tabIndex = -1;
  let held: Holding | undefined;
  let selected: Prop | undefined;
  let dragging: Drag | undefined;
  let hover: Dest | undefined;
  let keyboard = false;
  const xy = (e: PointerEvent) => onBoard(e.clientX, e.clientY);
  const cancel = () => {
    const id = held?.id;
    selected = held = dragging = hover = undefined;
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  };
  const grip = (p: Point) => {
    const list = frame().grips;
    const probe = list.find(g => g.prop === 'probe');
    if (probe && within(probe, p) && p.y <= probe.at.y + 68) return probe;
    return closest(p, list);
  };
  function drop(prop: Prop, dest: Dest) {
    cancel();
    assign(prop, dest);
    event('drop');
  }
  canvas.onpointerdown = e => {
    if (!editing() || held || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    keyboard = false;
    event('touch');
    const p = xy(e);
    const g = grip(p);
    if (selected) {
      const dest = destination(selected, p, frame());
      if (dest && (selected === 'probe' || !g || (dest !== 'home' && g.prop !== selected))) return drop(selected, dest);
    }
    cancel();
    if (!g) return;
    canvas.setPointerCapture(e.pointerId);
    held = { prop: g.prop, id: e.pointerId, down: p, offset: { x: g.at.x - p.x, y: g.at.y - p.y } };
    selected = g.prop;
    event('pick');
  };
  canvas.onpointermove = e => {
    const p = xy(e);
    if (!held) { canvas.style.cursor = editing() && grip(p) ? 'grab' : 'auto'; return; }
    if (held.id !== e.pointerId) return;
    if (!dragging && Math.hypot(p.x - held.down.x, p.y - held.down.y) < 7) return;
    e.preventDefault();
    const at = { x: p.x + held.offset.x, y: p.y + held.offset.y };
    dragging = { prop: held.prop, at };
    hover = destination(held.prop, p, frame(), at) ?? destination(held.prop, at, frame());
    canvas.style.cursor = 'grabbing';
  };
  canvas.onpointerup = e => {
    if (!held || held.id !== e.pointerId) return;
    const { prop, down, offset } = held, p = xy(e);
    held = undefined;
    canvas.style.cursor = 'auto';
    if (!dragging && Math.hypot(p.x - down.x, p.y - down.y) < 7) {
      if (prop === 'probe' && editing()?.probe) drop(prop, 'home');
      return;
    }
    const at = { x: p.x + offset.x, y: p.y + offset.y };
    const dest = destination(prop, p, frame(), at) ?? destination(prop, at, frame());
    if (dest) drop(prop, dest);
    else if (prop === 'probe' && editing()?.probe) drop(prop, 'home');
    else { cancel(); event('miss'); }
  };
  canvas.onlostpointercapture = canvas.onpointercancel = e => {
    if (held?.id === e.pointerId) { cancel(); event('touch'); }
  };
  function options() {
    if (!selected) return frame().grips.map(g => ({ key: g.prop, at: g.at }));
    const b = editing();
    if (!b) return [];
    const targets: { key: Dest; at: Point }[] = [];
    if (selected === 'probe') {
      for (const g of frame().grips) if (g.prop !== 'probe') targets.push({ key: g.prop, at: g.at });
      if (b.probe) targets.push({ key: 'home', at: { x: 81, y: 573 } });
      return targets;
    }
    if (b.level === 4 || b.level === 7 || selected === 'stone') {
      for (const g of frame().spots) targets.push({ key: g.site, at: g.at });
    }
    if (selected !== 'stone') {
      for (const g of frame().slots) targets.push({ key: g.site, at: g.at });
    }
    const home = frame().homes[selected];
    if (home && b.at[selected]) targets.push({ key: 'home', at: home });
    return targets;
  }
  window.addEventListener('keydown', e => {
    if (document.body.classList.contains('bath-finished')) return;
    if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || held) return;
    if (e.code === 'Escape') {
      if (selected) { cancel(); event('touch'); }
      else command('pause');
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
      e.preventDefault();
      command('clap');
      return;
    }
    if (e.code === 'KeyR') return command('replay');
    if (!editing()) return;
    if (e.code === 'Backspace') { e.preventDefault(); command('back'); return; }
    if (!/^Digit[1-9]$/.test(e.code)) return;
    // The last language or sound button can still own keyboard focus.
    // Once editing starts, Space must clap rather than toggle it again.
    canvas.focus({ preventScroll: true });
    keyboard = true;
    event('touch');
    const target = options()[Number(e.code.slice(-1)) - 1];
    if (!target) return;
    if (selected) drop(selected, target.key as Dest);
    else { selected = target.key as Prop; event('pick'); }
  });
  return {
    cancel, active: () => !!held, selected: () => selected, hover: () => hover,
    dragging: () => dragging, labels: () => keyboard && editing() ? options() : [],
  };
}
