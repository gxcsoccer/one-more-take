import './style.css';
import { worldScene, type View } from '../../kit/world-scene';
import { dt, sprout, step, type Plant } from '../../sim/grow';
import { loadArt } from './art';
import { demo } from './demo';
import { display } from './display';
import { controls } from './input';
import { landscape } from './land';
import { levels } from './levels';
import { paint } from './plant';

await worldScene('grow', levels.length, dt, async (initial, choose) => {
  const art = await loadArt(initial);
  const ground = landscape(art);
  const hud = display(art, choose);
  let p: Plant;
  let guide: ReturnType<typeof demo> | undefined;
  let fade: CanvasRenderingContext2D | undefined;
  function render(ctx: CanvasRenderingContext2D, shown: Plant, v: View) {
    ground(ctx, p, v);
    paint(ctx, art, shown);
    if (guide?.hand.alpha) art.draw(ctx, 'hand', guide.hand.x, guide.hand.y, 1, 1, guide.hand.alpha);
    hud.draw(ctx, shown, v);
  }
  return {
    select: art.select,
    start(id, intro, fromTab) {
      p = sprout(levels[id - 1]);
      guide = intro ? demo(p.level) : undefined;
      fade = undefined;
      hud.reset(p, fromTab);
    },
    frame() {
      const inset = hud.height();
      // Retain the full-height painting with side-by-side controls.
      // On short screens the tabs sit below the roots instead.
      return {
        width: 892 * p.level.scale,
        height: 720 * p.level.scale,
        anchor: { x: 0.5, y: 2 / 3 },
        inset: inset.bottom || document.body.clientHeight < 530 ? inset : undefined,
      };
    },
    input: hud.input(
      controls(
        () => p,
        () => guide,
        () => {
          guide = undefined;
        }
      )
    ),
    step() {
      if (hud.paused(dt)) return;
      if (guide) {
        guide.tick();
        if (guide.done) guide = undefined;
      } else {
        const won = p.won;
        step(p);
        if (!won && p.won) hud.remember(p);
      }
    },
    draw(c, v) {
      if (!guide || guide.alpha >= 1) {
        fade = undefined;
        render(c, guide?.p ?? p, v);
        return;
      }
      const { canvas } = c;
      // Dissolve whole frames, including the seed count, droplets and HUD.
      // Applying alpha to each overlapping part separately leaves a hard jump.
      if (!fade || fade.canvas.width !== canvas.width || fade.canvas.height !== canvas.height) {
        fade = document.createElement('canvas').getContext('2d', { alpha: false })!;
        fade.canvas.width = canvas.width;
        fade.canvas.height = canvas.height;
        fade.setTransform(c.getTransform());
      }
      render(c, p, v);
      render(fade, guide.p, v);
      c.save();
      c.resetTransform();
      c.globalAlpha = guide.alpha;
      c.drawImage(fade.canvas, 0, 0);
      c.restore();
    },
    settled: () => !!p.won && p.age - p.won.age >= 2.1,
  };
});
