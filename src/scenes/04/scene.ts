/** Scene 04. The star is the clock. Let go to stop the water. */
import './scene.css';
import { Album, photograph } from '../../kit/album';
import { audioBus } from '../../kit/audio';
import { opening } from '../../kit/cards';
import { $, chrome, clamp, playHud } from '../../kit/hud';
import { controls } from '../../kit/input';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import { cursor, Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { sensor, type Water } from '../../sim/heat';
import { wrapCard } from './cards';
import { demonstration, pressView } from './demonstration';
import { questions, rounds } from './questions';
import { call, deliver, resetTake, sign } from './evidence';
import { hands } from './hands';
import { panel } from './hud';
import { book, canClap, canLift, fetching, fresh, type Save } from './progress';
import { word } from './recorder';
import { band, choices, covered, demo, finish as endOfPour, hot, id, left, lift, locked, order, patience,
  pull, slack, sources, stationWater, supply, total, water, waves, type Lift, type Vessel } from './rules';
import { buildSet, view, type Frame, type Point } from './set';

const stage = new Stage($('stage'), view), shoot = new Run(waves, 1);
const prefs = settings(), sound = audioBus(), hud = playHud(waves, total, pause, begin);
let set: Awaited<ReturnType<typeof buildSet>>, ui: ReturnType<typeof panel>;
const bank = questions();
let album: Album, press: ReturnType<typeof reporters> | undefined;
let show: ReturnType<typeof demonstration> | undefined, quiz: ReturnType<typeof interview> | undefined;
let s = fresh(0), time = 0, last = 0, dip = -1, seconds = 0, dial = 30;
let drag: Point | undefined, clicked = 0, sounded = false;
let motion: (Lift & { before: Water; left: Frame['left'] }) | undefined;
const available = () => shoot.canMove && !s.result;
const free = () => available() && dip < 0 && !motion && !drag;
const beforeGag = () => covered(s) ? 1.19 : .24;
const developed = () => !!s.result && shoot.age > beforeGag() + (!s.lamps ? 2.82 : s.result === 'right' ? .89 : 1.48);
const stock = (): Frame['left'] => ({
  kettle: left(s, 'kettle'), bucket: left(s, 'bucket'), cup: left(s, 'cup'), pitcher: left(s, 'pitcher'),
});

function checkpoint() { if (s.run) book.write(s); }
function measure(i: number) {
  if (!free() || locked(s) || (fetching(s) ? i > 2 : s.done !== 1 || i > 1)) return;
  if (s.done === 1 && !left(s, i ? 'bucket' : 'kettle')) return;
  shoot.move();
  dip = i;
  seconds = 0;
  dial = 30;
  void sound.play('grip');
}
function reading() {
  if (dip < 0) return 20;
  const sample = fetching(s) ? stationWater(order(s), dip) : supply(s, dip ? 'bucket' : 'kettle');
  return sensor(20, sample, seconds);
}
function turn(n: number) {
  if (!available() || dip < 0 || fetching(s)) return;
  dial = clamp(dial + n, 0, 60);
  void sound.play('grip', 1.33);
}
function stamp() {
  if (!available() || dip < 0) return;
  const column = Math.round(reading());
  sign(s, dip, { column, read: fetching(s) ? column : dial, seconds: +seconds.toFixed(2) });
  dip = -1;
  set.dress(pose(), time, 0);
  void sound.play('grip');
  checkpoint();
}
function back() {
  if (!available() || locked(s) || motion) return;
  dip = -1;
  s.station = -1;
  delete s.tags.pitcher;
  set.dress(pose(), time, 0);
  checkpoint();
}
function start(v: Vessel) {
  if (!free() || !canLift(s, v)) return;
  shoot.move();
  clicked = 0;
  motion = { ...lift(s, v), before: water(s), left: stock() };
}
function tilt(n: number) {
  if (!motion || !available()) return;
  pull(motion, Math.min(n, motion.left[motion.pour.vessel]));
}
function letGo(cancel = false) {
  if (!motion || motion.released) return;
  if (cancel && !motion.pour.starts.length) { motion = undefined; return; }
  motion.released = true;
  deliver(s, motion.pour);
  checkpoint();
}
function clap(late = false) {
  if (s.result || !available() || (!late && (!free() || !canClap(s)))) return;
  if (late) {
    letGo(true);
    motion = drag = undefined;
    dip = -1;
  }
  input.clear();
  call(s, late);
  if (!s.result) return;
  shoot.phase = 'shot';
  shoot.age = 0;
  if (!late) {
    set.board.clap();
    void sound.play('clap');
  }
  checkpoint();
}
function next() {
  if (shoot.paused || !developed()) return;
  resetTake(s);
  enter();
}

const input = controls(stage, shoot, [], {
  tap() { return !free(); },
  stroke(x, y) {
    return hands(s, { x, y }, set.grips, {
      start, tilt, letGo, drag: p => { drag = p; }, dip: measure,
    });
  },
  action() {}, pause, checkpoint,
});
window.addEventListener('keydown', e => {
  if (!shoot.playing || shoot.paused || input.dragging) return;
  const key = e.code;
  if (key === 'Space' || key === 'Enter') {
    if (e.target instanceof HTMLButtonElement && e.target.offsetWidth) return;
    e.preventDefault();
    if (e.repeat) return;
    if (s.result) next();
    else if (dip >= 0) stamp();
    else if (motion) letGo();
    else clap();
    return;
  }
  if (key === 'ArrowLeft' || key === 'ArrowRight') turn(key === 'ArrowLeft' ? -1 : 1);
  if (e.repeat) return;
  if (motion && key === 'ArrowUp') tilt(motion.pour.starts.length + 1);
  if (key === 'KeyR') back();
  if (!free() || !/^Digit[123]$/.test(key)) return;
  const i = Number(key.slice(-1)) - 1, v = choices(s)[i];
  if (fetching(s) || (s.done === 1 && v && (!s.tags[v] || e.shiftKey))) measure(i);
  else if (v) start(v);
});
window.addEventListener('pagehide', () => { letGo(true); checkpoint(); });
function pause(on: boolean) {
  shoot.paused = on;
  sound.mute(!prefs.sound || on);
  last = performance.now();
  input.clear();
  if (on) { letGo(true); checkpoint(); }
  ui.hide();
  hud.paused(on);
}
function intro() { opening(id, book.checkpoint, book.checkpoint?.done ?? 0, total, begin); }
function begin(saved?: Save) {
  s = saved ?? fresh(Math.max(Date.now(), s.run + 1));
  album = new Album(id, s.run);
  enter();
}
function enter() {
  input.clear();
  ui.hide();
  seconds = 0;
  dip = -1;
  motion = drag = undefined;
  sounded = false;
  checkpoint();
  const mark = cursor(waves, s.done);
  if (!mark) return finish();
  shoot.open(mark.wave, mark.target, !!s.result);
  if (!s.result && demo(s)) shoot.phase = 'live';
  if (s.elapsed || s.pours.length) shoot.move();
  // Install the new grips before handing input back after the cut.
  set.dress(pose(), time, 0);
  void sound.play('clap');
}

function step(dt: number) {
  if (!shoot.playing || shoot.paused) return;
  shoot.tick(dt);
  s.stats.time += dt;
  if (s.result) {
    if (shoot.age > beforeGag() && !sounded) {
      sounded = true;
      void sound.play(s.result === 'right' ? 'hit' : 'quack', s.result === 'cold' ? .8 : 1.16);
    }
    return;
  }
  s.elapsed = Math.min(patience(s), s.elapsed + dt);
  if (s.elapsed >= patience(s)) { clap(true); return; }
  if (dip >= 0) seconds += dt;
  if (!motion) return;
  motion.age += dt;
  while (clicked < motion.pour.starts.length && motion.age >= motion.pour.starts[clicked] - .14) {
    void sound.play('grip', .92 + .093 * clicked++);
    void sound.play('stir', 1.19);
  }
  if (motion.released && motion.age >= endOfPour(motion)) motion = undefined;
}
function pose(): Frame {
  const plan = order(s), mode = s.done < 2 ? 'service' : fetching(s) ? 'station' : demo(s) ? 'trial'
    : covered(s) ? 'blind' : 'delivery';
  const age = s.result ? Math.max(0, shoot.age - beforeGag()) : 0;
  const tag = s.done === 0 ? { kettle: supply(s, 'kettle'), bucket: supply(s, 'bucket') } : s.done === 1 ?
    { kettle: s.tags.kettle?.read, bucket: s.tags.bucket?.read } : { pitcher: s.tags.pitcher?.read ?? hot, cup: hot };
  return {
    mode, water: motion?.before ?? water(s), goal: plan.goal, start: plan.from, tag,
    reveal: s.result ? Math.max(0, (shoot.age - .15) / .55) : 0, left: motion?.left ?? stock(),
    age, mood: age ? s.result : '', lamps: s.lamps + Number(!!s.result && s.result !== 'right' && !age),
    hurry: s.result ? 0 : (s.elapsed / patience(s)) ** 2, ready: free() && canClap(s) || !!s.result && s.result !== 'late' && shoot.age < .25,
    heat: sources.indexOf(plan.source!), dip, reading: reading(), drag, motion, lastPour: s.pours[s.pours.length - 1],
  };
}
function frame(now: number) {
  const dt = shoot.paused || document.hidden ? 0 : Math.min(.1, Math.max(0, now - last) / 1000);
  last = now;
  time += dt;
  sound.mute(!prefs.sound || shoot.paused);
  step(dt);
  let caption = '';
  if (shoot.phase === 'quiz') {
    show!.update(dt, time);
    press!.update(time);
  } else {
    const f = pose();
    set.dress(f, time, dt);
    if (shoot.playing && !shoot.paused) caption = ui.render(s, f, dial, developed());
  }
  hud.update(shoot.playing, shoot.paused, shoot.waveIx, s.done, caption);
  stage.render(dt);
  requestAnimationFrame(frame);
}
function finish() {
  if (shoot.phase === 'quiz') stage.reframe(view);
  shoot.phase = 'wrap';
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
  shoot.phase = 'quiz';
  stage.reframe(pressView);
  const demo = show ??= demonstration(stage, set, bank);
  const cast = press ??= reporters(stage, 14.44, 14);
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: mood => cast.pose(n, mood),
    begin: demo.begin, play: demo.play, observe: demo.observation, checkpoint,
    reveal: right => void sound.play(right ? 'clap' : 'miss'),
    photo: () => stage.nextFrame(canvas => photograph(canvas, .289, .462, Math.max(.61, .438 * canvas.width / canvas.height))),
    next: () => n + 1 < rounds.length ? ask(n + 1) : finish(),
    leave: finish,
  });
}
async function open() {
  document.body.classList.add(id);
  set = await buildSet(stage, () => word('action'));
  ui = panel(set, { turn, stamp, back, clap, next });
  stage.art.ready = true;
  Object.assign(window, {
    __omt: {
      id, get phase() { return shoot.phase; }, get paused() { return shoot.paused; },
      get seconds() { return time; },
      get stats() { return { ...s.stats, done: s.done }; }, get wave() { return shoot.waveIx; },
      get saved() { return book.checkpoint; }, get grips() { return set.grips; },
      get goal() { return order(s); }, get water() { return water(s); }, get mode() { return pose().mode; },
      get band() { return band(innerWidth, innerHeight); }, get slack() { return slack; }, get motion() { return motion; },
      get probe() { return { dip, seconds, dial, column: reading() }; }, get readyForTake() { return free() && canClap(s); },
      get developed() { return developed(); }, get log() { return book.forRun(s.run); },
      get measures() { return set.measure(); },
      get ready() { return stage.art.ready; }, get art() { return stage.art; },
      get interview() { return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length, ...show?.result }; },
      get quizAnswer() { return quiz?.answer ?? -1; },
      get pixelRatio() { return stage.pixelRatio; }, get audio() { return sound.active; },
    },
  });
  chrome(prefs, id + '.name', () => {
    hud.label();
    ui.label();
    if (shoot.phase === 'intro') intro();
    if (shoot.phase === 'wrap') showWrap(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
    if (shoot.phase === 'quiz') quiz?.redraw();
  });
  hud.label();
  ui.label();
  intro();
  last = performance.now();
  requestAnimationFrame(frame);
}
await open();
