import './style.css';
import { dt } from '../../sim/elements';
import { Bridge } from '../../sim/elements/bridge';
import { artFor } from './art';
import { bench, instrument, tutorial, type View } from './bench';
import { painting } from './paint';
import { input } from './input';
import { controls } from './display';
import { first } from './levels/heat';

document.title = 'Heat';
document.body.className = 'elements';
const canvas = document.createElement('canvas');
const c = canvas.getContext('2d', { alpha: false })!;
document.body.replaceChildren(canvas);

async function run() {
  const art = await artFor('heat', first.id);
  let game = new Bridge(first),
    v: View,
    guide = true;
  const cancel = input(
    canvas,
    () => game,
    () => v,
    () => {
      guide = false;
    }
  );
  const ground = bench(art),
    objects = painting(art);
  const hud = controls(art, () => {
    cancel();
    game = new Bridge(first);
    guide = false;
    last = carry = 0;
    queue();
  });
  let last = 0,
    carry = 0,
    raf = 0;
  function queue() {
    if (!document.hidden && !raf) raf = requestAnimationFrame(tick);
  }
  function resize() {
    cancel();
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3300000 / (w * h)));
    const width = (canvas.width = Math.round(w * density)),
      height = (canvas.height = Math.round(h * density));
    const scale = Math.min(width / 1024, height / 768),
      left = (width - 1024 * scale) / 2,
      top = (height - 768 * scale) / 2;
    v = { width, height, scale, left, top };
    c.setTransform(scale, 0, 0, scale, left, top);
    last = 0;
    queue();
  }
  function tick(now: number) {
    raf = 0;
    if (document.hidden) return;
    carry += last ? Math.max(0, Math.min(0.1, (now - last) / 1000)) : 0;
    last = now;
    while (carry >= dt) {
      const before = game.won;
      game.step();
      carry -= dt;
      if (!before && game.won) hud.remember(game);
    }
    ground(c, game, v);
    objects(c, game);
    instrument(c, art, game);
    hud.draw(c, game, v);
    tutorial(c, art, game, guide);
    if (!game.settled) queue();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancel();
      cancelAnimationFrame(raf);
      raf = 0;
    } else resize();
  });
  canvas.addEventListener('contextrestored', resize);
  resize();
}
void run().catch((error) => {
  console.error(error);
  const retry = document.createElement('button');
  retry.id = 'again';
  retry.textContent = '↻';
  retry.onclick = () => location.reload();
  document.body.append(retry);
});
