import './style.css';
import { dt } from '../../sim/elements';
import { Bridge } from '../../sim/elements/bridge';
import { Forge } from '../../sim/elements/forge';
import { Sources, Cups, Mixing } from '../../sim/elements/compare';
import { comparisons } from './compare';
import { Expand } from '../../sim/elements/expand';
import { expand } from './expand';
import { States } from '../../sim/elements/states';
import { changes } from './states';
import { forge } from './forge';
import { heat, matter, create } from './world';
import { coast } from './coast';
import { Solids } from '../../sim/elements/solids';
import { Pour } from '../../sim/elements/pour';
import { liquidBench, pourGlass } from './pour';
import { Delivery } from '../../sim/elements/sort';
import { sortBench } from './sort';
import { Balance } from '../../sim/elements/balance';
import { balance } from './balance';
import { Pressure } from '../../sim/elements/pressure';
import { pistons } from './pressure';
import { Air } from '../../sim/elements/air';
import { divingBell } from './air';
import { shapes } from './solids';
import { artFor } from './art';
import { bench, tutorial, type View } from './bench';
import { painting } from './paint';
import { instrument } from './instruments';
import { Demonstration } from './demonstrate';
import { input } from './input';
import { controls } from './display';

const world = new URLSearchParams(location.search).get('scene') === 'matter' ? 'matter' : 'heat';
const levels = world === 'heat' ? heat : matter;
document.title = world === 'heat' ? 'Heat' : 'Matter';
document.body.className = 'elements';
const canvas = document.createElement('canvas');
const c = canvas.getContext('2d', { alpha: false })!;
document.body.replaceChildren(canvas);

async function run() {
  const url = new URL(location.href);
  const requested = Number(url.searchParams.get('level'));
  const first = levels.find((l) => l.id === requested) ?? levels[0];
  const art = await artFor(world, first.id);
  let game = create(first, art.kit.assets),
    v: View,
    guide: Demonstration | undefined = new Demonstration(first, art.kit.assets);
  const cancel = input(
    canvas,
    () => game,
    () => v,
    () => {
      guide = undefined;
    }
  );
  const ground = world === 'heat' ? bench(art) : coast(art),
    objects = painting(art),
    tests = comparisons(art),
    phases = changes(art),
    glass = pourGlass(art),
    pours = liquidBench(art, glass),
    diving = divingBell(art, glass),
    sorting = sortBench(art, glass);
  let change = 0;
  const visited = new Set([first.id]);
  const hud = controls(art, world, levels.length, select);
  hud.select(first.id);
  function select(id: number) {
    const level = levels[id - 1];
    if (!level) return;
    cancel();
    const token = ++change;
    document.body.setAttribute('aria-busy', 'true');
    canvas.inert = true;
    void art
      .select(id)
      .then((active) => {
        if (!active || token !== change) return;
        guide = visited.has(id) ? undefined : new Demonstration(level, art.kit.assets);
        visited.add(id);
        game = create(level, art.kit.assets);
        url.searchParams.set('level', String(id));
        history.replaceState(null, '', url);
        hud.select(id);
        last = carry = 0;
        queue();
      })
      .catch(() => {
        if (token === change) game.hint = game.age + 0.58;
      })
      .finally(() => {
        if (token === change) {
          canvas.inert = false;
          document.body.removeAttribute('aria-busy');
        }
      });
  }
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
      if (guide) {
        guide.step();
        if (guide.done) guide = undefined;
      }
      carry -= dt;
      if (!before && game.won) hud.remember(game);
    }
    const visible = guide?.lab ?? game;
    ground(c, visible, v);
    if (visible instanceof Bridge) objects.bridge(c, visible);
    else if (visible instanceof Forge) {
      forge(c, art, visible);
      objects.frozen(c, visible);
    } else if (visible instanceof Sources) tests.sources(c, visible);
    else if (visible instanceof Cups) tests.cups(c, visible);
    else if (visible instanceof Mixing) tests.mixing(c, visible);
    else if (visible instanceof Expand) expand(c, art, visible, objects.beam);
    else if (visible instanceof States) phases(c, visible);
    else if (visible instanceof Solids) shapes(c, art, visible);
    else if (visible instanceof Pour) pours(c, visible);
    else if (visible instanceof Air) diving(c, visible);
    else if (visible instanceof Pressure) pistons(c, art, visible);
    else if (visible instanceof Balance) balance(c, art, visible);
    else if (visible instanceof Delivery) sorting(c, visible);
    if (visible.level.probe) instrument(c, art, visible);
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
