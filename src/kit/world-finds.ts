import { arc, dot, type Brush } from './sprites';
import type { WorldInput } from './world-input';

type Point = { x: number; y: number };
type Draw = (c: Brush) => void;
export interface WorldFind {
  id: string | number;
  found: boolean;
  // Local origin at the centre. Keep the image inside a 30 × 30 square.
  drawIcon(c: Brush, filled: boolean): void;
  progress?: number;
  mark?: Point;
  // Draw in world space. For a snapshot built once per tap, return its
  // renderer from onPreview instead. Neither callback receives live input.
  ghost?: Draw;
  onPreview?(): Draw | void;
}

type Item = Point & { item: WorldFind; radius: number };
type Key = WorldFind['id'];
export function worldFinds() {
  let items: Item[] = [];
  let locked = false;
  let tap: { id: Key; inside: boolean } | undefined;
  let preview: { id: Key; draw?: Draw; left: number } | undefined;
  const found = new Set<Key>();
  let sparks: (Point & { time: number })[] = [];
  function reset() {
    locked = false;
    items = [];
    found.clear();
    sparks = [];
    tap = preview = undefined;
  }
  function hit(p: Point) {
    return items.find((i) => Math.abs(i.x - p.x) <= i.radius && Math.abs(i.y - p.y) <= i.radius)?.item;
  }
  function input(game: WorldInput): WorldInput {
    return {
      pressed: game.pressed,
      down(p, view) {
        const item = hit(p);
        preview = undefined;
        if (!item) return game.down(p, view);
        // A resting finger on a locked icon must not own the next guess.
        if (locked) return false;
        tap = { id: item.id, inside: true };
        return true;
      },
      move(p) {
        if (!tap) game.move(p);
        else if (hit(p)?.id !== tap.id) tap.inside = false;
      },
      up(cancel) {
        if (!tap) return game.up(cancel);
        const id = tap.id;
        const item = items.find((i) => i.item.id === id)?.item;
        const start = !cancel && tap.inside;
        tap = undefined;
        if (item && start) preview = { id: item.id, draw: item.onPreview?.() ?? item.ghost, left: 2 };
      },
    };
  }
  // Call before the world's step. Even a long press on a find must not
  // advance the live experiment (or turn the preview into a solution).
  function step(dt: number) {
    sparks = sparks.filter((s) => (s.time += dt) < 0.6);
    if (!preview) return !!tap && !locked;
    preview.left -= dt;
    if (preview.left < 1e-8) preview = undefined;
    return true;
  }
  function update(
    list: readonly WorldFind[],
    ended: boolean,
    x: number,
    y: number,
    pitch: number,
    unavailable = false
  ) {
    locked = unavailable && !ended;
    if (locked) {
      preview = undefined;
      if (tap) tap.inside = false;
    }
    items = ended ? [] : list.map((f, i) => ({ item: f, x: x + i * pitch, y, radius: pitch / 2 }));
    if (preview && !items.some((i) => i.item.id === preview!.id)) preview = undefined;
    for (const f of list) {
      if (!f.found || found.has(f.id)) continue;
      found.add(f.id);
      if (f.mark) sparks.push({ ...f.mark, time: 0 });
    }
  }
  function effects(c: Brush) {
    if (preview?.draw) {
      c.save();
      preview.draw(c);
      c.restore();
    }
    for (const s of sparks) {
      const k = s.time / 0.6;
      c.save();
      c.translate(s.x, s.y);
      c.globalAlpha *= 1 - k * k;
      arc(c, 0, 0, 11 + 34 * k, '#fff1a5', 3 * (1 - k));
      for (let i = 0; i < 8; ++i) {
        c.rotate(Math.PI / 4);
        dot(c, i % 2 ? '#fffad2' : '#a2ffe4', 0, 22 + 38 * k, 4 * (1 - k));
      }
      c.restore();
    }
  }
  function draw(
    c: Brush,
    list: readonly WorldFind[],
    x: number,
    y: number,
    pitch: number,
    mode: 'strip' | 'result' = 'strip'
  ) {
    list.forEach((f, i) => {
      const earned = found.has(f.id);
      const active = preview?.id === f.id || (tap?.inside && tap.id === f.id);
      c.save();
      if (locked) c.globalAlpha *= 0.4;
      c.translate(x + pitch * i, y);
      if (mode === 'strip') {
        dot(c, earned ? '#206d68' : '#152f42', 0, 0, 19);
        arc(c, 0, 0, 19, active ? '#fff19b' : earned ? '#a2ffe4' : '#a1c4cd', active ? 3 : 1.5);
        if (!earned && f.progress) arc(c, 0, 0, 19, '#ffdf74', 3, Math.min(1, f.progress));
      }
      c.save();
      f.drawIcon(c, earned);
      c.restore();
      if (earned) {
        dot(c, '#a2ffe4', 13, 13, 7);
        c.beginPath();
        c.moveTo(10, 13);
        c.lineTo(12, 15);
        c.lineTo(16, 11);
        c.lineWidth = 2;
        c.strokeStyle = '#0e3c41';
        c.stroke();
      }
      c.restore();
    });
  }
  return { reset, input, step, update, effects, draw };
}
