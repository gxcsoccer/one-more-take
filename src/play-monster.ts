/**
 * Shadow Monster on Scene 02's set. Move the lamp and the duck to scare the
 * neighbour in the glowing window. Avoid the sleepers and the cat. In the
 * final wave, predict the shadow before tapping the clapperboard.
 */
import { monster as S, HOLD, homeIndex, read, WAKE, winCentre, type Pair } from './game/monster';
import { centre, hint } from './game/monster-aim';
import { recordTake } from './game/monster-evidence';
import { Stage } from './game/stage';
import { gripHeight, lampBack } from './game/monster-view';
import { nightSet } from './game/night-set';
import { sfx, unlock } from './game/audio';
import { record } from './evidence';
import { rich, t } from './i18n';
import { nextQuestion } from './game/questions';
import { SCENE_BEATS } from './scenes';
import { loadSave } from './save';
import { $, burst, card, chrome, clamp, closeCard, pressCard, setHTML, tickBurst } from './ui';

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
let sleep: { meter: number; calm: number }[] = [];
const catMeter = { meter: 0, calm: 0 };
let now = read(pair, S.waves[0].targets[0]);
let cheerT = 0, shotT = 0, attempt = 0, advice = '';
let waveStart = { time: 0, woke: 0 };
const stats = { scared: 0, woke: 0, time: 0, shots: 0, right: 0, asked: 0 };
const moved = { lamp: 0, duck: 0 };
let answer = -1;
let paused = false;
// The clock starts when the title clears. A pose carried across a cut
// can neither score nor wake the newly arrived neighbours.
let readiness: 'title' | 'waiting' | 'moved' = 'waiting';

const wave = () => S.waves[waveIx];
const target = () => wave().targets[targetIx];
const total = S.waves.reduce((n, w) => n + w.targets.length, 0);

// ---------- things drawn over the picture ----------
const hud = $('hud');
const make = (cls: string, parent: HTMLElement = hud) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
const pips = make('monster-pips'), count = make('monster-count');
const pauseBtn = document.createElement('button');
pauseBtn.className = 'monster-pause';
hud.appendChild(pauseBtn);
const resumeBtn = document.createElement('button');
resumeBtn.className = 'monster-resume';
resumeBtn.textContent = '▶';
resumeBtn.hidden = true;
hud.appendChild(resumeBtn);

// ---------- waves ----------
function startWave(ix: number) {
  waveIx = ix;
  targetIx = 0;
  const w = wave();
  waveStart = { time: stats.time, woke: stats.woke };
  burst(t(`monster.${w.id}`), t(`monster.${w.id}.sub`), true);
  sfx.clap();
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
  sleep = tg.sleepers.map(() => ({ meter: 0, calm: 0 }));
  Object.assign(catMeter, { meter: 0, calm: 0 });
  scare = attempt = 0;
  advice = '';
  now = read(pair, tg);
  readiness = $('burst').hidden ? 'waiting' : 'title';
  phase = tg.blind ? 'blind' : 'live';
  light(!tg.blind);
}

function scared() {
  stats.scared++;
  for (const w of target().windows) stage.scare(homeIndex(w));
  recordTake(wave(), targetIx, pair, now, attempt || 1, '');
  sfx.roar(now.eye.scale);
  sfx.eek();
  phase = 'cheer';
  cheerT = 0;
  hands.clear();
}

function cheer(dt: number) {
  cheerT += dt;
  const from = target().catX, to = wave().targets[targetIx + 1]?.catX;
  if (from !== undefined && to !== undefined) windows.cat.hop(from, to, cheerT);
  if (cheerT < 1.05) return;
  if (targetIx + 1 < wave().targets.length) { targetIx++; return nextTarget(); }
  record({ level: S.id, shot: `monster-${wave().id}`, kind: 'got-shot', objectives: ['L04'],
    data: { woke: stats.woke - waveStart.woke, seconds: Math.round(stats.time - waveStart.time) } });
  if (waveIx + 1 < S.waves.length) return startWave(waveIx + 1);
  wrap();
}

/** Freeze the submitted pose. No more input or easing while the light reveals it. */
function action() {
  if (phase !== 'blind' || readiness !== 'moved') return;
  Object.assign(pair, want);
  phase = 'shot';
  shotT = 0;
  advice = '';
  stats.shots++;
  attempt++;
  hands.clear();
  stage.clap();
  sfx.clap();
  light(true);
}

function runShot(dt: number) {
  shotT += dt;
  if (!advice && shotT >= 0.8) {
    if (now.clean) return scared();
    advice = hint(pair, target());
    recordTake(wave(), targetIx, pair, now, attempt, advice);
    sfx.sulk();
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
  stats.time += dt;
  if (readiness !== 'moved') return;
  // A sleeper stirs while the shadow rests on them, and settles when it moves on.
  const stir = (m: { meter: number; calm: number }, on: boolean, hold: number) => {
    m.calm = Math.max(0, m.calm - dt);
    if (m.calm > 0) { m.meter = 0; return; }
    m.meter = clamp(m.meter + (on ? dt / hold : -dt / hold * 1.6), 0, 1);
    if (m.meter >= 1) { m.meter = 0; m.calm = 2.4; stats.woke++; scare = 0; sfx.sulk(); }
  };
  tg.sleepers.forEach((_, i) => stir(sleep[i], now.sleepers[i] >= WAKE, HOLD.wake));
  if (tg.catX !== undefined) stir(catMeter, now.cat, HOLD.wake * 0.8);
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
  if (catMeter.calm > 1.4) return t('monster.hiss');
  if (sleep.some(s => s.calm > 1.4)) return t('monster.woke');
  if (now.cat) return t('monster.warn.cat');
  if (now.sleepers.some(s => s >= WAKE)) return t('monster.warn.sleeper');
  if (target().band && now.inBand) return t('monster.cap.aim');
  if (waveIx === 0 && targetIx === 0 && (!moved.lamp || !moved.duck)) return t('monster.cap.start');
  return t(`monster.cap.${wave().id}`);
}

// Use the existing title's lifetime. The first real move can dismiss it early.
// Both input methods update the same desired position, even on the first frame.
function move(hand: Hand, value: number) {
  const axis = hand === 'lamp' ? 'lampZ' : 'duckX';
  const next = clamp(value, S[hand].min, S[hand].max);
  if (Math.abs(next - want[axis]) < 1e-6) return;
  moved[hand] += Math.abs(next - want[axis]);
  want[axis] = next;
  if (readiness === 'title') $('burst').hidden = true;
  readiness = 'moved';
}

const keys = new Set<string>();
let last = performance.now();
function frame(time: number) {
  const dt = paused ? 0 : Math.min(0.05, (time - last) / 1000);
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
  if (readiness !== 'title' && phase === 'live') live(dt);
  if (readiness !== 'title' && phase === 'blind') stats.time += dt;
  if (phase === 'shot') runShot(dt);
  if (phase === 'cheer') cheer(dt);
  stage.catSulking = phase === 'live' && readiness === 'moved' && now.cat;
  stage.movable = { lamp: phase === 'live' && moved.lamp < 3, mark: phase === 'live' && moved.duck < 3 };
  stage.clapperReady = phase === 'blind' && readiness === 'moved';
  stage.clapper.visible = phase === 'blind' || phase === 'shot';

  windows.update(pair, now, stage.lampOn && playing, scare, sleep, catMeter, time);
  document.body.classList.toggle('monster-live', playing && !paused);
  pips.hidden = count.hidden = pauseBtn.hidden = !playing;
  if (playing) {
    setHTML(pips, S.waves.map((_, i) => `<i class="${i <= waveIx ? 'on' : ''}"></i>`).join(''));
    setHTML(count, `${stats.scared}/${total}`);
  }

  tickBurst(dt);
  setHTML($('caption'), caption());
  stage.update(dt);
  requestAnimationFrame(frame);
}

// ---------- input: one or two pointers ----------
const canvas = stage.renderer.domElement;
const hands = new Map<number, { what: Hand; dx: number; dy: number }>();
const lampAt = (z: number) => stage.toClient(S.lamp.x, gripHeight.lamp, z + lampBack);
const duckAt = (x: number) => stage.toClient(x, gripHeight.duck, S.duck.z);
const grip = (h: Hand) => h === 'lamp' ? lampAt(pair.lampZ) : duckAt(pair.duckX);
window.addEventListener('pointerdown', unlock, { capture: true });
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
  hands.set(e.pointerId, { what, dx: p.x - e.clientX, dy: p.y - e.clientY });
  sfx.tick();
});
canvas.addEventListener('pointermove', e => {
  const h = hands.get(e.pointerId);
  if (!h || paused || (phase !== 'live' && phase !== 'blind')) return;
  const p = stage.tablePoint(e.clientX + h.dx, e.clientY + h.dy, gripHeight[h.what]);
  if (!p) return;
  move(h.what, h.what === 'lamp' ? p.z - lampBack : p.x);
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, e => hands.delete(e.pointerId));
window.addEventListener('keydown', e => {
  if (e.code === 'Escape' && (phase === 'live' || phase === 'blind')) return pause(!paused);
  if (paused) return;
  if (e.code === 'Space' || e.code === 'Enter') { if (phase === 'blind') { e.preventDefault(); action(); } return; }
  keys.add(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
function pause(on: boolean) {
  paused = on;
  keys.clear();
  hands.clear();
  resumeBtn.hidden = !on;
  document.body.classList.toggle('monster-paused', on);
}
pauseBtn.onclick = () => pause(true);
resumeBtn.onclick = () => pause(false);

// ---------- cards ----------
function intro() {
  phase = 'intro';
  const el = card(`<h1>${t('monster.name')}</h1><p>${rich('monster.p')}</p><p class="monster-controls">${t('monster.controls')}</p><button class="big" id="go">${t('go')}</button>`);
  el.querySelector<HTMLElement>('#go')!.onclick = () => { closeCard(); begin(); };
}

function begin() {
  Object.assign(stats, { scared: 0, woke: 0, time: 0, shots: 0, right: 0, asked: 0 });
  Object.assign(want, { lampZ: 94, duckX: -24 });
  moved.lamp = moved.duck = 0;
  startWave(0);
}

function wrap() {
  phase = 'wrap';
  stage.lampOn = false;
  stage.houseLights = 1;
  stage.moon = 0;
  S.residents.forEach((_, i) => stage.setHome(i, false));
  windows.setTarget();
  stage.celebrate();
  sfx.win();
  const stars = stats.woke === 0 ? 3 : stats.woke <= 3 ? 2 : 1, blind = S.waves.flatMap(w => w.targets).filter(t => t.blind).length;
  const el = card(`<h1>${t('wrap.h')} ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</h1><p>${rich('monster.wrap.p')}</p><table>
    <tr><td>${t('monster.wrap.scared')}</td><td>${stats.scared}</td></tr>
    <tr><td>${t('monster.wrap.woke')}</td><td>${stats.woke}</td></tr>
    <tr><td>${t('monster.wrap.blind')}</td><td>${blind} / ${stats.shots}</td></tr>
    <tr><td>${t('monster.wrap.time')}</td><td>${Math.floor(stats.time / 60)}:${String(Math.floor(stats.time % 60)).padStart(2, '0')}</td></tr>
    ${stats.asked ? `<tr><td>${t('monster.wrap.press')}</td><td>${stats.right} / ${stats.asked}</td></tr>` : ''}
  </table>${stats.asked ? '' : `<button class="big" id="press">${t('monster.wrap.ask')}</button>`}<button class="big ghost" id="again">${t('monster.again')}</button>`);
  el.querySelector<HTMLElement>('#again')!.onclick = () => { closeCard(); begin(); };
  const press = el.querySelector<HTMLElement>('#press');
  if (press) press.onclick = () => ask(0);
}

/** Reporters ask their questions after the last wave. */
function ask(n: number) {
  phase = 'quiz';
  const q = nextQuestion((['play', 'dark', 'cat'] as const)[n]);
  answer = pressCard(q, {
    answered: (right, chose) => { stats.asked++; if (right) stats.right++; record({ level: S.id, shot: 'monster-press', kind: 'quiz', objectives: q.objectives, data: { question: q.id, right, chose } }); },
    next: () => (n < 2 ? ask(n + 1) : wrap()),
  });
}

// Hooks for the automated playthrough; harmless in play.
Object.assign(window, {
  __omt: {
    get phase() { return phase; },
    get wave() { return wave().id; },
    get target() { return target(); },
    get catX() { return windows.cat.x; },
    get advice() { return advice; },
    get lampOn() { return stage.lampOn; },
    get pair() { return { ...pair }; },
    get reading() { return now; },
    get scare() { return scare; },
    get stats() { return { ...stats }; },
    get answer() { return centre(target()); },
    /** Where the shadow lies full on the wave's first sleeper. */
    get wakeSpot() { const s = target().sleepers[0]; return s ? centre({ windows: [s], sleepers: [] }) : null; },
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

pauseBtn.textContent = 'Ⅱ';
document.body.classList.add('monster');
function labelControls() {
  pauseBtn.setAttribute('aria-label', t('monster.pause'));
  resumeBtn.setAttribute('aria-label', t('monster.resume'));
}
chrome(save, 'monster.name', () => {
  labelControls();
  stage.setTake(1);
  if (phase === 'intro') intro();
  if (phase === 'wrap') wrap();
});
labelControls();
intro();
requestAnimationFrame(frame);
