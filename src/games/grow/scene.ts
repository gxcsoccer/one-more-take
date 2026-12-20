import './style.css';
import { dt, sprout, step } from '../../sim/grow';
import { loadArt } from './art';
import { demo } from './demo';
import { display } from './display';
import { controls } from './input';
import { landscape, type View } from './land';
import { levels } from './levels';
import { paint } from './plant';

document.title = 'Grow';
document.body.className = 'grow';
const canvas = document.createElement('canvas');
document.body.replaceChildren(canvas);
const c = canvas.getContext('2d', { alpha: false })!;
const wanted = Number(new URLSearchParams(location.search).get('level'));

async function run() {
  const initial = levels.some((l) => l.id === wanted) ? wanted : 1;
  const art = await loadArt(initial);
  const ground = landscape(art);
  const hud = display(art, start);
  let p = sprout(levels[0]),
    v: View;
  let guide: ReturnType<typeof demo> | undefined;
  let last = 0,
    carry = 0,
    raf = 0;
  const cancel = controls(
    canvas,
    () => p,
    () => v,
    () => guide,
    () => {
      guide = undefined;
    }
  );
  function queue() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const unit = Math.min(w / 892, h / 720) / p.level.scale;
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3300000 / (w * h)));
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    v = { half: w / unit / 2, h: h / unit, unit, top: (-h * 2) / (3 * unit), pixel: unit * density };
    c.setTransform(v.pixel, 0, 0, v.pixel, canvas.width / 2, -v.top * v.pixel);
    // The atlas is already 2×. Extra filtering here resampled full-screen
    // landscapes every frame and dropped the tablet viewport below 30 fps.
    c.imageSmoothingQuality = 'low';
    last = 0;
    // Resizing clears the bitmap. Restore it before the next paint even
    // when the browser is suspending the animation clock.
    draw();
    queue();
  }
  let ticket = 0;
  const visited = new Set<number>();
  function start(id: number) {
    cancel();
    const token = ++ticket;
    canvas.inert = true;
    document.body.setAttribute('aria-busy', 'true');
    void art
      .select(id)
      .then((current) => {
        if (token === ticket && current) activate(id);
      })
      .catch(() => {
        if (token !== ticket) return;
        canvas.inert = false;
        document.body.removeAttribute('aria-busy');
        // Leave the previous scenery in place. The selector can retry.
      });
  }
  function activate(id: number, first = false) {
    cancel();
    canvas.inert = false;
    document.body.removeAttribute('aria-busy');
    p = sprout(levels[id - 1]);
    guide = first || !visited.has(id) ? demo(p.level) : undefined;
    visited.add(id);
    const url = new URL(location.href);
    url.searchParams.set('level', String(id));
    history.replaceState(null, '', url);
    hud.reset(id);
    carry = 0;
    resize();
  }
  function draw() {
    const shown = guide?.p ?? p;
    ground(c, p, v);
    if (guide) {
      c.save();
      c.globalAlpha = guide.alpha;
      paint(c, art, guide.p);
      c.restore();
      if (guide.alpha < 1) {
        c.save();
        c.globalAlpha = 1 - guide.alpha;
        paint(c, art, p);
        c.restore();
      }
    } else paint(c, art, p);
    if (guide?.hand.alpha) art.draw(c, 'hand', guide.hand.x, guide.hand.y, 1, 1, guide.hand.alpha);
    hud.draw(c, shown, v);
  }
  function tick(now: number) {
    raf = 0;
    if (document.hidden) return;
    carry += last ? Math.min(0.1, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    while (carry >= dt) {
      const won = p.won;
      if (!guide) step(p);
      carry -= dt;
      if (!won && p.won) hud.remember(p);
      if (guide) {
        guide.tick();
        if (guide.done) guide = undefined;
      }
    }
    draw();
    if (!p.won || p.age - p.won.age < 2.1) queue();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', resize);
  canvas.addEventListener('contextrestored', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancel();
      cancelAnimationFrame(raf);
      raf = 0;
    } else resize();
  });
  activate(initial, true);
}

// An interrupted download should leave an actionable retry, never a blank game.
void run().catch((error) => {
  console.error(error);
  const retry = document.createElement('button');
  retry.style.cssText = 'position:absolute;inset:0;margin:auto;width:80px;height:80px;font-size:52px';
  retry.textContent = '↻';
  retry.onclick = () => location.reload();
  document.body.append(retry);
});
