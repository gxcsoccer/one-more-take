import { discoveries } from './finds';
import { matterPreview, type MatterAction } from './matter-preview';
import type { WorldFind } from '../../kit/world-finds';
import type { View } from '../../kit/world-scene';
import type { Brush } from './art';
import { worldScene } from '../../kit/world-scene';
import { smooth, type Lab } from '../../sim/elements/lab';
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
import { bench, tutorial } from './bench';
import { painting } from './paint';
import { instrument } from './instruments';
import { Demonstration } from './demonstrate';
import { controls } from './display';
import './challenge.css';
import './style.css';

const world = new URLSearchParams(location.search).get('scene') === 'matter' ? 'matter' : 'heat';
const levels = world === 'heat' ? heat : matter;

worldScene(world, levels.length, dt, async (initial, choose) => {
  const art = await artFor(world, initial);
  let game: Lab;
  let guide: Demonstration | undefined;
  const hud = controls(art, world, levels.length, choose);
  const ground = world === 'heat' ? bench(art) : coast(art),
    objects = painting(art),
    tests = comparisons(art),
    phases = changes(art),
    glass = pourGlass(art),
    pours = liquidBench(art, glass),
    diving = divingBell(art, glass),
    sorting = sortBench(art, glass);
  let finds: WorldFind[] = [];
  let ghost: Demonstration | undefined;
  let previewAge = 0;
  const attempts = new Map<number, Set<number>>();
  const finish = document.createElement('button');
  finish.id = 'finish-experiment';
  finish.type = 'button';
  finish.setAttribute('aria-label', 'Finish experiment');
  finish.className = 'action';
  finish.hidden = true;
  finish.innerHTML =
    '<svg viewBox="0 0 52 52" fill="none" aria-hidden="true"><circle cx="26" cy="27" r="22" fill="#0b3a36"/><circle cx="26" cy="25" r="21" fill="#127958" stroke="#e8ffc0" stroke-width="2.5"/><path d="M15 25l8 8 15-16" stroke="#fffed9" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  finish.onclick = () => game.finish();
  document.body.append(finish);
  let pourIntro = -1;
  let view: View;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function fitResult(p: Lab) {
    return (
      p instanceof Delivery ||
      p instanceof Pressure ||
      p instanceof Balance ||
      p instanceof Sources ||
      p instanceof Cups ||
      p instanceof Mixing ||
      p instanceof Expand ||
      p instanceof States
    );
  }
  function paint(c: Brush, v: View, visible: Lab) {
    ground(c, visible, v);
    // Leave the whole apparatus beside the result, including the
    // right end of the belt, the second piston and the last weight.
    if (visible.won && fitResult(visible)) {
      const k = Math.min(1.1 / v.unit, v.width / v.scale / 276, v.playBottom / v.scale / 264);
      const left = -v.left / v.scale + 12 / v.unit;
      const right = (v.width - v.left) / v.scale - 270 * k;
      const fit = Math.min(1, (right - left) / 1060);
      const t = reduced.matches ? 1 : smooth((visible.age - visible.won.at - 0.11) / 0.51);
      const scale = 1 + (fit - 1) * t;
      c.translate(t * Math.min(0, right - fit * 1060), (1 - scale) * 384);
      c.scale(scale, scale);
    }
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
    if (visible instanceof Cups) instrument(c, art, visible);
  }
  function preview(i: number, action?: MatterAction) {
    previewAge = 0;
    if (action) return (c: Brush) => matterPreview(c, art, action, previewAge / 2);
    const demo = new Demonstration(levels[game.level.id - 1], art.kit.assets, i);
    ghost = demo;
    return (c: Brush) => {
      paint(c, view, demo.lab);
      c.fillStyle = '#0d304b35';
      c.fillRect(-view.left / view.scale, -view.top / view.scale, view.width / view.scale, view.height / view.scale);
      tutorial(c, art, demo.lab, demo);
    };
  }
  return {
    select: art.select,
    frame: () => ({ width: 1024, height: 768, inset: hud.height() }),
    start(id, intro) {
      const level = levels[id - 1];
      finish.hidden = true;
      // Keep the comparisons across resets of an unfinished experiment,
      // without restoring the apparatus, a prediction or the result.
      if (game && world === 'heat' && !(game instanceof Cups)) {
        if (game.won) attempts.delete(game.level.id);
        else attempts.set(game.level.id, game.observedSites);
      }
      game = create(level, art.kit.assets);
      attempts.get(id)?.forEach((n) => game.observedSites.add(n));
      pourIntro = intro && game instanceof Pour && !game.relay ? 0 : -1;
      guide =
        intro && pourIntro < 0 && level.kind !== 'states' ? new Demonstration(level, art.kit.assets) : undefined;
      ghost = undefined;
      finds = discoveries(art, game, preview);
      hud.reset(id);
    },
    input: hud.input({
      pressed(held) {
        if (held) {
          guide = undefined;
          ghost = undefined;
          pourIntro = -1;
        }
        game.pressed = held;
      },
      down(p) {
        return game.down(p);
      },
      move(p) {
        game.move(p);
      },
      up(cancel) {
        game.up(cancel);
      },
    }),
    step() {
      if (hud.step(dt)) {
        finish.hidden = true;
        previewAge += dt;
        ghost?.step();
        return;
      }
      ghost = undefined;
      if (pourIntro >= 0) {
        pourIntro += dt;
        if (pourIntro >= 2.8) pourIntro = -1;
        return;
      }
      if (guide) {
        guide.step();
        if (guide.done) guide = undefined;
        return;
      }
      const before = game.won;
      game.step();
      finish.hidden = !game.canFinish;
      if (!before && game.won) hud.remember(game);
    },
    draw(c, v) {
      view = v;
      c.save();
      if (game.won && v.unit < 0.74 && v.left > 0 && !fitResult(game)) {
        const space = Math.max(0, v.left / v.scale - 12 / v.unit);
        const progress = reduced.matches ? 1 : smooth((game.age - game.won.at - 0.11) / 0.51);
        c.translate(-Math.min(space, 143 / v.unit) * progress, 0);
      }
      paint(c, v, guide?.lab ?? game);
      if (pourIntro >= 0) matterPreview(c, art, 'tip-back', pourIntro / 2.8);
      else tutorial(c, art, game, guide);
      c.restore();
      hud.draw(c, game, v, finds);
    },
    settled: () => game.settled,
  };
});
