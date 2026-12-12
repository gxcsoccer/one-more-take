/**
 * Shadow Monster on Scene 02's set. Move the lamp and the duck to scare the
 * neighbour in the glowing window. Avoid the sleepers and the cat. In the
 * final wave, predict the shadow before tapping the clapperboard.
 */
import { monster as S, HOLD, homeIndex, read, WAKE, winCentre, type Pair } from './game/monster';
import { centre, hint } from './game/monster-aim';
import { newNoise, stir } from './game/monster-noise';
import { recordTake } from './game/monster-evidence';
import { Stage } from './game/stage';
import { gripHeight, lampBack } from './game/monster-view';
import { nightSet } from './game/night-set';
import { soundOn } from './game/audio';
import { soundtrack } from './game/monster-sound';
import { t } from './i18n';
import { nextQuestion } from './game/questions';
import { SCENE_BEATS } from './scenes';
import { loadSave } from './save';
import { opening, playHud, wrapCard } from './game/monster-cards';
import { book, freshStats, nextUp, type Checkpoint } from './game/monster-progress';
import { $, burst, chrome, clamp, pressCard, tickBurst } from './ui';

type Phase = 'intro' | 'live' | 'cheer' | 'blind' | 'shot' | 'wrap' | 'quiz';
type Hand = 'lamp' | 'duck';

const save = loadSave(SCENE_BEATS);
const clapper = { x: -72, z: 88, turn: 0.24, rest: 0.62, ready: 0.94 };
const stage = new Stage($('stage'), S, { night: true, clapper });
const windows = nightSet(stage);
void stage.loadArt(import.meta.env.BASE_URL, windows.skins);
stage.showMark = false;
stage.moon = 0.6;

let phase: Phase = 'intro';
let waveIx = 0, targetIx = 0;
/** Where the player wants things, and where the toys have got to. */
const want: Pair = { lampZ: 94, duckX: -24 }, pair: Pair = { ...want };
let scare = 0;
let noise = newNoise(S.waves[0].targets[0]);
let idle = 0, guide = '';
let now = read(pair, S.waves[0].targets[0]);
let cheerT = 0, shotT = 0, attempt = 0, advice = '';
let waveStart = { time: 0, woke: 0 };
let run = 0, grips = 0;
const stats = freshStats();
const moved = { lamp: 0, duck: 0 };
let answer = -1;
let paused = false;
// The clock starts when the title clears. A pose carried across a cut
// can neither score nor wake the newly arrived neighbours.
let readiness: 'title' | 'waiting' | 'moved' = 'waiting';

const wave = () => S.waves[waveIx];
const target = () => wave().targets[targetIx];

const hud = playHud(pause), sound = soundtrack(import.meta.env.BASE_URL);

// ---------- waves ----------
function startWave(ix: number) {
  waveIx = ix;
  targetIx = 0;
  const w = wave();
  waveStart = { time: stats.time, woke: stats.woke };
  burst(t(`monster.${w.id}`), t(`monster.${w.id}.sub`), true);
  stage.clap();
  nextTarget();
}

function light(on: boolean) {
  stage.lampOn = on;
  stage.houseLights = on ? 0.2 : 0.55;
  stage.moon = on ? 0.6 : 1;
}

function nextTarget() {
  const tg = target();
  S.residents.forEach((_, i) => stage.setHome(i, tg.windows.some(w => homeIndex(w) === i)));
  windows.setTarget(tg);
  noise = newNoise(tg);
  idle = 0;
  guide = '';
  scare = attempt = 0;
  advice = '';
  now = read(pair, tg);
  readiness = $('burst').hidden ? 'waiting' : 'title';
  phase = tg.blind ? 'blind' : 'live';
  light(!tg.blind);
}

function scared() {
  stats.scared++;
  if (target().blind && attempt === 1) stats.first++;
  for (const w of target().windows) stage.scare(homeIndex(w));
  if (!target().blind) recordTake(run, wave(), targetIx, pair, now, 1, '');
  if (targetIx + 1 === wave().targets.length) {
    book.record({ run, shot: `monster-${wave().id}`, kind: 'got-shot', objectives: ['L04'],
      data: { woke: stats.woke - waveStart.woke, seconds: Math.floor(stats.time) - Math.floor(waveStart.time) } });
    waveStart = { time: stats.time, woke: stats.woke };
  }
  phase = 'cheer';
  cheerT = 0;
  hands.clear();
  checkpoint();
}

function cheer(dt: number) {
  cheerT += dt;
  const from = target().catX, to = wave().targets[targetIx + 1]?.catX;
  if (from !== undefined && to !== undefined) windows.cat.hop(from, to, cheerT);
  if (cheerT < 1.05) return;
  if (targetIx + 1 < wave().targets.length) { targetIx++; return nextTarget(); }
  if (waveIx + 1 < S.waves.length) return startWave(waveIx + 1);
  wrap();
}

/** Freeze the submitted pose. No more input or easing while the light reveals it. */
function action() {
  if (paused || phase !== 'blind' || readiness !== 'moved') return;
  Object.assign(pair, want);
  phase = 'shot';
  shotT = 0;
  advice = '';
  stats.shots++;
  attempt++;
  now = read(pair, target());
  recordTake(run, wave(), targetIx, pair, now, attempt, now.clean ? '' : hint(pair, target()));
  checkpoint();
  hands.clear();
  stage.clap();
  light(true);
}

function runShot(dt: number) {
  shotT += dt;
  if (!advice && shotT >= 0.8) {
    if (now.clean) return scared();
    advice = hint(pair, target());
    checkpoint();
  }
  if (shotT >= 3) {
    phase = 'blind';
    readiness = 'waiting';
    light(false);
  }
}

// ---------- every frame ----------
function live(dt: number) {
  const tg = target();
  if (readiness !== 'moved') return;
  if (stir(noise, now, dt)) { stats.woke++; scare = 0; checkpoint(); }
  // Let the hand settle before suggesting a single correction. Do not
  // search the lamp track on every animation frame or in the dark.
  idle += dt;
  const danger = now.cat || now.sleepers.some(s => s >= WAKE);
  if (tg.band && !now.clean && idle >= (danger ? 0.09 : 4) && !guide) guide = hint(pair, tg);
  scare = clamp(scare + (now.clean ? dt / HOLD.scare : -dt / HOLD.scare * 2), 0, 1);
  if (scare >= 1) scared();
}

function caption(): string {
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
  if (now.cat || now.sleepers.some(s => s >= WAKE)) return '';
  if (target().band && !now.inBand) return t('monster.cap.height');
  if (waveIx === 0 && targetIx === 0 && (!moved.lamp || !moved.duck)) return t('monster.cap.start');
  return t(`monster.cap.${wave().id}`);
}

// Use the existing title's lifetime. The first real move can dismiss it early.
// Both input methods update the same desired position, even on the first frame.
function move(hand: Hand, value: number) {
  const axis = hand === 'lamp' ? 'lampZ' : 'duckX';
  const next = clamp(value, S[hand].min, S[hand].max);
  if (Math.abs(next - want[axis]) < 1e-6) return;
  idle = 0;
  guide = '';
  moved[hand] += Math.abs(next - want[axis]);
  want[axis] = next;
  if (readiness === 'title') $('burst').hidden = true;
  advice = '';
  readiness = 'moved';
}

const keys = new Set<string>();
let last = performance.now();
function frame(time: number) {
  const elapsed = paused || document.hidden ? 0 : Math.max(0, time - last) / 1000;
  const dt = Math.min(0.05, elapsed);
  last = time;

  // Keys: W/S or up/down for the lamp, left/right or A/D for the duck.
  if (phase === 'live' || phase === 'blind') {
    const lamp = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
    const duck = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    if (lamp) move('lamp', want.lampZ + lamp * 34 * dt);
    if (duck) move('duck', want.duckX + duck * 20 * dt);
  }
  // The toys follow the pointer closely, with just enough weight to feel like toys.
  const f = 1 - Math.exp(-dt * 22);
  pair.lampZ += (want.lampZ - pair.lampZ) * f;
  pair.duckX += (want.duckX - pair.duckX) * f;
  stage.lampZ = pair.lampZ;
  stage.duckX = stage.markX = pair.duckX;

  const playing = phase === 'live' || phase === 'blind' || phase === 'shot' || phase === 'cheer';
  if (playing) now = read(pair, target());
  if (readiness === 'title' && $('burst').hidden) readiness = 'waiting';
  if (readiness !== 'title' && (phase === 'live' || phase === 'blind')) stats.time += elapsed;
  if (readiness !== 'title' && phase === 'live') live(dt);
  if (phase === 'shot') runShot(dt);
  if (phase === 'cheer') cheer(dt);
  stage.catSulking = phase === 'live' && readiness === 'moved' && now.cat;
  stage.movable = { lamp: phase === 'live' && moved.lamp < 3, mark: phase === 'live' && moved.duck < 3 };
  stage.clapperReady = phase === 'blind' && readiness === 'moved';
  stage.clapper.visible = phase === 'blind' || phase === 'shot';

  sound.mute(!soundOn || paused);
  sound.update(dt, { phase, waveIx, noise, stats, advice, grips, scale: now.eye.scale,
    hopping: wave().targets[targetIx + 1]?.catX !== undefined });
  windows.update(pair, now, stage.lampOn && playing, scare, noise.beds, noise.cat, time);
  tickBurst(dt);
  hud.update(playing, paused, waveIx, stats.scared, caption());
  stage.update(dt);
  requestAnimationFrame(frame);
}

// ---------- input: one or two pointers ----------
const canvas = stage.renderer.domElement;
const hands = new Map<number, { what: Hand; dx: number; dy: number }>();
const lampAt = (z: number) => stage.toClient(S.lamp.x, gripHeight.lamp, z + lampBack);
const duckAt = (x: number) => stage.toClient(x, gripHeight.duck, S.duck.z);
const grip = (h: Hand) => h === 'lamp' ? lampAt(pair.lampZ) : duckAt(pair.duckX);
canvas.addEventListener('pointerdown', e => {
  $('pop').hidden = true;
  if (paused) return;
  if (phase !== 'live' && phase !== 'blind') return;
  if (phase === 'blind' && stage.pick(e.clientX, e.clientY) === 'clapper') return action();
  // A finger takes whichever toy is nearer and still free.
  const held = new Set([...hands.values()].map(h => h.what));
  const free = (['lamp', 'duck'] as Hand[]).filter(h => !held.has(h)).sort((a, b) => Math.hypot(grip(a).x - e.clientX, grip(a).y - e.clientY) - Math.hypot(grip(b).x - e.clientX, grip(b).y - e.clientY));
  const what = free[0];
  if (!what) return;
  // A finger stays the same number of screen pixels off the grip as the toy recedes.
  const p = grip(what);
  canvas.setPointerCapture(e.pointerId);
  grips++;
  hands.set(e.pointerId, { what, dx: p.x - e.clientX, dy: p.y - e.clientY });
});
canvas.addEventListener('pointermove', e => {
  const h = hands.get(e.pointerId);
  if (!h || paused || (phase !== 'live' && phase !== 'blind')) return;
  const p = stage.tablePoint(e.clientX + h.dx, e.clientY + h.dy, gripHeight[h.what]);
  if (!p) return;
  move(h.what, h.what === 'lamp' ? p.z - lampBack : p.x);
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, e => { if (hands.delete(e.pointerId)) checkpoint(); });
window.addEventListener('keydown', e => {
  if (e.code === 'Escape' && (phase === 'live' || phase === 'blind')) return pause(!paused);
  if (paused) return;
  if (e.code === 'Space' || e.code === 'Enter') { if (phase === 'blind') { e.preventDefault(); action(); } return; }
  keys.add(e.code);
});
window.addEventListener('keyup', e => { if (keys.delete(e.code)) checkpoint(); });
window.addEventListener('blur', () => keys.clear());
window.addEventListener('pagehide', checkpoint);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['live', 'blind', 'shot', 'cheer'].includes(phase)) pause(true);
});
function pause(on: boolean) {
  paused = on;
  sound.mute(!soundOn || on);
  last = performance.now();
  if (on) checkpoint();
  keys.clear();
  hands.clear();
  hud.paused(on);
}

// ---------- cards and the on-device checkpoint ----------
function checkpoint() {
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
  Object.assign(stats, saved?.stats ?? freshStats());
  Object.assign(want, saved?.pair ?? { lampZ: 94, duckX: -24 });
  Object.assign(pair, want);
  moved.lamp = moved.duck = 0;
  if (!saved) { startWave(0); return checkpoint(); }
  const cursor = nextUp(stats.scared);
  waveIx = cursor?.wave ?? S.waves.length - 1;
  targetIx = cursor?.target ?? wave().targets.length - 1;
  if (!cursor) { waveStart = saved.waveStart; return wrap(false); }
  if (!targetIx) startWave(waveIx); else nextTarget();
  waveStart = saved.waveStart;
  [...noise.beds, noise.cat].forEach((m, i) => { m.woken = saved.woken[i] ?? false; });
  attempt = saved.attempt;
  advice = saved.advice;
  if (saved.pending) { phase = 'shot'; shotT = 0; light(true); }
}

function wrap(celebrate = true) {
  phase = 'wrap';
  stage.lampOn = false;
  stage.houseLights = 1;
  stage.moon = 0;
  S.residents.forEach((_, i) => stage.setHome(i, false));
  windows.setTarget();
  if (celebrate) stage.celebrate();
  checkpoint();
  wrapCard(run, stats, begin, () => ask(stats.asked));
}

/** Reporters ask their questions after the last wave. */
function ask(n: number) {
  phase = 'quiz';
  const q = nextQuestion((['play', 'dark', 'cat'] as const)[n]);
  answer = pressCard(q, {
    answered: (right, chose) => { stats.asked++; if (right) stats.right++; book.record({ run, shot: 'monster-press', kind: 'quiz', objectives: q.objectives, data: { question: q.id, right, chose } }); checkpoint(); },
    next: () => (n < 2 ? ask(n + 1) : wrap()),
  });
}

// Hooks for the automated playthrough; harmless in play.
Object.assign(window, {
  __omt: {
    get activeSounds() { return sound.active; },
    get phase() { return phase; },
    get wave() { return wave().id; },
    get target() { return target(); },
    get catX() { return windows.cat.x; },
    get advice() { return phase === 'live' ? guide : advice; },
    get lampOn() { return stage.lampOn; },
    get pair() { return { ...pair }; },
    get reading() { return now; },
    get scare() { return scare; },
    get stats() { return { ...stats }; },
    get saved() { return book.checkpoint; },
    get answer() { return centre(target()); },
    get quizAnswer() { return answer; },
    get fitted() { return stage.fitted; },
    get art() { return { ready: stage.artReady, loaded: [...stage.artLoaded] }; },
    get handles() { return { lamp: grip('lamp'), duck: grip('duck') }; },
    get targetHomes() { return target().windows.map(g => ({ spot: stage.residentSpots[homeIndex(g)], window: winCentre(g) })); },
    show(w: number, n: number, p?: Pair) {
      startWave(w);
      targetIx = n;
      if (p) { Object.assign(want, p); Object.assign(pair, p); }
      nextTarget();
    },
    get clapper() { return stage.toClient(clapper.x, 7 * clapper.ready, clapper.z); },
    get framing() {
      return {
        wallWidth: stage.toClient(S.wall.x1, 0, 0).x - stage.toClient(S.wall.x0, 0, 0).x,
        grips: [lampAt(S.lamp.min), lampAt(S.lamp.max), duckAt(S.duck.min), duckAt(S.duck.max), this.clapper],
      };
    },
    lampAt, duckAt,
  },
});

chrome(save, 'monster.name', () => {
  hud.label();
  stage.setTake(1);
  if (phase === 'intro') intro();
  if (phase === 'wrap') wrap(false);
});
hud.label();
intro();
requestAnimationFrame(frame);
