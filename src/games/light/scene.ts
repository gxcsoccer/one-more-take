import { audioBus } from '../../kit/audio';
import { settings } from '../../kit/save';
import { worldBook } from '../../kit/world';
import { worldScene } from '../../kit/world-scene';
import { worldHud } from '../../kit/world-hud';
import { worldArt } from '../../kit/sprites';
import './style.css';
import { icon, predictions } from './badges';
import { finds } from './finds';
import { guessAt, experiment } from './prediction';
import { shake } from './feedback';
import { dt, Trial, type Outcome } from '../../sim/light/trial';
import { levels as shadowLevels } from './levels';
import { sightLevels } from './sight-levels';
import { Sight } from '../../sim/light/sight';
import { SightControl } from './seeing';
import { challenge } from '../../kit/challenge';
import { questions } from './challenge';
import { room } from './art';
import { Control } from './control';
import { projector } from './projector';

const levels = [...shadowLevels, ...sightLevels];
const roomHeight = 844,
  version = 2;

function readResult(value: unknown): Outcome | null {
  const data = value as Outcome;
  return Array.isArray(data?.stars) &&
    data.stars.length === 3 &&
    data.stars.every((v) => typeof v === 'boolean') &&
    Number.isInteger(data.predictions) &&
    Number.isInteger(data.observations)
    ? data
    : null;
}
await worldScene('light', levels.length, dt, async (initial, choose) => {
  const art = await worldArt('light', initial);
  const backdrop = room(art);
  const book = worldBook('light', levels.length, readResult, undefined, version);
  const bus = audioBus();
  bus.mute(!settings().sound);
  const cue = (name: string, rate = 1) => void bus.play(name, rate);
  const hud = worldHud(art, {
    count: levels.length,
    choose,
    best: (n) => book.get(n)?.best ?? 0,
    challenge: challenge(
      'light',
      questions,
      () => undefined,
      () => choose(1),
      version
    ),
  });
  const sideTabs = matchMedia('(min-width: 520px) and (max-height: 379px) and (min-aspect-ratio: 8/5)');
  let control: Control | SightControl;
  let pressed = false,
    pulse = -100,
    guess = -1,
    wonAt = 0;
  return {
    select: art.select,
    frame() {
      const inset = hud.height();
      // Short landscape phones can put the tabs in the left gutter.
      if (sideTabs.matches) inset.bottom = 0;
      return { width: 1024, height: roomHeight, inset };
    },
    start(id) {
      const level = levels[id - 1];
      control = 'sight' in level ? new SightControl(new Sight(level), cue) : new Control(new Trial(level), cue);
      pulse = -100;
      pressed = false;
      guess = -1;
      hud.reset(id);
    },
    input: hud.input({
      pressed(held) {
        pressed = held;
      },
      down(q, v) {
        const p = control.game;
        if (p.locked) return false;
        control.touch();
        if (p.asking) {
          guess = guessAt(p, q);
          if (guess < 0) {
            pulse = p.age;
            cue('grip', 0.86);
          }
          return guess >= 0;
        }
        if (control instanceof Control) control.game.unit = v.unit;
        return control.down(q);
      },
      move(q) {
        if (control.game.asking) {
          if (guessAt(control.game, q) !== guess) guess = -1;
        } else control.move(q);
      },
      up(cancel) {
        if (guess >= 0 && !cancel) {
          control.game.predict(guess);
          cue('grip', 1.12);
        } else control.up(!cancel);
        guess = -1;
      },
    }),
    step() {
      if (hud.step(dt)) return;
      const p = control.game;
      const { held, result } = p;
      if (!result) control.tick();
      if (control instanceof Control && p.next > 0 && p.next <= dt + 1e-8 && !pressed) {
        const a = control.game;
        control.prior = a.stage.second || a.material ? [control.handle(0), control.handle(1)] : [control.handle(0)];
      }
      p.tick(pressed);
      if (p.foundAt.includes(p.age)) cue('wake', 1.62);
      if (result) return;
      if (!held && p.held) cue('wake', 1.32);
      if (p.held >= 1 && held < 1) cue('hop', 1.25);
      if (p.result) {
        wonAt = p.age;
        book.save(p.level.id, p.result.stars.filter(Boolean).length, p.result);
        hud.refresh();
        cue('wrap');
      }
    },
    draw(c, v) {
      const p = control.game;
      const w = control.warning;
      backdrop(c, v, w && w.point.x < 300 && w.point.y < 405 ? shake(w, p.age) : 0);
      if (control instanceof Control) projector(c, art, control.game, control);
      control.draw(c, art);
      if (p.setup) {
        c.fillStyle = 'rgba(4,16,34,' + (0.16 + 0.23 * Math.sin(p.phase * Math.PI)) + ')';
        c.fillRect(-3000, -3000, 7000, 7000);
      }
      experiment(c, p, guess, p.age - pulse);
      hud.draw(c, v, {
        icon: (ctx, i) => icon(ctx, p, i),
        finds: finds(p, art),
        result: p.result && {
          margin: {
            drawItem: (ctx) => predictions(ctx, p),
            value: p.predictions,
            target: p.needed,
            max: p.level.stages.length,
          },
          stars: p.result.stars,
          time: p.age - wonAt,
          shortfall: () => '0 / 1',
        },
      });
    },
    settled: () => !!control.game.result && control.game.age - wonAt >= 2.1,
  };
});
