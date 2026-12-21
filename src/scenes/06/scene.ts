import './scene.css';
import { t } from '../../i18n';
import { $, chrome, playHud } from '../../kit/hud';
import { Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { view } from './lighting';
import { build } from './set';
import { Trick } from './rules';
import { Hands } from './hands';
import { Show } from './show';
import { effects } from './hud';
import { soundtrack } from './sounds';

const stage = new Stage($('stage'), view);
const production = await build(stage);
const waves = [{ targets: [{}] }],
  run = new Run(waves, 0.1);
const prefs = settings();
const music = soundtrack(() => prefs.sound && !run.paused);
const hud = playHud(waves, 5, pause, start);
const fx = effects($('hud'));
const canvas = stage.renderer.domElement;
const again = document.createElement('button');
again.className = 'hat-again';
again.hidden = true;
again.innerHTML =
  '<svg viewBox="0 0 56 56"><path d="M13 23a17 17 0 1 1 0 12M13 10v14h14" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
again.onclick = start;
$('hud').append(again);

let game: Trick, show: Show, hands: Hands;
function pause(on: boolean) {
  hands.clear();
  run.paused = on;
  hud.paused(on);
  music.mute();
  fx.clear();
  label();
}
function label() {
  hud.label();
  document.body.classList.toggle('hat-toy', game.toy || game.mode === 'wind');
  const completed = game.mode === 'wrap';
  again.hidden = !completed || run.paused;
  again.setAttribute('aria-label', t('again'));
  hud.update(true, run.paused, run.waveIx, game.cue + 1, t(game.toy || completed ? 'hat.name' : 'hat.trick'));
}
function start() {
  run.open(0, 0);
  game = new Trick(music.play);
  show = new Show();
  hands = new Hands(game, show, music);
  label();
}
document.body.classList.add('hat');
chrome(prefs, 'hat.name', label);
start();
$('btn-sound').addEventListener('click', music.mute);
canvas.addEventListener('pointerdown', (e) => {
  if (run.paused || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  hands.down(e.pointerId, { x: e.clientX, y: e.clientY }, production.points());
  run.move();
});
canvas.addEventListener('pointermove', (e) => {
  if (hands.active.has(e.pointerId)) hands.move(e.pointerId, { x: e.clientX, y: e.clientY }, production.points());
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
  canvas.addEventListener(event, (e) => hands.up(e.pointerId, event !== 'pointerup'));
window.addEventListener('blur', () => hands.clear());
window.addEventListener('keydown', (e) => {
  if (!e.repeat && e.code === 'Escape') pause(!run.paused);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(true);
});
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.075, Math.max(0, (now - last) / 1000));
  last = now;
  if (!run.paused) {
    const before = game.mode;
    hands.tick();
    game.step(dt, hands.held);
    if (!hands.held) run.tick(dt, game.mode === 'bow' && game.age > 0.75);
    if (before !== game.mode) label();
    const p = show.draw(game, dt, (dir) => hands.has(dir));
    production.draw(p, dt);
    stage.render(dt);
    fx.draw(game, hands, production.points());
  }
  requestAnimationFrame(frame);
}
stage.art.ready = true;
Object.assign(window, {
  __omt: {
    id: 'hat',
    get ready() {
      return stage.art.ready;
    },
    get grips() {
      return production.points();
    },
    get measure() {
      return production.machine.measure();
    },
    get pose() {
      return structuredClone(show.pose);
    },
    get stage() {
      return {
        mode: game.mode,
        cue: game.cue,
        time: game.time,
        age: game.age,
        track: [...game.track],
        lamps: game.lamps,
        misses: game.misses,
        held: hands.active.size,
        feedback: hands.feedback.map((f) => f.why),
      };
    },
    get phase() {
      return run.phase;
    },
    get paused() {
      return run.paused;
    },
    get art() {
      return { ready: stage.art.ready, loaded: [...stage.art.loaded] };
    },
    get pixelRatio() {
      return stage.pixelRatio;
    },
  },
});
requestAnimationFrame(frame);
