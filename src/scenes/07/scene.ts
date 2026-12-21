import './scene.css';
import { Album } from '../../kit/album';
import { audioBus } from '../../kit/audio';
import { opening } from '../../kit/cards';
import { $, chrome, playHud } from '../../kit/hud';
import { controls } from '../../kit/input';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import { cursor, Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import type { Key } from '../../sim/mail';
import { bench } from './bench';
import { wrapCard } from './cards';
import { demonstration } from './demonstration';
import { direct, dive, drop, finished, focusIn, length, replayStrike, reveal, segment, shut } from './direction';
import { advance, challenge, cut } from './evidence';
import { counter, nextBelt, title } from './hud';
import { book, fresh, type Save } from './progress';
import { questions, rounds } from './questions';
import { belt, canTap, dispute, due, final, id, letters, limit, running, seal, tap, testing, total,
  undo, waves, type Dispute, type Guess } from './rules';
import { buildSet, view } from './set';

const stage = new Stage($('stage'), view), run = new Run(waves, 1);
const prefs = settings(), audio = audioBus(), hud = playHud(waves, total, pause, begin);
let set: Awaited<ReturnType<typeof buildSet>>, ui: ReturnType<typeof counter>, album: Album;
const bank = questions();
let cast: ReturnType<typeof reporters> | undefined, quiz: ReturnType<typeof interview> | undefined;
let show: ReturnType<typeof demonstration> | undefined;
let lab: ReturnType<typeof bench> | undefined, loading: Promise<void> | undefined;
let observation: ReturnType<ReturnType<typeof bench>['show']> | undefined;
let s = fresh(0), last = 0, time = 0, pressed: Key | '' = '', spring = 0;
const done = () => finished(s, run.age);
const waiting = () => testing(s) && !lab;
const planning = () => run.canMove && s.done === final && run.age >= shut;
const canPress = () => run.canMove && s.opened && canTap(s) && (s.done !== final || planning());

function prepare() {
  return loading ??= set.instruments().then(() => { lab = bench(stage, set.stock); });
}
function checkpoint() {
  if (s.run) book.write(s);
}
function edited() {
  run.move();
  if (s.done !== final) void audio.play('grip');
  checkpoint();
}
function press(key: Key) {
  if (!canPress() || !tap(s, key)) return;
  run.move();
  if (s.done === final) { spring = .29; pressed = key; }
  else if (s.done) void audio.play(key === 'out' ? 'hiss' : 'grip');
  if (!s.done) shoot();
  else checkpoint();
}
function pick(k: Dispute) {
  if (!run.canMove || waiting() || s.done !== 1 || s.first) return;
  challenge(s, k);
  edited();
}
function guess(g: Guess) {
  if (!run.canMove || waiting() || !dispute(s) || s.guess) return;
  s.guess = g;
  run.move();
  shoot();
}
function lock(i: number) {
  if (planning() && seal(s, i)) edited();
}
function back() {
  if (planning() && undo(s)) edited();
}
function shoot() {
  if (!run.canMove || s.result) return;
  if (s.done === final && (s.index !== 2 || !run.submit())) return;
  cut(s);
  if (!s.result) return;
  if (s.done === final || s.done === belt) {
    set.board.clap();
    void audio.play('clap');
  }
  run.phase = 'shot';
  run.age = spring = 0;
  checkpoint();
}
function clap() {
  if (!run.playing || run.paused || waiting()) return;
  if (done()) { advance(s); enter(); }
  else if (s.done === belt || planning() && s.index === 2) shoot();
}

const input = controls(stage, run, [], { tap() { return false; }, pause, checkpoint, action: clap });
window.addEventListener('keydown', e => {
  if (run.paused || !run.playing || e.repeat || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  if (e.code === 'Space' || e.code === 'Enter') {
    if (e.target instanceof HTMLButtonElement && e.target.offsetWidth) return;
    e.preventDefault();
    clap();
    return;
  }
  if (e.code === 'Backspace') { e.preventDefault(); back(); return; }
  if (e.code === 'KeyA' || e.code === 'KeyB') { lock(e.code === 'KeyA' ? 0 : 1); return; }
  if (e.code === 'ArrowLeft' || e.code === 'KeyI') press('in');
  if (e.code === 'ArrowRight' || e.code === 'KeyO') press('out');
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
  const prior = book.checkpoint;
  s = saved ?? fresh(Math.max(Date.now(), (prior?.run ?? 0) + 1), prior ? !prior.mirror : false);
  album = new Album(id, s.run);
  enter();
}
function enter() {
  input.clear();
  ui.hide();
  lab?.hide();
  checkpoint();
  spring = 0;
  last = performance.now();
  const pos = cursor(waves, s.done);
  if (!pos) return wrap();
  if (testing(s)) void prepare();
  run.open(pos.wave, pos.target, !!s.result);
  run.age = s.head;
  if (s.done === final && !s.result && (s.index || s.plans[0].length)) {
    run.age = shut;
    run.move();
  }
  if (s.done && !s.result && !run.age) void audio.play('clap');
}
function sounds(at: (t: number) => boolean) {
  const kind = dispute(s);
  if (kind) {
    if (at(kind === 'can' ? 1.1 : 1.58) || kind === 'bell' && at(5.25)) void audio.play('hiss');
    if (at(length(s) - .28)) void audio.play('quack');
    return;
  }
  if (!s.done && at(focusIn)) void audio.play(s.plans[0][0] === 'out' ? 'hiss' : 'grip');
  letters(s).forEach((trip, i) => {
    if (s.done !== final && i !== s.index) return;
    const t = s.done === final ? reveal + segment * i + replayStrike : drop(s);
    if (at(t)) void audio.play(trip.result === 'right' ? 'hit' : 'miss');
    if (at(t + 1.37)) void audio.play('quack', trip.result === 'right' ? 1.25 : .84);
  });
}
function step(dt: number) {
  if (!run.playing || run.paused || waiting() || done()) return;
  run.tick(dt);
  const at = (t: number) => run.age >= t && run.age - dt < t;
  if (!s.opened) {
    if (at(.55)) void audio.play('shrink', .82);
    if (run.age >= dive) { s.opened = true; checkpoint(); void audio.play('quack'); }
    return;
  }
  if (s.done || s.result || s.attempt) s.stats.time += dt;
  spring = Math.max(0, spring - dt);
  if (s.result) {
    sounds(at);
    s.head = Math.min(length(s), run.age);
    if (done() && nextBelt(s)) { advance(s); enter(); }
    else if (done() || Math.floor(run.age) !== Math.floor(run.age - dt)) checkpoint();
  } else if (running(s)) {
    s.elapsed = Math.min(limit, s.elapsed + dt);
    if (due(s)) shoot();
    else if (Math.floor(s.elapsed) !== Math.floor(s.elapsed - dt)) checkpoint();
  }
}
function frame(now: number) {
  const dt = run.paused || document.hidden ? 0 : Math.max(0, Math.min(.1, (now - last) / 1000));
  last = now;
  time += dt;
  audio.mute(!prefs.sound || run.paused);
  step(dt);
  let caption = '';
  if (run.phase === 'quiz') {
    show!.update(dt);
    cast!.update(time);
  } else caption = pose(dt);
  hud.update(run.playing, run.paused, run.waveIx, s.done, caption);
  stage.render(dt);
  requestAnimationFrame(frame);
}
function pose(dt: number) {
  const f = direct(s, run.age);
  const label = title(s, run.age), kind = dispute(s);
  observation = undefined;
  if (lab && (kind === 'can' || kind === 'bell' && s.result && run.age < 4.53)) {
    set.clear();
    observation = lab.show(kind === 'can', s.result ? run.age : 0);
  } else {
    lab?.hide();
    if (spring) { f.key = pressed; f.depth = Math.sin(Math.PI * spring / .29); }
    set.dress(s, f, label, time, dt);
  }
  return run.playing && !run.paused ? ui.render(s, f, run.age, canPress(), label, waiting()) : '';
}

function wrap(expanded = false) {
  run.phase = 'wrap';
  cast?.hide();
  show?.hide();
  quiz = undefined;
  checkpoint();
  wrapCard(s, album, bank, begin, () => ask(s.stats.asked), expanded);
}

async function ask(n: number) {
  if (!lab) await prepare();
  if (run.phase !== 'wrap' && run.phase !== 'quiz') return;
  run.phase = 'quiz';
  const demo = show ??= demonstration(stage, set, lab!, bank);
  const press = cast ??= reporters(stage, 12.3, 21.21);
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: mood => press.pose(n, mood),
    begin: demo.begin, play: demo.play, observe: demo.observation, checkpoint,
    reveal: right => void audio.play(right ? 'clap' : 'miss'),
    photo: demo.photo, next: () => n + 1 < rounds.length ? ask(n + 1) : wrap(),
    leave: () => wrap(),
  });
}

async function loadScene() {
  document.body.classList.add(id);
  set = await buildSet(stage);
  ui = counter(set, { press, clap, pick, guess, lock, undo: back });
  stage.art.ready = true;
  Object.assign(window, { __omt: {
    id, get ready() { return stage.art.ready; }, get art() { return stage.art; },
    get phase() { return run.phase; }, get paused() { return run.paused; }, get age() { return run.age; },
    get seconds() { return time; },
    get stats() { return { ...s.stats, done: s.done }; }, get canPress() { return canPress(); },
    get pose() { return direct(s, run.age); }, get grips() { return set.grips; },
    get saved() { return book.checkpoint; }, get log() { return book.forRun(s.run); },
    get measures() { return observation ?? (direct(s, run.age).cover === 1 ? null : set.measure()); },
    get interview() { return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length, ...show?.result }; },
    get quizAnswer() { return quiz?.answer ?? -1; },
    get finished() { return done(); }, get audio() { return audio.active; }, get pixelRatio() { return stage.pixelRatio; },
  } });
  chrome(prefs, id + '.name', () => {
    hud.label();
    if (run.phase === 'intro') intro();
    if (run.phase === 'quiz') quiz?.redraw();
    if (run.phase === 'wrap') wrap(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
  });
  hud.label();
  intro();
  last = performance.now();
  requestAnimationFrame(frame);
}
await loadScene();
