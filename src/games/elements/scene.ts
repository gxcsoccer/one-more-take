import { worldScene } from '../../kit/world-scene';
import type { Lab } from '../../sim/elements/lab';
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
  return {
    select: art.select,
    frame: () => ({ width: 1024, height: 768, inset: hud.height() }),
    start(id, intro) {
      const level = levels[id - 1];
      game = create(level, art.kit.assets);
      guide = intro && level.kind !== 'states' ? new Demonstration(level, art.kit.assets) : undefined;
      hud.reset(id);
    },
    input: {
      pressed(held) {
        if (held) guide = undefined;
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
    },
    step() {
      if (guide) {
        guide.step();
        if (guide.done) guide = undefined;
        return;
      }
      const before = game.won;
      game.step();
      if (!before && game.won) hud.remember(game);
    },
    draw(c, v) {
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
    },
    settled: () => game.settled,
  };
});
