import './scene.css';
import { t } from '../../i18n';
import { $, chrome, playHud } from '../../kit/hud';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { view } from './light';
import { build } from './set';
import { Film } from './film';
import { Hands } from './hands';
import { soundtrack } from './sounds';
import { effects } from './hud';
import { darkroom } from './photo';

document.body.classList.add('cookie');
const stage = new Stage($('stage'), view);
const set = await build(stage);
const prefs = settings();
let paused = false;
const audio = soundtrack(() => prefs.sound && !paused);
let film = new Film(audio.play);
const room = darkroom(stage, set, () => film);
const overlay = effects($('hud'));
function control() {
  return new Hands(film, {
    note: (part) => void room.note(part),
    photo: () => void room.print(),
    clap: () => {
      room.reset();
      film.action();
    },
    peek: () => {
      if (room.count) room.peek();
      else {
        film.sound('wind');
        if (film.slate) film.reject(set.points().film[0], 'wait');
      }
    },
  });
}
let hands = control();
const hud = playHud([1, 2, 3], 3, pause, start);
function pause(yes: boolean) {
  hands.clear();
  paused = yes;
  hud.paused(yes);
  audio.mute();
  overlay.clear();
  label();
}
function start() {
  room.reset();
  film = new Film(audio.play);
  hands = control();
  label();
}
let current = '';
function label() {
  current = film.mode;
  document.body.classList.toggle('cookie-take', film.filming);
  const key = film.filming || film.mode === 'flash' ? 'target' : film.slate ? 'assign' : 'name';
  hud.label();
  hud.update(true, paused, 0, 0, t('cookie.' + key));
  set.camera.slate.paint(film.slate ? t('cookie.take') : '');
}
chrome(prefs, 'cookie.name', label);
label();
$('btn-sound').addEventListener('click', audio.mute);
const canvas = stage.renderer.domElement;
const pos = (event: PointerEvent) => ({ x: event.clientX, y: event.clientY });
canvas.addEventListener('pointerdown', (event) => {
  if (paused || room.open || !film.play || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  hands.down(event.pointerId, pos(event), set.points());
});
canvas.addEventListener('pointermove', (event) => {
  if (hands.hand?.id === event.pointerId) hands.move(event.pointerId, pos(event), set.points());
});
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(kind, (event) => {
    if (hands.hand?.id !== event.pointerId) return;
    const q = set.points();
    if (kind === 'pointerup') hands.move(event.pointerId, pos(event), q);
    hands.up(event.pointerId, q, kind !== 'pointerup');
  });
}
window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && !event.repeat && !room.open) pause(!paused);
});
window.addEventListener('blur', () => hands.clear());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !room.open) pause(true);
});

let last = performance.now();
function frame(now: number) {
  const dt = paused ? 0 : Math.min(0.075, Math.max(0, (now - last) * 0.001));
  last = now;
  if ((!paused && !room.open) || !stage.art.ready) {
    film.step(dt, hands.held);
    room.tick(film);
    if (current !== film.mode) label();
    set.draw(film, dt);
    stage.render(dt);
    const props = set.points();
    room.locate(film, props);
    if (!room.open) overlay.draw(film, hands, props);
    else overlay.clear();
    stage.art.ready = true;
  }
  requestAnimationFrame(frame);
}
Object.assign(window, {
  __omt: {
    id: 'cookie',
    get seconds() {
      return film.time;
    },
    get ready() {
      return stage.art.ready;
    },
    get paused() {
      return paused;
    },
    get art() {
      return { loaded: stage.art.loaded, ready: stage.art.ready };
    },
    get pixelRatio() {
      return stage.pixelRatio;
    },
    get grips() {
      return set.points();
    },
    get stage() {
      const m = film.food;
      return {
        mode: film.mode,
        lens: film.lens,
        part: m.part,
        age: film.age,
        held: hands.held,
        photos: room.count,
        canPass: m.readyToPass,
        done: m.ended,
        passed: m.onWayOut,
        flash: film.flash,
        shot: film.shot,
        proof: m.proof,
        fail: film.fault,
      };
    },
    get pose() {
      const m = film.food;
      return {
        chews: m.eaten,
        wet: m.mouth.wet,
        down: m.down,
        mixed: m.stomach.progress,
        gold: m.small?.count ?? 0,
        water: m.large?.count ?? 0,
        jam: m.hiccup,
        back: m.back,
        wetness: 1 - m.fraction,
        rock: m.lean,
        transfers: m.small?.particles.map((q) => !!q.pass) ?? [],
        photo: film.shot?.hit,
        grabbing: !!film.grab,
        cap: film.hat,
      };
    },
  },
});
requestAnimationFrame(frame);
