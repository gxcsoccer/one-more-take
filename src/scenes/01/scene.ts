/** Scene 01. One finger can move the two grips in either order. */
import { t } from '../../i18n';
import { controls } from '../../kit/input';
import { $, burst, chrome, clamp, playHud } from '../../kit/hud';
import { Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { nextQuestion, interview } from '../../kit/quiz';
import { Album, photograph } from '../../kit/album';
import { reporters } from '../../kit/props/reporters';
import { Stage } from '../../kit/stage';
import { Lamp } from '../../kit/props/lamp';
import { Duck } from '../../kit/props/duck';
import { Cat } from '../../kit/props/cat';
import { Clapper } from '../../kit/props/clapper';
import { Confetti } from '../../kit/props/confetti';
import { Facade } from '../../kit/props/facade';
import { monster as S, HOLD, homeIndex, read, WAKE, winCentre, type Pair } from './rules';
import { nightView, interviewView, gripHeight, lampBack } from './view';
import { centre, hint } from './aim';
import { newNoise, stir } from './noise';
import { recordTake } from './evidence';
import { windowsOn } from './windows';
import { soundtrack } from './sound';
import { demonstration } from './demonstration';
import { QUESTIONS, rounds } from './questions';
import { opening, wrapCard } from './cards';
import { book, freshStats, nextUp, total, type Checkpoint } from './progress';

const prefs = settings();
const shoot = new Run(S.waves, HOLD.scare);
const stage = new Stage($('stage'), nightView);
const facade = new Facade(stage, S);
const lamp = new Lamp(stage, S.lamp, S.duck.z, gripHeight.lamp, lampBack);
const duck = new Duck(stage, S.duck, gripHeight.duck);
const cat = new Cat(stage);
const board = new Clapper(stage, { x: -72, z: 88, turn: .24, rest: .62, ready: .94 }, () => t('monster.action'));
const confetti = new Confetti(stage.scene);
const windows = windowsOn(stage, cat);
void stage.art.load(stage.dress(), lamp.dress(), cat.dress(), facade.dress(S.actors).then(() => {
  if (shoot.playing && shoot.phase !== 'cheer') seatCast();
}), windows.dress(), board.dress());
stage.moon = .6;

type Hand = 'lamp' | 'duck';
/** Where the player wants things, and where the toys have got to. */
const want: Pair = { lampZ: 94, duckX: -24 }, pair: Pair = { ...want };
let noise = newNoise(S.waves[0].targets[0]);
let idle = 0, guide = '';
let now = read(pair, S.waves[0].targets[0]);
let attempt = 0, advice = '', run = 0;
let waveStart = { time: 0, woke: 0 };
const stats = freshStats();
const moved = { lamp: 0, duck: 0 };
let quiz: ReturnType<typeof interview> | undefined;
let demo: ReturnType<typeof demonstration> | undefined, cast: ReturnType<typeof reporters> | undefined;
let album: Album;

const wave = () => S.waves[shoot.waveIx];
const target = () => wave().targets[shoot.targetIx];
const hud = playHud(S.waves, total, pause, begin), sound = soundtrack();
const lampAt = (z: number) => lamp.grip(z);
const duckAt = (x: number) => duck.grip(x);
const input = controls(stage, shoot, [
  { position: () => lampAt(pair.lampZ), height: lamp.gripHeight, drag: p => move('lamp', p.z - lamp.back) },
  { position: () => duckAt(pair.duckX), height: duck.gripHeight, drag: p => move('duck', p.x) },
], {
  action, pause, checkpoint,
  tap(x, y) {
    $('pop').hidden = true;
    if (shoot.phase !== 'blind' || !board.hit(x, y)) return false;
    action();
    return true;
  },
});

function light(on: boolean) {
  lamp.on = on;
  stage.houseLights = on ? 0.2 : 0.55;
  stage.moon = on ? 0.6 : 1;
}

function seatCast() {
  S.residents.forEach((_, i) => facade.setHome(i, false));
  S.castFor(wave(), shoot.targetIx, facade.available).forEach(({ actor, repeat }, i) => {
    facade.setHome(homeIndex(target().windows[i]), true, actor, repeat);
  });
}

function setTarget() {
  if (shoot.readiness === 'title') {
    const w = wave();
    waveStart = { time: stats.time, woke: stats.woke };
    burst(t(`monster.${w.id}`), t(`monster.${w.id}.sub`));
    board.clap();
  }
  const tg = target();
  seatCast();
  windows.setTarget(tg);
  noise = newNoise(tg);
  idle = 0;
  guide = '';
  attempt = 0;
  advice = '';
  now = read(pair, tg);
  light(shoot.phase !== 'blind');
}

function hit() {
  const { targetIx } = shoot;
  stats.scared++;
  if (target().blind && attempt === 1) stats.first++;
  for (const w of target().windows) facade.scare(homeIndex(w));
  if (!target().blind) recordTake(run, wave(), targetIx, pair, now, 1, '');
  if (targetIx + 1 === wave().targets.length) {
    book.record({ run, shot: `monster-${wave().id}`, kind: 'got-shot', objectives: ['L04'],
      data: { woke: stats.woke - waveStart.woke, seconds: Math.floor(stats.time) - Math.floor(waveStart.time) } });
    waveStart = { time: stats.time, woke: stats.woke };
  }
  input.clear();
  checkpoint();
}

/** Freeze the submitted pose. No more input or easing while the light reveals it. */
function action() {
  if (!shoot.submit()) return;
  Object.assign(pair, want);
  advice = '';
  stats.shots++;
  attempt++;
  now = read(pair, target());
  recordTake(run, wave(), shoot.targetIx, pair, now, attempt, now.clean ? '' : hint(pair, target()));
  checkpoint();
  input.clear();
  board.clap();
  light(true);
}

function live(dt: number) {
  const tg = target();
  if (stir(noise, now, dt)) { stats.woke++; shoot.progress = 0; checkpoint(); }
  // Let the hand settle before suggesting a single correction. Do not
  // search the lamp track on every animation frame or in the dark.
  idle += dt;
  const danger = now.cat || now.sleepers.some(s => s >= WAKE);
  if (tg.band && !now.clean && idle >= (danger ? 0.09 : 4) && !guide) guide = hint(pair, tg);
}

function caption(): string {
  const { phase, readiness, targetIx, waveIx } = shoot;
  if (readiness === 'title') return '';
  if (advice && (phase === 'shot' || readiness === 'waiting')) return t(`monster.miss.${advice}`);
  if (readiness === 'waiting' && (phase === 'blind' || (phase === 'live' && now.clean))) return t('monster.cap.move');
  if (phase === 'blind') return t('monster.cap.blind');
  if (phase === 'cheer') return t('monster.eek');
  if (phase !== 'live') return '';
  if (target().band && !targetIx && readiness === 'waiting' && wave().id !== 'cat') return t('monster.cap.height');
  if (guide && !now.clean) return t(`monster.miss.${guide}`);
  if (noise.cat.calm > 1.4) return t('monster.hiss');
  if (noise.beds.some(s => s.calm > 1.4)) return t('monster.woke');
  if (readiness === 'moved' && (now.cat || now.sleepers.some(s => s >= WAKE))) return '';
  if (target().band && !now.inBand) return t('monster.cap.height');
  if (waveIx === 0 && targetIx === 0 && (!moved.lamp || !moved.duck)) return t('monster.cap.start');
  return t(`monster.cap.${wave().id}`);
}

function move(hand: Hand, value: number) {
  const axis = hand === 'lamp' ? 'lampZ' : 'duckX';
  const next = clamp(value, S[hand].min, S[hand].max);
  if (Math.abs(next - want[axis]) < 1e-6) return;
  idle = 0;
  guide = '';
  moved[hand] += Math.abs(next - want[axis]);
  want[axis] = next;
  advice = '';
  shoot.move();
}

let last = performance.now(), seconds = 0;
function frame(time: number) {
  const elapsed = shoot.paused || document.hidden ? 0 : Math.max(0, time - last) / 1000;
  const dt = Math.min(.05, elapsed);
  last = time;
  seconds += dt;
  if (shoot.canMove) {
    if (input.z) move('lamp', want.lampZ + input.z * 34 * dt);
    if (input.x) move('duck', want.duckX + input.x * 20 * dt);
  }
  // The toys follow the pointer closely, with just enough weight to feel like toys.
  const f = 1 - Math.exp(-dt * 22);
  pair.lampZ += (want.lampZ - pair.lampZ) * f;
  pair.duckX += (want.duckX - pair.duckX) * f;
  if (shoot.playing) now = read(pair, target());
  if (shoot.timing) stats.time += elapsed;
  if (shoot.phase === 'live' && shoot.readiness === 'moved' && !shoot.paused) live(dt);
  switch (shoot.tick(dt, now.clean)) {
    case 'hit': hit(); break;
    case 'miss': advice = hint(pair, target()); checkpoint(); break;
    case 'retry': light(false); break;
    case 'target': setTarget(); break;
    case 'wrap': wrap(); break;
  }
  const { playing, phase, readiness, paused, waveIx, targetIx } = shoot;
  const next = wave().targets[targetIx + 1]?.catX;
  if (phase === 'cheer' && next !== undefined) cat.hop(target().catX!, next, shoot.age);

  $('burst').hidden = readiness !== 'title';
  sound.mute(!prefs.sound || paused);
  sound.update(dt, { phase, waveIx, noise, stats, advice, grips: input.touches, scale: now.eye.scale, hopping: next !== undefined });
  if (phase === 'quiz') {
    demo!.update(dt);
    cast!.update(seconds);
    lamp.on = demo!.pose.power > 0;
  }
  const take = phase === 'quiz' ? demo?.pose : undefined;
  facade.block.position.z = take?.wall ?? 0;
  lamp.update(dt, seconds, take?.lampZ ?? pair.lampZ, phase === 'live' && moved.lamp < 3, take?.power, phase === 'quiz' ? demo!.beamStop : undefined);
  duck.update(dt, seconds, take?.duckX ?? pair.duckX, phase === 'live' && moved.duck < 3, take?.duckZ, take?.size, take?.pale, phase === 'quiz' && demo!.inShade);
  cat.update(dt, seconds, phase === 'live' && readiness === 'moved' && now.cat);
  facade.update(dt);
  board.update(dt, seconds, phase === 'blind' || phase === 'shot', phase === 'blind' && readiness === 'moved');
  windows.update(now, lamp.on && playing, shoot.progress, noise.beds, noise.cat, time);
  confetti.update(dt);
  hud.update(playing, paused, waveIx, stats.scared, caption());
  stage.render(dt);
  requestAnimationFrame(frame);
}

function pause(on: boolean) {
  shoot.paused = on;
  sound.mute(!prefs.sound || on);
  last = performance.now();
  if (on) checkpoint();
  input.clear();
  hud.paused(on);
}

function checkpoint() {
  const { phase } = shoot;
  if (!run || phase === 'intro') return;
  const active = phase === 'blind' || phase === 'shot';
  book.write({
    run, stats: { ...stats }, pair: { ...want }, waveStart,
    woken: phase === 'live' ? [...noise.beds, noise.cat].map(m => m.woken) : [],
    pending: phase === 'shot' && !advice, attempt: active ? attempt : 0, advice: active ? advice : '',
  });
}

function intro() {
  opening(book.checkpoint, begin);
}

function begin(saved?: Checkpoint) {
  run = saved?.run ?? Math.max(Date.now(), run + 1);
  album = new Album(S.id, run);
  Object.assign(stats, saved?.stats ?? freshStats());
  Object.assign(want, saved?.pair ?? { lampZ: 94, duckX: -24 });
  Object.assign(pair, want);
  moved.lamp = moved.duck = 0;
  const cursor = nextUp(stats.scared);
  if (!cursor) {
    shoot.open(S.waves.length - 1, S.waves.at(-1)!.targets.length - 1);
    if (saved) waveStart = saved.waveStart;
    return wrap(false);
  }
  shoot.open(cursor.wave, cursor.target, saved?.pending);
  setTarget();
  if (!saved) return checkpoint();
  waveStart = saved.waveStart;
  [...noise.beds, noise.cat].forEach((m, i) => { m.woken = saved.woken[i] ?? false; });
  attempt = saved.attempt;
  advice = saved.advice;
}
function wrap(celebrate = true) {
  if (shoot.phase === 'quiz') {
    cast?.hide();
    demo?.hide();
    stage.reframe(nightView);
  }
  shoot.phase = 'wrap';
  lamp.on = false;
  stage.houseLights = 1;
  stage.moon = 0;
  S.residents.forEach((_, i) => facade.setHome(i, false));
  windows.setTarget();
  if (celebrate) confetti.celebrate(pair.duckX);
  checkpoint();
  quiz = undefined;
  showWrap();
}

function showWrap(expanded = false) {
  wrapCard(run, stats, album, begin, () => ask(stats.asked), expanded);
}

/** A failed choice stays with this question across a trip to the slate. */
function ask(n: number) {
  shoot.phase = 'quiz';
  stage.reframe(interviewView);
  light(true);
  const scene = demo ??= demonstration(stage), press = cast ??= reporters(stage);
  const round = rounds[n];
  const tries = book.forRun(run).filter(e => e.kind === 'quiz' && e.data?.round === round);
  const q = QUESTIONS.find(x => x.round === round && x.id === tries.at(-1)?.data?.question)
    ?? nextQuestion(QUESTIONS, round, book.asked());
  const lastChoice = q.options.findIndex(o => o.en === tries.at(-1)?.data?.chose);
  cat.place(scene.begin(q.id, lastChoice));
  const options = q.options.map((o, i) => ({ ...o, act: () => scene.play(i) }));
  quiz = interview({ ...q, options }, n, tries.length, album, {
    pose: mood => press.pose(n, mood),
    lastChoice, observe: scene.observation,
    record(right, chose, attempt) {
      if (right) { stats.asked++; if (attempt === 1) stats.right++; }
      book.record({ run, shot: 'monster-press', kind: 'quiz', objectives: q.objectives,
        data: { round, question: q.id, right, chose, attempt } });
      checkpoint();
    },
    reveal: right => sound.answer(right),
    photo: () => stage.nextFrame(canvas => {
      // Wide establishing shot, then a close-up and a detail of the light path.
      if (!n) return photograph(canvas, .324, .409, .67);
      if (n === 1) return photograph(canvas, .28, .482, .507);
      return q.id === 'L-position' ? photograph(canvas, .28, .369, .486) : photograph(canvas, .43, .493, .406);
    }),
    next: () => n + 1 < rounds.length ? ask(n + 1) : wrap(),
    leave: () => wrap(false),
  });
}

// Hooks for the automated playthrough; harmless in play.
Object.assign(window, {
  __omt: {
    get activeSounds() { return sound.active; },
    get phase() { return shoot.phase; },
    get wave() { return wave().id; },
    get target() { return target(); },
    get catX() { return cat.x; },
    get advice() { return shoot.phase === 'live' ? guide : advice; },
    get lampOn() { return lamp.on; },
    get pair() { return { ...pair }; },
    get reading() { return now; },
    get scare() { return shoot.progress; },
    get stats() { return { ...stats }; },
    get saved() { return book.checkpoint; },
    get answer() { return centre(target()); },
    get interview() { return quiz && { ...quiz.status, pose: demo?.pose, progress: demo?.progress, photos: album.prints.filter(Boolean).length }; },
    get quizAnswer() { return quiz?.answer ?? -1; },
    get fitted() { return stage.fitted; },
    get art() { return { ready: stage.art.ready, loaded: [...stage.art.loaded] }; },
    get handles() { return { lamp: lampAt(pair.lampZ), duck: duckAt(pair.duckX) }; },
    get targetHomes() { return target().windows.map(g => ({ spot: facade.residentSpots[homeIndex(g)], window: winCentre(g) })); },
    show(w: number, n: number, p?: Pair) {
      shoot.open(w, n);
      if (p) { Object.assign(want, p); Object.assign(pair, p); }
      setTarget();
    },
    get clapper() { return board.grip; },
    get lampLens() { return lamp.lensEnd; },
    get models() { return { lamp: lamp.model, cat: cat.model }; },
    get ratio() { return stage.pixelRatio; },
    get lowestRatio() { return stage.lowestRatio; },
    lampContact: (shift = 0) => lamp.lampContact(shift),
    get framing() {
      return {
        wallWidth: stage.toClient(S.wall.x1, 0, 0).x - stage.toClient(S.wall.x0, 0, 0).x,
        grips: [lampAt(S.lamp.min), lampAt(S.lamp.max), duckAt(S.duck.min), duckAt(S.duck.max), this.clapper],
      };
    },
    lampAt, duckAt,
  },
});

chrome(prefs, 'monster.name', () => {
  hud.label();
  board.paint();
  if (shoot.phase === 'intro') intro();
  if (shoot.phase === 'wrap') showWrap(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
  if (shoot.phase === 'quiz') { quiz?.redraw(); demo?.translate(); }
  if (shoot.readiness === 'title') {
    $('burst-big').textContent = t(`monster.${wave().id}`);
    $('burst-sub').textContent = t(`monster.${wave().id}.sub`);
  }
});
hud.label();
intro();
requestAnimationFrame(frame);
