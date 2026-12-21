import './world.css';
import { worldInput, type WorldInput } from './world-input';
import type { Brush } from './sprites';

// Width, height and offsets are in bitmap pixels. Scale maps one world
// unit to pixels in the bitmap, unit to CSS pixels on the tablet.
export interface View {
  width: number;
  height: number;
  scale: number;
  unit: number;
  left: number;
  top: number;
  // Last usable row before the bottom inset, in bitmap pixels.
  playBottom: number;
}
interface Frame {
  width: number;
  height: number;
  // Reserve space at the canvas edges in CSS pixels before fitting.
  inset?: { top: number; bottom: number };
  // Grow anchors the seed at a fraction of the screen. Other worlds
  // centre a rectangle with its origin at the upper left.
  anchor?: { x: number; y: number };
}
type Size = Pick<HTMLCanvasElement, 'width' | 'height' | 'clientWidth' | 'clientHeight'>;

export function worldView(frame: Frame, { width, height, clientWidth: w, clientHeight: h }: Size): View {
  const edge = Math.min(h - 1, Math.max(0, frame.inset?.top ?? 0));
  const available = Math.max(1, h - edge - Math.max(0, frame.inset?.bottom ?? 0));
  const box = (available * height) / h;
  const scale = Math.min(width / frame.width, box / frame.height);
  const left = frame.anchor ? width * frame.anchor.x : (width - frame.width * scale) / 2;
  const top = (edge * height) / h + (frame.anchor ? box * frame.anchor.y : (box - frame.height * scale) / 2);
  const playBottom = (edge * height) / h + box;
  return { width, height, left, top, scale, unit: (scale * w) / width, playBottom };
}

interface World {
  select(id: number): Promise<boolean>;
  start(id: number, intro: boolean, fromTab: boolean): void;
  frame?(): Frame;
  input: WorldInput;
  step(): void;
  draw(c: Brush, v: View): void;
  settled(): boolean;
}
export type Choose = (id: number, fromTab?: boolean) => void;
export function worldScene(
  name: string,
  count: number,
  dt: number,
  open: (initial: number, choose: Choose) => Promise<World>
) {
  document.title = name[0].toUpperCase() + name.slice(1);
  document.body.className = 'world ' + name;
  const canvas = document.createElement('canvas');
  document.body.replaceChildren(canvas);
  const c = canvas.getContext('2d', { alpha: false })!;
  const wanted = Number(new URL(location.href).searchParams.get('level'));
  const first = Number.isInteger(wanted) && wanted >= 1 && wanted <= count ? wanted : 1;
  async function run() {
    const world = await open(first, choose);
    const visited = new Set<number>();
    let v: View | undefined;
    let last = 0,
      carry = 0,
      raf = 0,
      ticket = 0;
    const cancel = worldInput(canvas, () => v, world.input);
    function queue() {
      if (v && !raf && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      raf = 0;
      if (!v || document.hidden) return;
      if (last) carry += Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      while (carry >= dt) {
        world.step();
        carry -= dt;
      }
      world.draw(c, v);
      if (!world.settled()) queue();
    }
    function resize() {
      cancel();
      last = 0;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) {
        v = undefined;
        return;
      }
      const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3300000 / (w * h)));
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      v = worldView(world.frame?.() ?? { width: 1024, height: 768 }, canvas);
      c.setTransform(v.scale, 0, 0, v.scale, v.left, v.top);
      // A completed world has no animation frames left to repaint it.
      world.draw(c, v);
      queue();
    }
    function activate(n: number, fromTab: boolean) {
      world.start(n, !visited.has(n), fromTab);
      visited.add(n);
      const url = new URL(location.href);
      url.searchParams.set('level', String(n));
      history.replaceState(null, '', url);
      carry = 0;
      resize();
    }
    async function choose(id: number, fromTab = false) {
      if (!Number.isInteger(id) || id < 1 || id > count) return;
      const token = ++ticket;
      cancel();
      canvas.inert = true;
      document.body.setAttribute('aria-busy', 'true');
      // Only catch asset failures. A rendering error must still surface.
      const ready = await world.select(id).catch(() => false);
      if (token !== ticket) return;
      canvas.inert = false;
      document.body.removeAttribute('aria-busy');
      if (ready) activate(id, fromTab);
    }
    activate(first, false);
    // Also covers an initially hidden or zero-size canvas.
    new ResizeObserver(() => {
      if (!v || !canvas.clientWidth || !canvas.clientHeight) resize();
    }).observe(canvas);
    window.addEventListener('resize', resize);
    // A restored page still holds its original book and open card dialog.
    // Don't let it write a cleared record back after leaving the parent page.
    const prefix = 'omt.world.' + name + '.';
    function snapshot() {
      try {
        return Object.keys(localStorage)
          .filter((key) => key.startsWith(prefix))
          .sort()
          .map((key) => localStorage.getItem(key))
          .join('\n');
      } catch {
        return '';
      }
    }
    let before = '';
    window.addEventListener('pagehide', (e) => {
      if (e.persisted) before = snapshot();
    });
    window.addEventListener('pageshow', (e) => {
      if (e.persisted && before !== snapshot()) location.reload();
      else resize();
    });
    window.addEventListener('storage', (e) => {
      if (e.newValue === null && (!e.key || e.key.startsWith(prefix))) location.reload();
    });
    canvas.addEventListener('contextrestored', resize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancel();
        cancelAnimationFrame(raf);
        raf = 0;
      } else resize();
    });
  }
  void run().catch((error) => {
    console.error(error);
    const retry = document.createElement('button');
    retry.className = 'retry';
    retry.setAttribute('aria-label', 'Retry');
    retry.textContent = '↻';
    retry.onclick = () => location.reload();
    document.body.append(retry);
  });
}
