/** Scene 11 · A daredevil, a pie and one travelling moustache. */
import './scene.css';
import { Album } from '../../kit/album';
import { audioBus } from '../../kit/audio';
import { opening } from '../../kit/cards';
import { $, chrome, playHud } from '../../kit/hud';
import { controls } from '../../kit/input';
import type { Point } from '../../kit/props/plugs';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import { Run, cursor } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { clamp, parts, type Part } from '../../sim/stunt';
import { wrapCard } from './cards';
import { demonstration, pressView } from './demonstration';
import { direct, finished, impact, insert, missAge, repair } from './direction';
import { connect, cut, reset, work } from './evidence';
import { booth, word } from './hud';
import { book, fresh, type Save } from './progress';
import { questions, rounds } from './questions';
import { cycle, final, id, limit, need, open as stripe, rehearsal, rolling, total, waves } from './rules';
import { buildSet, view } from './set';

const stage = new Stage($('stage'), view), run = new Run(waves, 1);
const prefs = settings(), audio = audioBus(), hud = playHud(waves, total, pause, begin);
let set: Awaited<ReturnType<typeof buildSet>>, ui: ReturnType<typeof booth>;
let s = fresh(0), time = 0, last = 0, testTime = 0;
let drag: Point | undefined, hold: Part | undefined, lock = 1, soundAt = 0, buffered = false;
const bank = questions();
let album: Album, press: ReturnType<typeof reporters> | undefined;
let show: ReturnType<typeof demonstration> | undefined, quiz: ReturnType<typeof interview> | undefined;
const moving = () => run.canMove && !s.result && !s.showing;
const done = () => finished(s, run.age);
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const keys: Part[] = ['air', 'food', 'pump', 'frame', 'reel'];
const noises = { food: 'stir', pump: 'hit', air: 'hiss', reel: 'grow', frame: 'clap' };

function checkpoint() { if (s.run) book.write(s); }
function latch() {
  if (!moving() || !rehearsal(s.done) || s.connected) return;
  connect(s);
  run.move();
  lock = 0;
  checkpoint();
}
function operate(part: Part) {
  if (!moving() || !rolling(s.done) || s.actions.length >= 2) return;
  work(s, part);
  run.move();
  if (s.result) run.phase = 'shot';
  run.age = 0;
  void audio.play(noises[part]);
  checkpoint();
}
function pick(selection: number | Part) {
  if (!moving() || s.done !== final) return;
  if (typeof selection === 'number') s.choice = selection;
  else s.suspect = selection;
  run.move();
  void audio.play('grip');
  checkpoint();
}
function slow() {
  if (!moving() || s.done !== final) return;
  s.slow = !s.slow;
  testTime = 0;
  checkpoint();
}
function launch() {
  if (!moving() || input.dragging) return;
  if (lock < 1) { buffered = true; return; }
  if (s.done === final) {
    if (!s.suspect || s.choice < 0 || !run.submit()) return;
    set.board.clap();
  }
  cut(s);
  if (!s.result) return;
  run.phase = 'shot';
  run.age = soundAt = 0;
  void audio.play(s.done === final ? 'clap' : 'hop');
  checkpoint();
}
function next() {
  if (!done() || run.paused) return;
  reset(s);
  enter();
}

function nearest(x: number, y: number) {
  const units = set.grips.units, running = rolling(s.done);
  let d = Infinity, chosen: Part | undefined;
  for (const part of parts) {
    const dx = Math.abs(x - units[part].x), dy = Math.abs(y - units[part].y);
    if (!running && dx > Math.max(25, innerHeight * (part === 'food' ? .033 : .057))) continue;
    if (!running && dy > Math.max(22, innerHeight * .039)) continue;
    const distance = Math.hypot(dx, dy);
    if (distance < d) { d = distance; chosen = part; }
  }
  // A swipe belongs to the closest mechanism on first contact, even in
  // the gaps. Keep a 44-point reach when it sits by the panel edge.
  return !running || d <= 44 || set.onPanel(x, y) ? chosen : undefined;
}
const input = controls(stage, run, [], {
  tap(x, y) {
    if (!moving()) return true;
    if (s.done !== final) return false;
    const photo = set.grips.prints.findIndex(p => Math.abs(p.x - x) < Math.max(22, innerHeight * .104) &&
      Math.abs(p.y - y) < Math.max(22, innerHeight * .09));
    const part = nearest(x, y);
    if (photo >= 0) pick(photo);
    else if (part) pick(part);
    return true;
  },
  stroke(x, y) {
    if (rolling(s.done)) {
      const part = nearest(x, y);
      if (!part || s.actions.length >= 2) return;
      hold = part;
      let length = 0;
      return {
        move(dx, dy) { length = Math.max(length, Math.hypot(dx, dy)); },
        release() {
          hold = undefined;
          if (length >= Math.min(12, .016 * innerHeight)) operate(part);
        },
        cancel() { hold = undefined; },
      };
    }
    if (s.connected || !rehearsal(s.done)) return;
    const { plug, hole } = set.grips;
    if (Math.abs(x - plug.x) > Math.max(36, innerHeight * .064) ||
        Math.abs(y - plug.y) > Math.max(38, innerHeight * .073)) return;
    drag = plug;
    void audio.play('grip');
    return {
      move(dx, dy) { drag = { x: plug.x + dx, y: plug.y + dy }; },
      release() {
        if (drag && drag.y < plug.y - (plug.y - hole.y) * .38 &&
          dist(drag, hole) < Math.max(42, innerHeight * .072)) latch();
        else { drag = undefined; void audio.play('miss'); }
      },
      cancel() { drag = undefined; },
    };
  },
  pause, checkpoint, action: launch,
});
window.addEventListener('keydown', e => {
  if (run.paused || !run.playing || e.repeat || input.dragging || e.defaultPrevented) return;
  if (e.target instanceof HTMLButtonElement && e.target.offsetWidth && (e.code === 'Space' || e.code === 'Enter')) return;
  if (e.code === 'ArrowUp') { e.preventDefault(); latch(); }
  const part = keys[Number(e.key) - 1], choice = ['KeyA', 'KeyB', 'KeyC'].indexOf(e.code);
  if (part) s.done === final ? pick(part) : operate(part);
  if (choice >= 0 && !e.metaKey && !e.ctrlKey) pick(choice);
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault();
    if (s.result) next();
    else launch();
  }
});
function pause(on: boolean) {
  run.paused = on;
  last = performance.now();
  audio.mute(on || !prefs.sound);
  input.clear();
  if (on) checkpoint();
  ui.hide();
  hud.paused(on);
}
function intro() { opening(id, book.checkpoint, book.checkpoint?.done ?? 0, total, begin); }
function begin(saved?: Save) {
  const record = book.checkpoint;
  const roll = record ? (record.roll + Number(record.done === final && !!record.result)) % cycle : 0;
  s = saved ?? fresh(Math.max(Date.now(), (record?.run ?? 0) + 1), roll);
  album = new Album(id, s.run);
  enter();
}
function pose() { return direct(s, run.age, s.done === final ? testTime : time, lock, drag, hold); }
function enter() {
  input.clear();
  ui.hide();
  drag = hold = undefined;
  lock = 1;
  buffered = false;
  soundAt = testTime = 0;
  checkpoint();
  const pos = cursor(waves, s.done);
  if (!pos) return finish();
  run.open(pos.wave, pos.target, !!s.result);
  if (s.suspect || s.choice >= 0 || s.actions.length) run.move();
  set.dress(pose(), time, 0);
  void audio.play('clap');
}

function step(dt: number) {
  if (!run.playing || run.paused) return;
  run.tick(dt);
  s.stats.time += dt;
  if (lock < 1) {
    lock = clamp(lock + dt / .32);
    if (lock === 1) {
      drag = undefined;
      void audio.play('clap', 1.63);
      if (buffered) launch();
    }
  }
  if (s.showing) {
    if (run.age >= insert) { s.showing = false; run.age = 0; checkpoint(); }
    return;
  }
  if (!s.result && rolling(s.done)) {
    const before = s.elapsed;
    s.elapsed = Math.min(limit, before + dt);
    if (Math.floor(before) !== Math.floor(s.elapsed)) checkpoint();
    if (before < stripe && s.elapsed >= stripe) void audio.play('wake');
    const cue = need(s.done)[s.actions.length];
    if (cue && Math.floor((run.age - dt + 1.54) / 2.12) !== Math.floor((run.age + 1.54) / 2.12)) {
      void audio.play(cue === 'food' ? 'shrink' : noises[cue], cue === 'food' ? .61 : .83);
    }
    if (s.elapsed >= limit) { input.clear(); launch(); }
  }
  if (!s.result && s.done === final) testTime += dt * (s.slow ? .4 : 1);
  if (!s.result) return;
  const hidden = s.done === final, right = s.result === 'right';
  const age = hidden || right ? run.age : missAge(s, run.age);
  const cues: [number, string][] = hidden ? [[3.23, 'grip'], [repair, 'clap'], [8.88, right ? 'wake' : 'miss']]
    : right ? [[impact, 'hit'], [impact + .18, 'quack'], [impact + .94, 'clap']]
    : [[.61, 'miss'], [1.71, 'quack']];
  if (cues[soundAt] && age >= cues[soundAt][0]) void audio.play(cues[soundAt++][1]);
}
function frame(now: number) {
  const dt = run.paused || document.hidden ? 0 : Math.max(0, Math.min(.1, (now - last) / 1000));
  last = now;
  time += dt;
  audio.mute(!prefs.sound || run.paused);
  step(dt);
  let caption = '';
  if (run.phase === 'quiz') {
    show!.update(dt, time);
    press!.update(time);
  } else {
    set.dress(pose(), time, dt);
    if (run.playing && !run.paused) caption = ui.render(s, run.age, !!drag, done());
  }
  hud.update(run.playing, run.paused, run.waveIx, s.done, caption);
  stage.render(dt);
  requestAnimationFrame(frame);
}
function finish() {
  if (run.phase === 'quiz') stage.reframe(view);
  run.phase = 'wrap';
  press?.hide();
  show?.hide();
  quiz = undefined;
  ui.hide();
  checkpoint();
  showWrap();
}
function showWrap(expanded = false) {
  wrapCard(s, album, bank, begin, () => ask(s.stats.asked), expanded);
}
function ask(n: number) {
  run.phase = 'quiz';
  stage.reframe(pressView);
  const demo = show ??= demonstration(stage, set, bank);
  const cast = press ??= reporters(stage, 13.4, 29.4);
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: mood => cast.pose(n, mood),
    begin: demo.begin, play: demo.play, observe: demo.observation, checkpoint,
    reveal: right => void audio.play(right ? 'clap' : 'miss'),
    photo: demo.photo,
    next: () => n + 1 < rounds.length ? ask(n + 1) : finish(),
    leave: finish,
  });
}
async function loadScene() {
  document.body.classList.add(id);
  set = await buildSet(stage, () => word('jump'), () => word('action'));
  ui = booth(set, { launch, next, slow });
  stage.art.ready = true;
  Object.assign(window, {
    __omt: {
      id, get ready() { return stage.art.ready; }, get art() { return stage.art; },
      get phase() { return run.phase; }, get paused() { return run.paused; }, get age() { return run.age; },
      get seconds() { return time; },
      get wave() { return run.waveIx; }, get elapsed() { return s.elapsed; },
      get cue() { return pose().cue ?? null; },
      get needs() { return rolling(s.done) ? [...need(s.done)] : []; },
      get stats() { return { ...s.stats, done: s.done }; }, get saved() { return book.checkpoint; },
      get log() { return book.forRun(s.run); }, get measures() { return set.measure(); },
      get grips() { return set.grips; }, get lock() { return lock; }, get finished() { return done(); },
      get audio() { return audio.active; }, get pixelRatio() { return stage.pixelRatio; },
      get interview() { return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length, ...show?.result }; },
      get quizAnswer() { return quiz?.answer ?? -1; },
    },
  });
  chrome(prefs, id + '.name', () => {
    hud.label();
    ui.label();
    if (run.phase === 'intro') intro();
    if (run.phase === 'wrap') showWrap(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
    if (run.phase === 'quiz') quiz?.redraw();
  });
  hud.label();
  ui.label();
  intro();
  last = performance.now();
  requestAnimationFrame(frame);
}
void loadScene();
