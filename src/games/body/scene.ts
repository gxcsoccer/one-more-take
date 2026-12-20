import { worldScene, type View } from '../../kit/world-scene';
import { dt, type Organ } from '../../sim/body';
import { Mouth } from '../../sim/body/digest';
import { atlas, bodyArt, layer, type Brush } from './art';
import { Gullet } from '../../sim/body/gullet';
import { Intestine } from '../../sim/body/absorption';
import { intestine } from './absorption';
import { Stomach } from '../../sim/body/stomach';
import { chamber } from './stomach';
import { gullet } from './gullet';
import { levels } from './levels';
import { mouth } from './digest';
import { controls } from './display';
import { Demonstration, guidance } from './demonstrate';

worldScene('body', levels.length, dt, async (initial, choose) => {
  const art = await bodyArt(initial),
    field = atlas(art),
    hud = controls(art, choose),
    stomach = chamber(art),
    gut = intestine(art);
  function create(id: number): Organ {
    const l = levels[id - 1];
    switch (l.region) {
      case 'mouth':
        return new Mouth(l);
      case 'gullet':
        return new Gullet(l);
      case 'stomach':
        return new Stomach(l);
      case 'small':
      case 'large':
        return new Intestine(l, art.kit.paths);
    }
  }
  let game: Organ, guide: Demonstration | undefined, overlay: Brush | undefined;
  function draw(c: Brush, v: View, p: Organ) {
    field(c, v, p.level.region, p instanceof Gullet ? p.turn : 0);
    if (p instanceof Gullet) gullet(c, art, p);
    if (p instanceof Mouth) mouth(c, art, p);
    if (p instanceof Stomach) stomach(c, p);
    if (p instanceof Intestine) gut(c, p);
  }
  return {
    select: art.select,
    start(id, intro) {
      game = create(id);
      guide = intro ? new Demonstration(create(id)) : undefined;
      overlay = undefined;
      hud.reset(id);
    },
    frame: () => ({ width: 1024, height: 768, inset: hud.height() }),
    input: {
      pressed(held) {
        game.pressed = held;
      },
      down(p) {
        guide = undefined;
        overlay = undefined;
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
        if (guide.done) {
          guide = undefined;
          overlay = undefined;
        }
      } else {
        const won = game.won;
        game.step();
        if (!won && game.won) hud.remember(game);
      }
    },
    draw(c, v) {
      if (guide && guide.fade < 1) {
        draw(c, v, game);
        if (!overlay || overlay.canvas.width !== v.width || overlay.canvas.height !== v.height)
          overlay = layer(v.width, v.height);
        overlay.setTransform(c.getTransform());
        draw(overlay, v, guide.model);
        c.save();
        c.resetTransform();
        c.globalAlpha = guide.fade;
        c.drawImage(overlay.canvas, 0, 0);
        c.restore();
      } else draw(c, v, guide?.model ?? game);
      guidance(c, art, game, guide);
      hud.paint(c, game, v);
    },
    settled: () => !!game.won && game.age - game.won.at >= 2,
  };
});
