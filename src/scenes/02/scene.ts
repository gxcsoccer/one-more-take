/** Scene 02. One lamp, five ducks and one prediction for each prop in a tray. */
import './scene.css';
import { audioBus } from '../../kit/audio';
import { Album, photograph } from '../../kit/album';
import { battery } from '../../kit/blackout';
import { opening } from '../../kit/cards';
import { $, burst, chrome, playHud } from '../../kit/hud';
import { controls } from '../../kit/input';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import { cursor, Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { bounded, distance, type Point } from '../../sim/beam';
import { bench } from './bench';
import { wrapCard } from './cards';
import { demonstration } from './demonstration';
import { canCut, expose, mark, replaceTray, rescue, retake, win } from './evidence';
import { consoleOnSet, word } from './hud';
import { book, fresh, type Save } from './progress';
import { QUESTIONS, rounds } from './questions';
import { bounds, exit, face, focus, hidingPlace, hold, id, mirror, read, seconds, start, total, wakeTime, waves } from './rules';
import { buildSet, night } from './set';

const stage = new Stage($('stage'), night);
const set = buildSet(stage);
void set.load();
const prefs = settings(), sound = audioBus(), shoot = new Run(waves, hold);
const hud = playHud(waves, total, pause, begin);
const panel = consoleOnSet(stage, { power, turn, collect, pick, cut, next });
let s = fresh(0), album: Album;
let cast: ReturnType<typeof reporters> | undefined, quiz: ReturnType<typeof interview> | undefined;
let demo: ReturnType<typeof demonstration> | undefined, boxes: ReturnType<typeof bench> | undefined;
let last = performance.now(), time = 0, reset = 0, startled = false, caught = false, proceed = false;
const here = () => s.stats.found - Number(shoot.phase === 'cheer');
const measure = () => read(here(), s.clock, s.rig);
const screen = ({ x, y, z }: { x: number; y: number; z: number }) => stage.toClient(x, y, z);
const aimPoint = () => screen({ ...s.rig.aim, z: focus(here()) });
const ready = () => shoot.canMove && shoot.phase === 'live' && !reset;
const reveal = () => shoot.phase === 'shot' && shoot.age >= (win(s) ? 2.52 : 1.3);
const powerHint = () => s.rig.on && s.charge < .2;

function checkpoint() {
  if (s.run) book.write(s);
}
function moved() {
  shoot.move();
  s.moved = true;
}
function aim(p: Point) {
  if (!ready()) return;
  const { x, y } = bounded(p, bounds);
  s.rig.aim = { x, y };
  moved();
}
function power() {
  if (!ready() || !s.rig.on && s.charge < .1) return;
  s.rig.on = !s.rig.on;
  if (!caught) shoot.progress = 0;
  moved();
  void sound.play('grip', s.rig.on ? 1.28 : .82);
  checkpoint();
}
function turn() {
  if (!ready() || here() !== 3) return;
  s.rig.turned = !s.rig.turned;
  moved();
  void sound.play('grip', 1.4);
  checkpoint();
}
function collect() {
  if (!ready() || !measure().byExit) return;
  s.rig.aim = { x: exit.x, y: exit.y };
  caught = true;
  moved();
}
function pick(i: number) {
  if (shoot.paused || shoot.phase !== 'blind') return;
  mark(s, i);
  moved();
  void sound.play('grip');
  checkpoint();
}
function cut() {
  if (!canCut(s) || !shoot.submit()) return;
  input.clear();
  expose(s);
  void sound.play('clap');
  checkpoint();
}
function next() {
  if (!reveal() || shoot.paused) return;
  if (win(s)) { proceed = true; return; }
  replaceTray(s);
  shoot.open(2, 0);
  enter();
  checkpoint();
}

const input = controls(stage, shoot, [{
  position: aimPoint, handle: set.lamp.handle,
  aim: p => aim(stage.frontPoint(p.x, p.y, focus(here()))),
}], {
  tap(x, y) {
    if (!ready()) return true;
    if (measure().byExit && distance({ x, y }, screen(exit)) <= 36) { collect(); return true; }
    if (measure().bounce && distance({ x, y }, screen(mirror)) <= 34) { turn(); return true; }
    return false;
  },
  action: cut, pause, checkpoint,
});
window.addEventListener('keydown', e => {
  if (!ready() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyL') power();
  if (e.code === 'KeyM') turn();
  if (!(e.target instanceof HTMLButtonElement) && (e.code === 'Space' || e.code === 'Enter')) collect();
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
  opening(id, book.checkpoint, book.checkpoint?.stats.found ?? 0, total, begin);
}
function begin(saved?: Save) {
  s = saved ?? fresh(Math.max(Date.now(), s.run + 1), book.checkpoint?.lineup);
  album = new Album(id, s.run);
  const mark = cursor(waves, s.stats.found);
  if (!mark) return finish();
  shoot.open(mark.wave, mark.target, s.exposed);
  if (s.moved) shoot.move();
  enter();
  checkpoint();
}
function enter() {
  input.clear();
  panel.hide();
  reset = 0;
  caught = startled = proceed = false;
  if (here() === 4) {
    boxes ??= bench(stage);
    boxes.show(s.lineup);
    if (!s.exposed) void sound.play('quack', .81);
  } else boxes?.hide();
  void sound.play('clap');
}

function miss(reason: 'wake' | 'flat') {
  retake(s, reason);
  reset = 1.55;
  startled = reason === 'wake';
  shoot.progress = s.stirring = 0;
  s.rig.on = false;
  s.rig.aim = { ...start };
  caught = false;
  input.clear();
  burst(word(reason), word('recover'));
  void sound.play(startled ? 'wake' : 'miss');
  checkpoint();
}

function live(dt: number) {
  if (!ready()) return false;
  s.clock += dt;
  if (input.x || input.z) aim({ x: s.rig.aim.x + input.x * 18 * dt, y: s.rig.aim.y - input.z * 18 * dt });
  if (!caught && (s.stats.found || s.moved || !s.rig.on)) s.charge = battery(s.charge, s.rig.on, dt, seconds);
  const hit = measure();
  const noise = s.stirring;
  s.stirring = Math.max(0, Math.min(1, noise + (hit.disturbing ? 1 : -2) * dt / wakeTime));
  if (noise < .24 && s.stirring >= .24) void sound.play('stir');
  if (s.stirring === 1 || s.rig.on && s.charge === 0) {
    miss(s.stirring === 1 ? 'wake' : 'flat');
    return false;
  }
  return hit.clean || hit.byExit && caught;
}
function caption() {
  if (shoot.phase === 'cheer') return word('found');
  if (shoot.phase === 'blind') return word('predict');
  if (shoot.phase === 'shot') return word(!reveal() ? 'closing' : win(s) ? 'clear' : 'compare');
  if (shoot.phase !== 'live') return '';
  if (reset) return word(startled ? 'wake' : 'flat');
  if (s.stirring > .19) return word('quiet');
  if (here() === 2) return word(shoot.age > 5 || !s.rig.on ? 'green' : 'search');
  if (!s.rig.on) return word('saves');
  if (shoot.progress) return word('steady');
  if (here() === 3) return word(measure().bounce ? 'turn' : shoot.age < 5 ? 'blocked' : 'aimMirror');
  return word(here() === 0 ? 'aim' : 'follow');
}

function step(dt: number, elapsed: number) {
  if (shoot.paused || !shoot.playing) return;
  if (shoot.timing) s.stats.time += elapsed;
  if (reset) {
    reset = Math.max(0, reset - dt);
    s.charge = battery(s.charge, false, dt, seconds);
    if (!reset) { startled = false; checkpoint(); }
  }
  const clean = shoot.phase === 'live' ? live(dt) : proceed || undefined;
  const wasVisible = reveal();
  switch (shoot.tick(dt, clean)) {
    case 'hit':
      rescue(s);
      input.clear();
      panel.hide();
      boxes?.hide();
      void sound.play('quack', 1.08 + here() * .073);
      void sound.play('hop');
      checkpoint();
      break;
    case 'target': enter(); break;
    case 'wrap': finish(); void sound.play('wrap'); break;
  }
  if (!wasVisible && reveal()) {
    void sound.play(win(s) ? 'hit' : 'miss');
    if (!win(s)) void sound.play('quack', .82);
  }
}
function frame(now: number) {
  const elapsed = shoot.paused || document.hidden ? 0 : Math.max(0, now - last) / 1000;
  const dt = Math.min(.05, elapsed);
  last = now;
  time += dt;
  sound.mute(!prefs.sound || shoot.paused);
  step(dt, elapsed);
  const { phase, paused, playing, waveIx } = shoot;
  $('burst').hidden = !reset;
  const predicting = phase === 'blind' || phase === 'shot';
  set.world.visible = phase !== 'quiz';
  if (phase === 'quiz') {
    demo!.update(dt, time);
    cast!.update(time);
  } else if (predicting) {
    set.update(dt, time, { index: 4, clock: s.clock, rig: { ...s.rig, on: false }, charge: s.charge, cabinet: true });
    set.returning.copy(boxes!.update(s, time, shoot.age, win(s), reveal()));
    if (!paused) panel.predict(s, reveal(), boxes!);
  } else {
    const retreat = reset ? Math.min(1, (1.55 - reset) * 6, reset * 3) : 0;
    const rig = phase === 'intro' ? { ...s.rig, aim: { x: 1.2, y: 11.6 } } : s.rig;
    set.update(dt, time, { index: here(), clock: s.clock, rig, charge: s.charge, meter: s.stirring,
      startled, retreat, cheer: shoot.cheer, aim: ready() && s.moved });
    if (phase === 'live' && !paused) panel.live(s, set.lamp.power(), shoot.progress, powerHint(), shoot.age > 5 || !s.rig.on);
  }
  hud.update(playing, paused, waveIx, s.stats.found, caption());
  stage.render(dt);
  requestAnimationFrame(frame);
}

function finish() {
  if (shoot.phase === 'quiz') stage.reframe(night);
  cast?.hide();
  demo?.hide();
  boxes?.hide();
  panel.hide();
  quiz = undefined;
  shoot.phase = 'wrap';
  checkpoint();
  showWrap();
}
function showWrap(expanded = false) {
  wrapCard(s, album, begin, () => ask(s.stats.asked), expanded);
}
function ask(n: number) {
  shoot.phase = 'quiz';
  stage.reframe(aspect => ({ ...night(aspect), centreY: 1.57 }));
  const show = demo ??= demonstration(stage);
  const press = cast ??= reporters(stage, 12.1, 36);
  quiz = pressRound(id, n, rounds, QUESTIONS, album, s.run, s.stats, book, {
    pose: mood => press.pose(n, mood),
    begin: (question, lastChoice) => show.begin(question, lastChoice),
    play: i => show.play(i),
    observe: show.observation,
    checkpoint,
    reveal: right => void sound.play(right ? 'clap' : 'miss'),
    photo: () => stage.nextFrame(canvas => photograph(canvas, .285, .45, .48)),
    next: () => n + 1 < rounds.length ? ask(n + 1) : finish(),
    leave: finish,
  });
}

Object.assign(window, {
  __omt: {
    id, get phase() { return shoot.phase; }, get paused() { return shoot.paused; },
    get seconds() { return time; },
    get stats() { return s.stats; }, get wave() { return shoot.waveIx; },
    get saved() { return book.checkpoint; }, get progress() { return shoot.progress; },
    get measured() { return measure(); }, get resetting() { return reset > 0; },
    get aim() { return aimPoint(); }, aimAt: (x: number, y: number) => screen({ x, y, z: focus(here()) }),
    get duck() { return screen(hidingPlace(here(), s.clock)); },
    get face() { return screen(face); }, get mirror() { return screen(mirror); },
    get rig() { return s.rig; }, get charge() { return s.charge; },
    get handle() { return set.lamp.handle(); }, get switch() { return set.lamp.power(); },
    get lineup() { return s.lineup; }, get picks() { return s.picks; },
    get partition() { return set.world.getObjectByName('Partition'); },
    get doorDuck() { return set.doorDuck; }, get lastDuck() { return boxes?.duck; },
    get log() { return book.forRun(s.run); },
    get ready() { return stage.art.ready; }, get art() { return stage.art; },
    get interview() { return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length }; },
    get quizAnswer() { return quiz?.answer ?? -1; },
    get pixelRatio() { return stage.pixelRatio; }, get audio() { return sound.active; },
  },
});
document.body.classList.add('blackout');
chrome(prefs, id + '.name', () => {
  hud.label();
  panel.label();
  if (shoot.phase === 'intro') intro();
  if (shoot.phase === 'wrap') showWrap(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
  if (shoot.phase === 'quiz') quiz?.redraw();
  if (reset) burst(word(startled ? 'wake' : 'flat'), word('recover'));
});
hud.label();
panel.label();
intro();
requestAnimationFrame(frame);
