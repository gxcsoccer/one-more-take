/**
 * "Shadow Monster" — the two-player prototype, on Scene 02's set.
 *
 * Nothing is set up and then watched. One player holds the lamp, the other the duck, and the
 * shadow on the building answers at once. It scares the neighbour in the glowing window; it must
 * not rest on a sleeper or on the cat. In the last wave the lamp is off: the two agree where to
 * stand, call ACTION, and the lamp shows whether they were right.
 */
import * as THREE from 'three';
import { answers, duo as S, HOLD, homeIndex, project, read, SCARE, WAKE, winCentre, type Pair, type Reading, type Wave, type Win } from './game/duo';
import { CAT } from './game/scene02';
import { canvasTexture, Stage } from './game/stage';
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
const W = S.wall;
// The key frames' camera: almost square-on to the building, which fills most of the picture, and
// high enough that the duck and the lamp sit on the table below it instead of in front of it.
const stage = new Stage($('stage'), S, {
  id: '02',
  night: true,
  clapper: { x: -47, z: 66, turn: 0.5, rest: 0.55, ready: 1.35 },
  frame: {
    wide: [[W.x0 - 7, 0, 0], [W.x0 - 7, W.height + 5, -5], [W.x1 + 7, W.height + 5, -5], [W.x1 + 7, 0, 0], [S.lamp.x - 9, 0, S.lamp.max + 11], [S.lamp.x + 9, 0, S.lamp.max + 11], [-58, 0, 76]],
    wideLook: [0, 20, 22], dir: [-13, 74, 160], low: -0.95, high: 0.76,
    film: [[W.x0 - 5, -1, 0], [W.x1 + 3, -1, 0], [W.x0 - 5, W.height + 4, 0], [W.x1 + 3, W.height + 4, 0]], look: [2, 25, 0], height: 50,
  },
});
void stage.loadArt(import.meta.env.BASE_URL);
stage.showMark = false;
stage.moon = 0.6;

let phase: Phase = 'intro';
let waveIx = 0, targetIx = 0;
/** Where the players' hands want things, and where the toys have got to. */
const want: Pair = { lampZ: 94, duckX: -24 }, pair: Pair = { ...want };
let scare = 0;
let sleep: { meter: number; calm: number }[] = [];
const catMeter = { meter: 0, calm: 0 };
let now: Reading = { target: 0, sleepers: [], cat: false, clean: false };
let cheerT = 0, shotT = 0, shotJudged = false, shotHit = false;
const stats = { scared: 0, woke: 0, time: 0, shots: 0, right: 0, asked: 0 };
const moved = { lamp: 0, duck: 0 };
let duckSpeed = 0;
let answer = -1;
let paused = false;

const wave = (): Wave => S.waves[waveIx];
const target = (): Win => wave().targets[targetIx];
const total = S.waves.reduce((n, w) => n + w.targets.length, 0);

// ---------- things added to the set ----------
/** Windows stand this far out from the wall: in front of the glazing bars, behind the neighbour. */
const PANE_Z = 0.72;
const basic = (map: THREE.Texture | null, color = 0xffffff) => new THREE.MeshBasicMaterial({ map, color, transparent: true, toneMapped: false });

/** The one lit window: a warm room, open curtains, and a frame that brightens as the scare builds. */
const glow = new THREE.Group();
const frameMat = new THREE.MeshBasicMaterial({ color: 0xffb648, toneMapped: false });
const curtains = canvasTexture(280, 320, k => {
  const fold = (x0: number, x1: number, dir: number) => {
    const g = k.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, i % 2 ? '#e8543a' : '#a92f22');
    k.fillStyle = g;
    k.beginPath(); k.moveTo(x0, 0); k.lineTo(x1, 0); k.quadraticCurveTo(x1 - dir * 34, 150, x0 + dir * 26, 320); k.lineTo(x0, 320); k.fill();
  };
  fold(0, 96, 1); fold(280, 184, -1);
  k.fillStyle = '#8a2419'; k.fillRect(0, 0, 280, 20);
  k.fillStyle = '#f0c46a'; k.fillRect(0, 18, 280, 5);
});
{
  const G = S.windows;
  const room = new THREE.Mesh(new THREE.PlaneGeometry(G.w, G.h), basic(canvasTexture(64, 64, k => {
    const g = k.createRadialGradient(32, 40, 4, 32, 36, 46);
    g.addColorStop(0, '#ffe7a6'); g.addColorStop(1, '#f39a2e');
    k.fillStyle = g; k.fillRect(0, 0, 64, 64);
  })));
  const drape = new THREE.Mesh(new THREE.PlaneGeometry(G.w, G.h), basic(curtains));
  drape.name = 'curtains';
  drape.position.z = 0.3;
  glow.add(room, drape);
  for (const [w, h, x, y] of [[G.w + 1.5, 0.45, 0, G.h / 2 + 0.5], [G.w + 1.5, 0.45, 0, -G.h / 2 - 0.5], [0.45, G.h + 1.5, G.w / 2 + 0.5, 0], [0.45, G.h + 1.5, -G.w / 2 - 0.5, 0]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), frameMat);
    bar.position.set(x, y, 0.1);
    glow.add(bar);
  }
  // Light spilling out of the room on to the wall around the window.
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(G.w * 3.4, G.h * 3.2), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    map: canvasTexture(128, 128, k => { const g = k.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,170,70,.55)'); g.addColorStop(1, 'rgba(255,170,70,0)'); k.fillStyle = g; k.fillRect(0, 0, 128, 128); }),
  }));
  spill.name = 'spill';
  spill.position.z = -0.38;
  glow.add(spill);
  glow.visible = false;
  stage.scene.add(glow);
}

/** A neighbour asleep in bed, and the same neighbour sat up and cross. Stand-ins until the art is drawn. */
const bedroom = (awake: boolean) => canvasTexture(280, 320, k => {
  const g = k.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, awake ? '#5b6fa8' : '#1f3566'); g.addColorStop(1, awake ? '#3d4f86' : '#16264d');
  k.fillStyle = g; k.fillRect(0, 0, 280, 320);
  const y = awake ? 150 : 206, x = awake ? 140 : 104;
  if (!awake) { k.fillStyle = '#dfe6f5'; k.beginPath(); k.ellipse(92, 232, 86, 40, -0.12, 0, 7); k.fill(); }
  k.fillStyle = '#f0c8a0'; k.beginPath(); k.arc(x, y, 50, 0, 7); k.fill();
  k.fillStyle = '#5a3a26'; k.beginPath(); k.arc(x, y - 8, 52, Math.PI * 1.02, Math.PI * 1.98); k.quadraticCurveTo(x, y - 34, x - 52, y - 6); k.fill();
  k.strokeStyle = '#3a2418'; k.lineWidth = 6; k.lineCap = 'round';
  if (awake) {
    for (const d of [-1, 1]) {
      k.fillStyle = '#fff'; k.beginPath(); k.arc(x + d * 19, y + 4, 11, 0, 7); k.fill();
      k.fillStyle = '#2a1a10'; k.beginPath(); k.arc(x + d * 19, y + 5, 5, 0, 7); k.fill();
      k.beginPath(); k.moveTo(x + d * 32, y - 20); k.lineTo(x + d * 8, y - 10); k.stroke();
    }
    k.beginPath(); k.arc(x, y + 36, 12, Math.PI * 1.15, Math.PI * 1.85); k.stroke();
    k.fillStyle = '#ffd76b'; k.font = '900 84px system-ui, sans-serif'; k.fillText('!', 222, 96);
  } else {
    k.beginPath(); k.arc(x + 14, y + 2, 12, 0.15, Math.PI - 0.15); k.stroke();
    k.beginPath(); k.arc(x + 20, y + 30, 6, 0, Math.PI); k.stroke();
    k.fillStyle = '#9fd0ff'; k.font = '900 40px system-ui, sans-serif'; k.fillText('z', 150, 120);
    k.font = '900 54px system-ui, sans-serif'; k.fillText('Z', 180, 92);
    k.font = '900 70px system-ui, sans-serif'; k.fillText('Z', 218, 62);
  }
  k.fillStyle = awake ? '#5f8fe0' : '#3f6fcf';
  k.beginPath(); k.moveTo(0, awake ? 262 : 320); k.lineTo(awake ? 0 : 96, awake ? 250 : 320);
  k.bezierCurveTo(130, awake ? 215 : 190, 210, awake ? 225 : 205, 280, awake ? 238 : 214); k.lineTo(280, 320); k.lineTo(0, 320); k.fill();
  k.strokeStyle = 'rgba(255,255,255,.22)'; k.lineWidth = 5;
  k.beginPath(); k.moveTo(150, 250); k.quadraticCurveTo(210, 238, 270, 258); k.stroke();
});
const beds = { asleep: bedroom(false), awake: bedroom(true) };

/** Four dots on a sill that fill as a sleeper stirs. Empty, nobody is being disturbed. */
function dots(x: number, y: number, z: number) {
  const group = new THREE.Group(), cold = new THREE.Color(0x44566a), hot = [0xffc24a, 0xffa13c, 0xff7a3a, 0xff4a3a].map(c => new THREE.Color(c));
  const marks = hot.map((_, i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), new THREE.MeshBasicMaterial({ color: cold, toneMapped: false }));
    m.position.x = (i - 1.5) * 1.62;
    group.add(m);
    return m;
  });
  group.position.set(x, y, z);
  stage.scene.add(group);
  return {
    group,
    set(p: number) {
      marks.forEach((m, i) => {
        const f = clamp(p * 4 - i, 0, 1);
        m.material.color.copy(cold).lerp(hot[i], f);
        m.scale.setScalar(1 + 0.25 * Math.sin(f * Math.PI));
      });
    },
  };
}
type Dots = ReturnType<typeof dots>;
let rooms: { pane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; dots: Dots; x: number }[] = [];
const catDots = dots(CAT.seat.x, CAT.seat.y - 1.5, 5.6);
catDots.group.visible = false;

/** The shadow's eye: it is a monster, after all. It sits where the duck's own eye falls on the wall. */
const eye = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, toneMapped: false, opacity: 0,
  map: canvasTexture(128, 128, k => {
    k.fillStyle = '#fff3c4'; k.beginPath(); k.moveTo(8, 70); k.quadraticCurveTo(64, 4, 120, 56); k.quadraticCurveTo(64, 112, 8, 70); k.fill();
    k.fillStyle = '#1a1206'; k.beginPath(); k.ellipse(70, 62, 13, 24, 0, 0, Math.PI * 2); k.fill();
  }),
}));
eye.renderOrder = 3;
stage.scene.add(eye);
let eyeOpen = 0, blink = 3;

// ---------- things drawn over the picture ----------
const hud = $('hud');
const make = (cls: string, parent: HTMLElement = hud) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
const pips = make('duo-pips'), count = make('duo-count');
const tags: Record<Hand, HTMLElement> = { lamp: make('duo-tag', document.body), duck: make('duo-tag', document.body) };
const pauseBtn = document.createElement('button');
pauseBtn.className = 'duo-pause';
hud.appendChild(pauseBtn);
const resumeBtn = document.createElement('button');
resumeBtn.className = 'duo-resume';
resumeBtn.textContent = '▶';
resumeBtn.hidden = true;
hud.appendChild(resumeBtn);

function place(el: HTMLElement, x: number, y: number, z: number, size?: number) {
  const c = stage.toClient(x, y, z);
  if (size !== undefined) el.style.width = el.style.height = `${size}px`;
  el.style.transform = `translate(${c.x}px, ${c.y}px) translate(-50%, -50%)`;
}
function pop(text: string, x: number, y: number, z: number, cls = '') {
  const el = make(`duo-pop ${cls}`, document.body), c = stage.toClient(x, y, z);
  el.textContent = text;
  el.style.left = `${c.x}px`; el.style.top = `${c.y}px`;
  setTimeout(() => el.remove(), 1300);
}

// ---------- waves ----------
function startWave(ix: number) {
  waveIx = ix;
  targetIx = 0;
  const w = wave();
  S.residents.forEach((_, i) => stage.setHome(i, false));
  for (const r of rooms) stage.scene.remove(r.pane, r.dots.group);
  rooms = w.sleepers.map(s => {
    const c = winCentre(s), pane = new THREE.Mesh(new THREE.PlaneGeometry(S.windows.w, S.windows.h), basic(beds.asleep));
    pane.position.set(c.x, c.y, PANE_Z);
    stage.scene.add(pane);
    return { pane, dots: dots(c.x, c.y - S.windows.h / 2 - 1.75, 0.5), x: c.x };
  });
  catDots.group.visible = w.cat;
  sleep = w.sleepers.map(() => ({ meter: 0, calm: 0 }));
  Object.assign(catMeter, { meter: 0, calm: 0 });
  stage.catVisible = w.cat;
  stage.drawChalk({ x0: S.wall.x0, y0: 0, cols: 1, rows: 1, cell: 1 }, null, null);
  burst(t(`duo.${w.id}`), t(`duo.${w.id}.sub`), true);
  sfx.clap();
  stage.clap();
  nextTarget();
}

function nextTarget() {
  const w = wave(), tg = target(), c = winCentre(tg);
  stage.setHome(homeIndex(tg), true);
  glow.position.set(c.x, c.y, PANE_Z);
  glow.visible = true;
  scare = 0;
  phase = w.blind ? 'blind' : 'live';
  stage.lampOn = !w.blind;
  stage.houseLights = w.blind ? 0.55 : 0.2;
  stage.moon = w.blind ? 1 : 0.6;
  stage.setTake(stats.scared + 1);
}

function scared() {
  const tg = target(), c = winCentre(tg), k = project(pair, { x: 0, y: 8, z: 0 }).scale;
  stats.scared++;
  stage.scare(homeIndex(tg));
  stage.roar();
  sfx.roar(k);
  sfx.eek();
  pop(t('duo.eek'), c.x, c.y + 7, 1);
  glow.visible = false;
  phase = 'cheer';
  cheerT = 0;
  record({ level: S.id, shot: `duo-${wave().id}`, kind: 'take', objectives: wave().blind ? ['L04', 'L05', 'I04'] : ['L03', 'L04'], data: { lampToDuck: Math.round(pair.lampZ - S.duck.z), duckX: Math.round(pair.duckX), storey: tg[1], blind: wave().blind, twoHands: true } });
}

function afterCheer() {
  stage.setHome(homeIndex(target()), false);
  if (++targetIx < wave().targets.length) return nextTarget();
  record({ level: S.id, shot: `duo-${wave().id}`, kind: 'got-shot', objectives: ['L04'], data: { woke: stats.woke, seconds: Math.round(stats.time) } });
  if (waveIx + 1 < S.waves.length) return startWave(waveIx + 1);
  wrap();
}

/** The last wave: the lamp comes on only when the players say they are ready. */
function action() {
  if (phase !== 'blind') return;
  phase = 'shot';
  shotT = 0;
  shotJudged = false;
  stats.shots++;
  hands.clear();
  stage.clap();
  sfx.clap();
  stage.lampOn = true;
  stage.houseLights = 0.2;
  stage.moon = 0.6;
}

function runShot(dt: number) {
  shotT += dt;
  if (!shotJudged && shotT > 0.8) {
    shotJudged = true;
    shotHit = now.clean;
    if (shotHit) return scared();
    burst(t('duo.miss'), t(now.target >= SCARE ? 'duo.miss.woke' : pair.lampZ > mid().lampZ + 4 ? 'duo.miss.small' : pair.lampZ < mid().lampZ - 4 ? 'duo.miss.big' : 'duo.miss.side'), false);
    sfx.sulk();
  }
  if (shotJudged && !shotHit && shotT > 3) { phase = 'blind'; stage.lampOn = false; stage.houseLights = 0.55; stage.moon = 1; }
}

/** A place in the middle of everything that works, for the hint after a miss and for tests. */
function mid(w: Wave = wave(), tg: Win = target()): Pair {
  const a = answers(w, tg, 2), has = new Set(a.map(p => `${p.lampZ}:${p.duckX}`));
  // The answer with the most answers around it: the one furthest from any edge.
  const room = (p: Pair) => { let n = 0; for (let dz = -8; dz <= 8; dz += 2) for (let dx = -4; dx <= 4; dx += 2) if (has.has(`${p.lampZ + dz}:${p.duckX + dx}`)) n++; return n; };
  return a.reduce((best, p) => (room(p) > room(best) ? p : best), a[0]);
}

// ---------- every frame ----------
function live(dt: number) {
  const w = wave();
  stats.time += dt;
  // A sleeper stirs while the shadow rests on them, and settles when it moves on.
  const stir = (m: { meter: number; calm: number }, on: boolean, hold: number, woke: () => void) => {
    m.calm = Math.max(0, m.calm - dt);
    if (m.calm > 0) { m.meter = 0; return; }
    m.meter = clamp(m.meter + (on ? dt / hold : -dt / hold * 1.6), 0, 1);
    if (m.meter >= 1) { m.meter = 0; m.calm = 2.4; stats.woke++; scare = 0; sfx.sulk(); woke(); }
  };
  w.sleepers.forEach((s, i) => stir(sleep[i], now.sleepers[i] >= WAKE, HOLD.wake, () => { const c = winCentre(s); pop(t('duo.woke'), c.x, c.y + 7, 1, 'bad'); }));
  if (w.cat) stir(catMeter, now.cat, HOLD.wake * 0.8, () => pop(t('duo.hiss'), CAT.seat.x, CAT.seat.y + 11, CAT.seat.z, 'bad'));
  scare = clamp(scare + (now.clean ? dt / HOLD.scare : -dt / HOLD.scare * 2), 0, 1);
  if (scare >= 1) scared();
}

function caption(): string {
  if (phase === 'blind') return rich('duo.cap.blind');
  if (phase === 'shot' || phase === 'cheer') return '';
  if (phase !== 'live') return '';
  if (now.cat) return rich('duo.warn.cat');
  if (now.sleepers.some(s => s >= WAKE)) return rich('duo.warn.sleeper');
  if (!moved.lamp || !moved.duck) return rich('duo.cap.start');
  return rich(`duo.cap.${wave().id}`);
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
    if (lamp) { want.lampZ = clamp(want.lampZ + lamp * 34 * dt, S.lamp.min, S.lamp.max); moved.lamp += dt * 34; }
    if (duck) { want.duckX = clamp(want.duckX + duck * 20 * dt, S.duck.min, S.duck.max); moved.duck += dt * 20; }
  }
  // The toys follow the hands closely, with just enough weight to feel like toys.
  const f = 1 - Math.exp(-dt * 22), before = pair.duckX;
  pair.lampZ += (want.lampZ - pair.lampZ) * f;
  pair.duckX += (want.duckX - pair.duckX) * f;
  duckSpeed += (Math.abs(pair.duckX - before) / Math.max(dt, 1e-3) - duckSpeed) * Math.min(1, dt * 12);
  stage.lampZ = pair.lampZ;
  stage.duckX = stage.markX = pair.duckX;
  stage.walking = duckSpeed > 1.5;

  const playing = phase === 'live' || phase === 'blind' || phase === 'shot' || phase === 'cheer';
  if (playing) now = read(pair, wave(), target());
  if (phase === 'live') live(dt);
  if (phase === 'blind') stats.time += dt;
  if (phase === 'shot') runShot(dt);
  if (phase === 'cheer' && (cheerT += dt) > 1.15) afterCheer();
  stage.catSulking = playing && stage.lampOn && now.cat;
  stage.movable = { lamp: playing && phase !== 'shot' && moved.lamp < 3, mark: playing && phase !== 'shot' && moved.duck < 3 };
  stage.clapperReady = phase === 'blind';

  // The monster's eye, on the shadow of the duck's head.
  const e = project(pair, { x: 5.3, y: 13.2, z: 0 }), lit = stage.lampOn && playing ? 1 : 0;
  blink -= dt;
  if (blink < -0.12) blink = 2 + Math.random() * 3;
  eyeOpen += ((blink < 0 ? 0.1 : 1) - eyeOpen) * Math.min(1, dt * 30);
  eye.position.set(e.x, e.y, 0.62);
  eye.scale.set(e.scale * (1.5 + scare * 0.6), e.scale * (1.5 + scare * 0.6) * eyeOpen, 1);
  const em = eye.material as THREE.MeshBasicMaterial;
  em.opacity += (lit * (e.x > S.wall.x0 && e.x < S.wall.x1 && e.y < S.wall.height ? 0.92 : 0) - em.opacity) * Math.min(1, dt * 8);
  em.color.setRGB(1, 1 - scare * 0.45, 1 - scare * 0.7);

  // The lit window, the sleepers' rooms and the dots on their sills.
  const pulse = 0.5 + 0.5 * Math.sin(time / 190);
  frameMat.color.setRGB(1, 0.71 + 0.2 * scare, 0.28 + 0.5 * scare).multiplyScalar(0.8 + 0.2 * pulse + 0.5 * scare);
  (glow.getObjectByName('spill') as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>).material.opacity = 0.55 + 0.15 * pulse + 0.3 * scare;
  wave().sleepers.forEach((_, i) => {
    const r = rooms[i], m = sleep[i];
    if (!r || !m) return;
    const up = m.calm > 0;
    if (r.pane.material.map !== (up ? beds.awake : beds.asleep)) { r.pane.material.map = up ? beds.awake : beds.asleep; r.pane.material.needsUpdate = true; }
    r.dots.set(up ? 1 : m.meter);
    // A stirring sleeper shifts in bed.
    r.pane.position.x = r.x + (m.meter > 0.05 && !up ? Math.sin(time / 28) * 0.12 * m.meter : 0);
  });
  catDots.set(catMeter.calm > 0 ? 1 : catMeter.meter);
  for (const h of ['lamp', 'duck'] as Hand[]) {
    const show = playing && moved[h] < 3;
    tags[h].hidden = !show;
    if (show) h === 'lamp' ? place(tags.lamp, S.lamp.x, 17, pair.lampZ + 3) : place(tags.duck, pair.duckX, 25, S.duck.z);
  }
  document.body.classList.toggle('duo-live', playing && !paused);
  pips.hidden = count.hidden = pauseBtn.hidden = !playing;
  if (playing) {
    setHTML(pips, S.waves.map((_, i) => `<i class="${i <= waveIx ? 'on' : ''}"></i>`).join(''));
    setHTML(count, `${Math.min(total, stats.scared + (phase === 'cheer' ? 0 : 1))}/${total}`);
  }

  tickBurst(dt);
  setHTML($('caption'), caption());
  stage.update(dt);
  requestAnimationFrame(frame);
}

// ---------- input: two hands at once ----------
const canvas = stage.renderer.domElement;
const hands = new Map<number, { what: Hand; offset: number }>();
const grip = (h: Hand) => (h === 'lamp' ? stage.toClient(S.lamp.x, 5, pair.lampZ + 3) : stage.toClient(pair.duckX, 7, S.duck.z));
window.addEventListener('pointerdown', unlock, { capture: true });
canvas.addEventListener('pointerdown', e => {
  $('pop').hidden = true;
  if (paused) return;
  if (phase !== 'live' && phase !== 'blind') return;
  if (phase === 'blind' && stage.pick(e.clientX, e.clientY) === 'clapper') return action();
  // A finger takes whichever toy is nearer and not already in the other hand.
  const held = new Set([...hands.values()].map(h => h.what));
  const free = (['lamp', 'duck'] as Hand[]).filter(h => !held.has(h)).sort((a, b) => Math.hypot(grip(a).x - e.clientX, grip(a).y - e.clientY) - Math.hypot(grip(b).x - e.clientX, grip(b).y - e.clientY));
  const p = stage.tablePoint(e.clientX, e.clientY);
  if (!free.length || !p) return;
  canvas.setPointerCapture(e.pointerId);
  hands.set(e.pointerId, { what: free[0], offset: free[0] === 'lamp' ? want.lampZ - p.z : want.duckX - p.x });
  sfx.tick();
});
canvas.addEventListener('pointermove', e => {
  const h = hands.get(e.pointerId);
  if (!h || paused || (phase !== 'live' && phase !== 'blind')) return;
  const p = stage.tablePoint(e.clientX, e.clientY);
  if (!p) return;
  if (h.what === 'lamp') { const z = clamp(p.z + h.offset, S.lamp.min, S.lamp.max); moved.lamp += Math.abs(z - want.lampZ); want.lampZ = z; }
  else { const x = clamp(p.x + h.offset, S.duck.min, S.duck.max); moved.duck += Math.abs(x - want.duckX); want.duckX = x; }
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
  document.body.classList.toggle('duo-paused', on);
}
pauseBtn.onclick = () => pause(true);
resumeBtn.onclick = () => pause(false);

// ---------- cards ----------
function intro() {
  phase = 'intro';
  const el = card(`<h1>${t('duo.h')}</h1><p>${rich('duo.p')}</p><div class="duo-roles"><div><b>🔦</b>${t('duo.role.lamp')}</div><div><b>🦆</b>${t('duo.role.duck')}</div></div><button class="big" id="go">${t('go')}</button>`);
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
  stage.catVisible = false;
  catDots.group.visible = false;
  for (const r of rooms) r.pane.visible = r.dots.group.visible = false;
  glow.visible = false;
  stage.celebrate();
  sfx.win();
  const stars = stats.woke === 0 ? 3 : stats.woke <= 3 ? 2 : 1, blind = S.waves[S.waves.length - 1].targets.length;
  const el = card(`<h1>${t('wrap.h')} ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</h1><p>${rich('duo.wrap.p')}</p><table>
    <tr><td>${t('duo.wrap.scared')}</td><td>${stats.scared}</td></tr>
    <tr><td>${t('duo.wrap.woke')}</td><td>${stats.woke}</td></tr>
    <tr><td>${t('duo.wrap.blind')}</td><td>${blind} / ${stats.shots}</td></tr>
    <tr><td>${t('duo.wrap.time')}</td><td>${Math.floor(stats.time / 60)}:${String(Math.floor(stats.time % 60)).padStart(2, '0')}</td></tr>
    ${stats.asked ? `<tr><td>${t('duo.wrap.press')}</td><td>${stats.right} / ${stats.asked}</td></tr>` : ''}
  </table>${stats.asked ? '' : `<button class="big" id="press">${t('duo.wrap.ask')}</button>`}<button class="big ghost" id="again">${t('duo.again')}</button>`);
  el.querySelector<HTMLElement>('#again')!.onclick = () => { closeCard(); begin(); };
  const press = el.querySelector<HTMLElement>('#press');
  if (press) press.onclick = () => ask(0);
}

/** The questions come after the playing, all together, as reporters at the premiere. */
function ask(n: number) {
  phase = 'quiz';
  const q = nextQuestion((['play', 'dark', 'cat'] as const)[n]);
  answer = pressCard(q, {
    answered: (right, chose) => { stats.asked++; if (right) stats.right++; record({ level: S.id, shot: 'duo-press', kind: 'quiz', objectives: q.objectives, data: { question: q.id, right, chose } }); },
    next: () => (n < 2 ? ask(n + 1) : wrap()),
  });
}

// Hooks for the automated playthrough; harmless in play.
Object.assign(window, {
  __omt: {
    get phase() { return phase; },
    get wave() { return wave().id; },
    get target() { const g = target(); return g ? [...g] : null; },
    get pair() { return { ...pair }; },
    get reading() { return now; },
    get scare() { return scare; },
    get stats() { return { ...stats }; },
    get answer() { return mid(); },
    /** Where the shadow lies full on the wave's first sleeper. */
    get wakeSpot() { const w = wave(); return w.sleepers.length ? mid({ ...w, sleepers: [], cat: false }, w.sleepers[0]) : null; },
    get quizAnswer() { return answer; },
    get fitted() { return stage.fitted; },
    get art() { return { ready: stage.artReady, loaded: [...stage.artLoaded] }; },
    get handles() { return { lamp: grip('lamp'), duck: grip('duck') }; },
    /** Where the stage has put the neighbour for the window being aimed at, to check it against the window. */
    get targetHome() { const g = target(); return g ? { spot: stage.residentSpots[homeIndex(g)], window: winCentre(g) } : null; },
    /** Jump to a wave and a place, for pictures of the game. */
    show(w: number, n: number, p?: Pair) { startWave(w); if (n) { stage.setHome(homeIndex(target()), false); targetIx = n; nextTarget(); } if (p) { Object.assign(want, p); Object.assign(pair, p); } },
    get clapper() { return stage.toClient(-47, 7, 66); },
    lampAt: (z: number) => stage.toClient(S.lamp.x, 5, z + 3),
    duckAt: (x: number) => stage.toClient(x, 7, S.duck.z),
  },
});

tags.lamp.textContent = t('duo.tag.lamp');
tags.duck.textContent = t('duo.tag.duck');
pauseBtn.textContent = 'Ⅱ';
document.body.classList.add('duo');
chrome(save, 'duo.scene', () => {
  tags.lamp.textContent = t('duo.tag.lamp');
  tags.duck.textContent = t('duo.tag.duck');
  if (phase === 'intro') intro();
  if (phase === 'wrap') wrap();
});
intro();
requestAnimationFrame(frame);
