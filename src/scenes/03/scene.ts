/** Scene 03. One crescent, two costumes and a three-frame disguise. */
import './scene.css';
import { Album, photograph } from '../../kit/album';
import { audioBus } from '../../kit/audio';
import { opening } from '../../kit/cards';
import { $, chrome, playHud } from '../../kit/hud';
import { controls } from '../../kit/input';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import { cursor, Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { actorFrame, deadline } from './blocking';
import { wrapCard } from './cards';
import { demonstration, pressView } from './demonstration';
import { canClap, choose, expose, fitRecord, keep, retake, snap } from './evidence';
import { exposures } from './exposures';
import { grip } from './hands';
import { consoleOnSet, word } from './hud';
import { book, exact, fresh, guided, type Save } from './progress';
import { questions, rounds } from './questions';
import { clamps, fitting, fittings, hold, id, initial, slide, total, travel, waves, type Material } from './rules';
import { buildSet, view } from './set';

const stage = new Stage($('stage'), view);
const prefs = settings(), sound = audioBus(), shoot = new Run(waves, hold);
const hud = playHud(waves, total, pause, begin);
let set: Awaited<ReturnType<typeof buildSet>>, panel: ReturnType<typeof consoleOnSet>, film: ReturnType<typeof exposures>;
let s = fresh(0), album: Album, bank: ReturnType<typeof questions>;
let cast: ReturnType<typeof reporters> | undefined, quiz: ReturnType<typeof interview> | undefined;
let demo: ReturnType<typeof demonstration> | undefined;
let time = 0, last = 0, flip = 0, proceed = false, trial = false;
let before: HTMLCanvasElement | undefined, after: HTMLCanvasElement | undefined;
let frozen: ReturnType<typeof actorFrame> | undefined, print: ReturnType<typeof fitRecord> | undefined;
const pose = () => actorFrame(s.stats.done, s.clock, s.elapsed, s.rig);
const ready = () => shoot.phase === 'live' && shoot.canMove && !s.miss && (s.stats.done < 2 || !!before);
const choosing = () => shoot.phase === 'blind' && shoot.canMove && !(trial && guided(s));
const developed = () => film.photos.length === 3;

function checkpoint() { if (s.run) book.write(s); }
function moved() {
  shoot.move();
  s.moved = true;
}
function move(at: number) {
  if (!ready()) return;
  const fit = fittings[s.stats.done], start = s.rig[fit.move];
  slide(fit, s.rig, at);
  if (s.rig[fit.move] !== start) {
    s.direction ||= Math.sign(s.rig[fit.move] - start);
    moved();
  }
}
function turn() {
  if (!ready() || s.stats.done > 1 || flip) return;
  s.rig.turn = s.rig.turn === 0 ? Math.PI : 0;
  flip = .32;
  moved();
  void sound.play('grip', 1.16);
  checkpoint();
}
function select(i: number) {
  if (!choosing()) return;
  s.slot = i;
  checkpoint();
}
function pick(m: Material) {
  if (!choosing()) return;
  choose(s, m);
  moved();
  void sound.play('grip');
  checkpoint();
}
function clap() {
  if (ready() && !flip) {
    moved();
    take();
    return;
  }
  if (!canClap(s) || !shoot.submit()) return;
  input.clear();
  expose(s);
  set.board.clap();
  void sound.play('clap');
  checkpoint();
}
function next() {
  if (shoot.paused) return;
  if (s.miss) {
    retake(s);
    shoot.open(shoot.waveIx, shoot.targetIx);
  } else if (shoot.phase === 'cheer') { proceed = true; return; }
  else if (shoot.phase === 'shot' && developed()) {
    if (exact(s)) { proceed = true; return; }
    retake(s);
    shoot.open(2, 0);
  } else return;
  enter();
  checkpoint();
}

const input = controls(stage, shoot, [], {
  tap(x, y) {
    if (s.miss && after) {
      const p = set.grips.photo;
      if (Math.hypot(x - p.x, y - p.y) <= Math.max(33, innerHeight * .083)) next();
      return true;
    }
    return !ready();
  },
  stroke: (x, y) => grip(set, x, y, fittings[s.stats.done], s.rig, move, turn),
  action: clap, pause, checkpoint,
});
window.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || shoot.paused) return;
  if (e.code === 'KeyR') turn();
  if (e.target instanceof HTMLButtonElement || !(e.code === 'Space' || e.code === 'Enter')) return;
  if (s.miss || shoot.phase === 'cheer' || shoot.phase === 'shot') next();
  else if (ready()) clap();
});

function pause(paused: boolean) {
  shoot.paused = paused;
  sound.mute(!prefs.sound || paused);
  last = performance.now();
  if (paused) checkpoint();
  input.clear();
  panel.hide();
  hud.paused(paused);
}
function intro() {
  opening(id, book.checkpoint, book.checkpoint?.stats.done ?? 0, total, begin);
}
function begin(saved?: Save) {
  s = saved ?? fresh(Math.max(Date.now(), s.run + 1), book.checkpoint?.wanted);
  album = new Album(id, s.run);
  const mark = cursor(waves, s.stats.done);
  if (!mark) return finish();
  shoot.open(mark.wave, mark.target, s.exposed);
  if (s.moved) shoot.move();
  enter();
  checkpoint();
}
function enter() {
  input.clear();
  panel.hide();
  film.reset();
  flip = 0;
  proceed = trial = false;
  before = after = frozen = print = undefined;
  if (!s.stats.done || s.stats.done >= 4 || s.miss) set.duck.clear();
  if (s.miss) {
    frozen = pose();
    print = fitRecord(set.moon, s);
  }
  void sound.play('clap');
}

function take() {
  frozen = pose();
  if (shoot.phase === 'live' && fitting(set.moon, s.stats.done, s.rig, frozen.aligned).hit) {
    shoot.progress = 1;
    shoot.tick(0, true);
  }
  print = snap(set.moon, s);
  input.clear();
  set.board.clap();
  void sound.play('clap');
  void sound.play(print.hit ? 'hit' : 'miss');
  if (s.miss) void sound.play('quack', .79);
  checkpoint();
}
function live(dt: number) {
  const fit = fittings[s.stats.done], [lo, hi] = clamps[fit.move];
  if (input.x) move(s.rig[fit.move] + .52 * input.x * dt * (hi - lo));
  s.clock += dt;
  if (s.stats.done < 2 && s.moved) s.elapsed += dt;
  flip = Math.max(0, flip - dt);
  if (s.elapsed >= deadline && !flip) return take();
  const held = !input.dragging && !input.x && !flip;
  const clean = held && fitting(set.moon, s.stats.done, s.rig, pose().aligned).hit;
  if (shoot.tick(dt, clean) === 'hit') take();
}
function step(dt: number, elapsed: number) {
  if (!shoot.playing || shoot.paused || s.miss) return;
  if (shoot.phase === 'live' && !ready()) return;
  if (shoot.timing) s.stats.time += elapsed;
  if (shoot.phase === 'live') return live(dt);
  if (shoot.phase === 'cheer' && print && print.part !== 'trolley' && !proceed) return;
  switch (shoot.tick(dt, proceed || undefined)) {
    case 'hit':
      keep(s);
      panel.hide();
      void sound.play('quack', 1.17);
      checkpoint();
      break;
    case 'target': enter(); break;
    case 'wrap': finish(); void sound.play('wrap'); break;
  }
}

function fittingRoom(dt: number) {
  if (frozen && print) {
    const bad = !print.hit;
    const react = !after || bad || print.part !== 'trolley' ? 0 : Math.sin((shoot.cheer ?? 0) * Math.PI);
    set.update(dt, time, { ...frozen, react, ready: bad || print.part !== 'trolley' && !proceed });
    if (!after) void set.photo(true).then(pic => { after = pic; set.duck.print(pic, bad); });
    const forehead = frozen.actor === 'bear' && frozen.step === 1 && frozen.bend === 1 && !frozen.rig.turn;
    return shoot.paused ? '' : panel.print(print, forehead, before, after);
  }
  // On reload the saved pose may already be half way down the rail.
  // Expose the same starting figure before giving the grip back.
  if (s.stats.done >= 2 && !before) {
    set.update(dt, time, { ...pose(), rig: initial(s.stats.done) });
    void set.photo(true).then(pic => { before = pic; });
    return '';
  }
  const current = pose();
  if (flip) current.rig.turn += (current.rig.turn ? -1 : 1) * Math.PI * (.5 - .5 * Math.cos(Math.PI * flip / .32));
  set.update(dt, time, { ...current, ready: true });
  return shoot.paused ? '' : panel.live(s, current, !!flip, input.dragging);
}
function frame(now: number) {
  const elapsed = shoot.paused || document.hidden ? 0 : Math.max(0, now - last) / 1000;
  const dt = Math.min(.05, elapsed);
  last = now;
  time += dt;
  sound.mute(!prefs.sound || shoot.paused);
  step(dt, elapsed);
  const { phase, paused, playing, waveIx } = shoot;
  let caption = '';
  if (phase === 'quiz') {
    demo!.update(dt, time);
    cast!.update(time);
  } else if (phase === 'intro' || phase === 'wrap') {
    set.update(dt, time, actorFrame(0, 4, 0, { ...initial(0), trolley: fittings[0].goal }));
  } else if (s.stats.done >= 4 && !print) {
    const roll = film.show(s, time, phase === 'cheer' ? 4 : shoot.age, dt);
    trial = roll.trial;
    if (!paused) caption = panel.rack(s, trial, roll.index, roll.photos, roll.examples);
  } else caption = fittingRoom(dt);
  hud.update(playing, paused, waveIx, s.stats.done, caption);
  stage.render(dt);
  requestAnimationFrame(frame);
}

function finish() {
  if (shoot.phase === 'quiz') stage.reframe(view);
  cast?.hide();
  panel.hide();
  quiz = undefined;
  shoot.phase = 'wrap';
  checkpoint();
  showWrap();
}
function showWrap(expanded = false) {
  wrapCard(s, album, bank, begin, () => ask(s.stats.asked), expanded);
}
function ask(n: number) {
  shoot.phase = 'quiz';
  stage.reframe(pressView);
  const show = demo ??= demonstration(set, bank);
  const press = cast ??= reporters(stage, 13.4, 16);
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: mood => press.pose(n, mood),
    begin: (question, lastChoice) => show.begin(question, lastChoice),
    play: i => show.play(i),
    observe: show.observation,
    checkpoint,
    reveal: right => void sound.play(right ? 'clap' : 'miss'),
    photo: () => stage.nextFrame(canvas => {
      const p = set.measurements.head;
      return photograph(canvas, p.x / innerWidth, p.y / innerHeight, .31);
    }),
    next: () => n + 1 < rounds.length ? ask(n + 1) : finish(),
    leave: finish,
  });
}

async function open() {
  document.body.classList.add('wardrobe');
  set = await buildSet(stage, () => word('action'));
  bank = questions(set.moon);
  panel = consoleOnSet(stage, set, { clap, pick, select, next });
  film = exposures(set, () => void sound.play('grip'), () => void sound.play(exact(s) ? 'hit' : 'miss'));
  stage.art.ready = true;
  Object.assign(window, {
    __omt: {
      id, get phase() { return shoot.phase; }, get paused() { return shoot.paused; },
      get seconds() { return time; },
      get stats() { return s.stats; }, get wave() { return shoot.waveIx; },
      get saved() { return book.checkpoint; }, get progress() { return shoot.progress; },
      get rig() { return frozen?.rig ?? s.rig; }, get grips() { return set.grips; },
      get measurements() { return set.measurements; }, get trial() { return trial; },
      get pose() { return frozen ?? (s.stats.done < 4 ? pose() : null); },
      get measured() { return print ?? (s.stats.done < 4 ? fitRecord(set.moon, s) : null); },
      get goal() { return fittings[s.stats.done]; }, get clamps() { return clamps; },
      get travel() { return travel(innerWidth, innerHeight); }, get clock() { return s.clock; },
      get miss() { return s.miss; }, get readyForTake() { return ready() && !flip; },
      get wanted() { return s.wanted; }, get picks() { return s.picks; },
      get prints() { return film.photos.length; }, get examples() { return film.examples.length; },
      get log() { return book.forRun(s.run); },
      get ready() { return stage.art.ready; }, get art() { return stage.art; },
      get interview() { return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length }; },
      get quizAnswer() { return quiz?.answer ?? -1; },
      get pixelRatio() { return stage.pixelRatio; }, get audio() { return sound.active; },
    },
  });
  chrome(prefs, id + '.name', () => {
    hud.label();
    panel.label();
    if (shoot.phase === 'intro') intro();
    if (shoot.phase === 'wrap') showWrap(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
    if (shoot.phase === 'quiz') quiz?.redraw();
  });
  hud.label();
  panel.label();
  intro();
  last = performance.now();
  requestAnimationFrame(frame);
}
await open();
