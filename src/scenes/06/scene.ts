import './scene.css';
import { t } from '../../i18n';
import { $, chrome, playHud } from '../../kit/hud';
import { Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { guidanceClock } from '../../kit/guidance';
import { Stage } from '../../kit/stage';
import { view } from './lighting';
import { build } from './set';
import { Trick } from './rules';
import { Hands } from './hands';
import { Show } from './show';
import { effects } from './hud';
import { soundtrack } from './sounds';

import { opening } from '../../kit/cards';
import { Album } from '../../kit/album';
import { pressRound } from '../../kit/quiz';
import { bank, rounds } from './questions';
import { frontPage } from './finale';
import { interviewSet } from './press';
import { planner } from './plan';
import { id, book, fresh, restore, save, done, type Save } from './progress';

const stage = new Stage($('stage'), view);
const production = await build(stage);
const waves = [{ targets: [{}] }, { targets: [{}] }, { targets: [{ blind: true }] }],
  run = new Run(waves, 0.1);
const prefs = settings();
const music = soundtrack(() => prefs.sound && !run.paused);
const hud = playHud(waves, 3, pause, start);
const fx = effects($('hud'), stage.renderer.domElement);
const canvas = stage.renderer.domElement;
const guidance = guidanceClock();

let game = new Trick(music.play, guidance);
let show = new Show();
let hands = new Hands(game, show, music);
let s = fresh(0);
let shown: Trick['mode'], leg: Trick['journey']['leg'];
let clock = 0;
let crossing: Record<string, number> = {},
  boiler: Record<string, number> = {};
let album: Album;
let insert: ReturnType<typeof interviewSet> | undefined;
let quiz: ReturnType<typeof pressRound> | undefined;
const plan = planner(music, checkpoint, () => {
  if (run.paused || game.mode !== 'plan' || !game.board.ready) return;
  hands.clear();
  game.record();
  run.move();
  run.submit();
  s.stats.shots++;
  evidence('plan', 'take', { marks: JSON.stringify(game.board.marks), attempt: game.takes });
  transition();
});
function checkpoint() {
  save(s, game);
}
function evidence(
  shot: 'cross' | 'return' | 'plan',
  kind: 'take' | 'got-shot',
  data: Record<string, number | string | boolean>
) {
  book.record({ run: s.run, shot, kind, objectives: shot === 'plan' ? ['I03', 'T05', 'T06'] : ['T05', 'T06'], data });
}
function pause(on: boolean) {
  if (!run.playing) return;
  hands.clear();
  run.paused = on;
  guidance.pause(on);
  hud.paused(on);
  music.mute();
  fx.clear();
  if (on && !game.toy) checkpoint();
  label();
}
function label() {
  hud.label();
  if (run.phase === 'intro') {
    const saved = book.checkpoint;
    hud.update(false, false, 0, 0, '');
    opening(id, saved, saved ? done(saved) : 0, waves.length, start);
    return;
  }
  const rolling =
    game.final &&
    (game.playing ||
      game.jumping ||
      game.mode === 'cross' ||
      game.celebrating ||
      game.running ||
      (game.mode === 'return' && game.wave === 3));
  document.body.classList.toggle('filming', rolling);
  const caption = game.toy
    ? 'hat.name'
    : game.mode === 'flop'
      ? 'hat.flop'
      : game.returning
        ? 'hat.return'
        : game.mode === 'plan'
          ? 'hat.plan'
          : rolling
            ? 'hat.take'
            : 'hat.trick';
  hud.update(run.playing, run.paused, run.waveIx, done(s), run.playing ? t(caption) : '');
  plan.show(game, run.paused);
  if (run.phase === 'wrap') paper();
  else if (run.phase === 'quiz') quiz?.redraw();
}
function paper() {
  frontPage(s, album, start, () => ask(s.stats.asked));
}
function finish() {
  quiz = undefined;
  insert?.hide();
  game.finish();
  production.company.visible = true;
  run.phase = 'wrap';
  s.reel = 'wrap';
  music.play('wrap');
  checkpoint();
  label();
}
function ask(n: number) {
  if (n >= rounds.length) {
    finish();
    return;
  }
  run.phase = 'quiz';
  s.reel = 'press';
  if (game.mode !== 'press') game.press();
  hands.clear();
  fx.clear();
  checkpoint();
  production.company.visible = false;
  const demo = (insert ??= interviewSet(stage, production.load, music));
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: (mood) => demo.reporter.pose(n, mood),
    begin: demo.begin,
    play: demo.play,
    observe: () => bank[n].nudge,
    checkpoint,
    reveal: (right) => music.play(right ? 'trill' : 'bump'),
    photo: demo.photo,
    next: () => ask(n + 1),
    leave: finish,
  });
  label();
}
function start(saved?: Save) {
  s = saved ?? fresh(Math.max(Date.now(), (book.checkpoint?.run ?? 0) + 1));
  album = new Album(id, s.run, 'hat.wait');
  quiz = undefined;
  insert?.hide();
  production.company.visible = true;
  guidance.pause(false);
  game = new Trick(music.play, guidance);
  show = new Show();
  hands = new Hands(game, show, music);
  if (saved) restore(s, game);
  shown = game.mode;
  leg = game.journey.leg;
  run.open(game.wave - 1, 0);
  if (!saved && book.checkpoint) checkpoint();
  if (game.mode === 'wrap') run.phase = 'wrap';
  if (game.mode === 'press') ask(s.stats.asked);
  else label();
}
// A pointer can change the reel before another paint. Commit at the input
// boundary too. Redrawing labels (pause, language, visibility) has no say
// in which transition is pending.
function transition() {
  if (!run.playing || (shown === game.mode && (!game.returning || leg === game.journey.leg))) return;
  const before = shown;
  const mode = game.mode;
  shown = mode;
  leg = game.journey.leg;
  if (mode === 'clear') s.reel = 'rehearsal';
  if (mode === 'ready') s.reel = game.wave === 2 ? 'homeTake' : 'take';
  if (game.running && before === 'ready') {
    show.roll();
    s.stats.shots++;
    const shot = game.wave === 2 ? 'return' : 'cross';
    const prior = book.forRun(s.run).filter((e) => e.shot === shot && e.kind === 'take').length;
    evidence(shot, 'take', { attempt: prior + 1 });
  }
  if (mode === 'cross' && game.final && game.wave === 1) {
    const { ring, ball, liquid, gas, ice } = game.s;
    crossing = { ring, ball, liquid, gas, ice };
  }
  if (mode === 'change' && game.wave === 2 && before === 'bow') {
    s.reel = 'return';
    run.open(1, 0);
    if (book.forRun(s.run).filter((e) => e.shot === 'cross' && e.kind === 'take').length === 1) s.stats.first++;
    evidence('cross', 'got-shot', { ...crossing, bulbs: game.score, seconds: game.remaining });
  }
  if (mode === 'change' && game.wave === 2 && game.final) s.reel = 'homeTake';
  if (mode === 'return' && game.wave === 2 && game.final) {
    if (game.journey.leg === 'sail') boiler = { steam: game.s.steam, water: game.s.water };
    if (game.journey.leg === 'home') boiler = { ...boiler, gas: game.s.gas, seconds: game.remaining };
  }
  if (mode === 'plan') {
    if (before === 'return') {
      s.reel = 'plan';
      evidence('return', 'got-shot', { ...boiler, bulbs: game.homeScore });
      if (book.forRun(s.run).filter((e) => e.shot === 'return' && e.kind === 'take').length === 1) s.stats.first++;
    }
    run.open(2, 0);
  }
  if (mode === 'press') {
    s.reel = 'press';
    if (game.takes === 1) s.stats.first++;
    evidence('plan', 'got-shot', { attempt: game.takes, marks: JSON.stringify(game.board.marks) });
    ask(0);
    return;
  }
  checkpoint();
  label();
}

document.body.classList.add('hat', 'tabletop');
chrome(prefs, 'hat.name', label);
label();
$('btn-sound').addEventListener('click', music.mute);
canvas.addEventListener('pointerdown', (e) => {
  if (run.paused || e.button !== 0 || !run.playing || (game.wave === 3 && !game.arrow)) return;
  canvas.setPointerCapture(e.pointerId);
  hands.down(e.pointerId, { x: e.clientX, y: e.clientY }, production.points());
  run.move();
  transition();
});
canvas.addEventListener('pointermove', (e) => {
  if (hands.active.has(e.pointerId)) hands.move(e.pointerId, { x: e.clientX, y: e.clientY }, production.points());
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
  canvas.addEventListener(event, (e) => {
    hands.up(e.pointerId, event !== 'pointerup');
    transition();
  });
// The clapper advances on pointerup. When the next sheet is already
// under that finger, a touch-generated click would stamp the drawing or
// answer a reporter. Only consume the tail of a touch begun on this canvas.
canvas.addEventListener(
  'touchend',
  (event) => {
    if ((game.mode === 'plan' || game.mode === 'press') && event.cancelable) event.preventDefault();
  },
  { passive: false }
);
window.addEventListener('blur', () => hands.clear());
window.addEventListener('keydown', (e) => {
  if (!e.repeat && e.code === 'Escape') pause(!run.paused);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(true);
});
let last = performance.now(),
  unveiled = false;
// Keep the stage simulation independent of how often WebGL paints.
function advance(dt: number) {
  clock += dt;
  if (run.playing) {
    s.stats.time += dt;
    hands.tick();
    game.step(dt, hands.held);
    transition();
    plan.step();
  }
  if (run.phase === 'quiz') {
    insert?.step(clock, dt);
  } else {
    const p = show.draw(game, dt, (dir) => hands.has(dir));
    production.draw(p, dt);
  }
}
function frame(now: number) {
  const dt = run.paused ? 0 : Math.min(0.075, Math.max(0, (now - last) / 1000));
  last = now;
  // A tab hidden during loading must reveal its pause menu on return.
  if (!run.paused || !unveiled) {
    advance(dt);
    stage.render(dt);
    if (run.playing && game.mode !== 'plan') fx.draw(game, hands, production.points());
    else fx.clear();
    if (!unveiled) {
      unveiled = true;
      stage.art.ready = true;
    }
  }
  requestAnimationFrame(frame);
}
Object.assign(window, {
  __omt: {
    id,
    ...(import.meta.env.DEV
      ? {
          stepFilm() {
            if (!run.paused && unveiled) advance(1 / 30);
          },
        }
      : {}),
    get seconds() {
      return clock;
    },
    get wave() {
      return game.wave - 1;
    },
    get saved() {
      return structuredClone(book.checkpoint);
    },
    get stats() {
      return { ...s.stats, done: done(s) };
    },
    get log() {
      return structuredClone(book.forRun(s.run));
    },
    get quizAnswer() {
      return quiz?.answer ?? -1;
    },
    get interview() {
      return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length, trial: insert?.sample };
    },
    get ready() {
      return stage.art.ready;
    },
    get grips() {
      return production.points();
    },
    get measure() {
      return { ...production.machine.measure(), foot: production.duck.lowestFoot() };
    },
    get pose() {
      return structuredClone(show.pose);
    },
    get stage() {
      return {
        mode: game.mode,
        plan: game.board.marks.map((m) => ({ ...m })),
        entry: game.playback?.index,
        failed: game.board.failed,
        takes: game.takes,
        wave: game.wave,
        leg: game.journey.leg,
        legAge: game.journey.age,
        score: game.score,
        homeScore: game.homeScore,
        arrow: game.arrow,
        jacket: game.journey.ice,
        cue: game.cue,
        time: game.time,
        age: game.age,
        final: game.final,
        running: game.running,
        remaining: game.remaining,
        explored: game.discoveries,
        landed: game.landed,
        ballDown: game.fall === 1,
        unlocked: game.unlocked !== undefined,
        rang: game.rang !== undefined,
        obstacle: game.obstacle,
        impact: game.impact,
        askAt: game.askAt,
        cueTime: game.now,
        idle: game.idle,
        demo: game.demo,
        again: game.lookAgain,
        stoppedAt: game.stoppedAt,
        lamps: game.lamps,
        misses: game.misses,
        held: hands.active.size,
        feedback: hands.feedback.map((f) => f.why),
      };
    },
    get phase() {
      return run.phase;
    },
    get paused() {
      return run.paused;
    },
    get art() {
      return { ready: stage.art.ready, loaded: [...stage.art.loaded] };
    },
    get pixelRatio() {
      return stage.pixelRatio;
    },
  },
});
requestAnimationFrame(frame);
