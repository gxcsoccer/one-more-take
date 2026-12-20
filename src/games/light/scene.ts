import { audioBus } from '../../kit/audio';
import { settings } from '../../kit/save';
import { worldBook } from '../../kit/world';
import { worldScene } from '../../kit/world-scene';
import { worldHud } from '../../kit/world-hud';
import { worldArt } from '../../kit/sprites';
import './style.css';
import { icon, shortfall, detail } from './badges';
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
const roomHeight = 844;

function readResult(value: unknown): Outcome | null {
  const data = value as Outcome;
  return Array.isArray(data?.stars) &&
    data.stars.length === 3 &&
    data.stars.every((v) => typeof v === 'boolean') &&
    Number.isFinite(data.seconds) &&
    Number.isInteger(data.predictions) &&
    Number.isInteger(data.observations) &&
    Number.isInteger(data.moves)
    ? data
    : null;
}
worldScene('light', levels.length, dt, async (initial, choose) => {
  const art = await worldArt('light', initial);
  const backdrop = room(art);
  const book = worldBook('light', levels.length, readResult);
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
      () => choose(1)
    ),
  });
  let control: Control | SightControl;
  let pressed = false,
    guess = -1,
    wonAt = 0;
  return {
    select: art.select,
    frame: () => ({ width: 1024, height: roomHeight, inset: hud.height() }),
    start(id, intro) {
      const level = levels[id - 1];
      control =
        'sight' in level ? new SightControl(new Sight(level), cue, intro) : new Control(new Trial(level), cue, intro);
      pressed = false;
      guess = -1;
      hud.reset(id);
    },
    input: {
      pressed(held) {
        pressed = held;
      },
      down(q) {
        const p = control.game;
        if (p.result || p.next) return false;
        control.touch();
        guess = guessAt(p, q);
        return guess >= 0 || control.down(q);
      },
      move(q) {
        if (guess >= 0) {
          if (guessAt(control.game, q) !== guess) guess = -1;
          return;
        }
        control.move(q);
      },
      up(cancel) {
        if (guess >= 0 && !cancel) {
          const p = control.game;
          p.predict(guess);
          cue(p.guesses[p.index] ? 'wake' : 'miss', 1.12);
        }
        guess = -1;
        control.up(!cancel);
      },
    },
    step() {
      const p = control.game;
      const { held, result } = p;
      if (!result) control.tick();
      p.tick(pressed);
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
      experiment(c, p, guess);
      hud.draw(c, v, {
        icon: (ctx, i) => icon(ctx, p, i),
        result: p.result && {
          // Keep the result in the space below the scene on tall phones.
          y: 650 + Math.max(0, (v.playBottom - v.top) / v.scale - roomHeight),
          detail: (ctx) => detail(ctx, p),
          stars: p.result.stars,
          time: p.age - wonAt,
          shortfall: (i) => shortfall(p, i),
        },
      });
    },
    settled: () => !!control.game.result && control.game.age - wonAt >= 2.1,
  };
});
