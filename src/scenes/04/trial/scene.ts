import './trial.css';
import { lang, t } from '../../../i18n';
import { audioBus } from '../../../kit/audio';
import { guidance } from '../../../kit/guidance';
import { $, card, chrome, closeCard, confirmRestart, showScenes } from '../../../kit/hud';
import { settings } from '../../../kit/save';
import { Stage } from '../../../kit/stage';
import { settle } from '../../../sim/heat';
import { controls } from './controls';
import { say } from './copy';
import { onScreen, view } from './frame';
import { mount } from './hud';
import { board, dip, place, sample, smooth, take, tray, type Item, type Level, type Place, type Take } from './model';
import { build } from './set';

async function startTrial() {
  const prefs = settings(), effects = audioBus();
  let time = 0, age = 0, idle = 0, missed = false, paused = false, dirty = true;
  const ui = mount();
  chrome(prefs, 'bath.name', () => { if (paused) menu(); dirty = true; });
  const stage = new Stage($('stage'), view);
  const canvas = stage.renderer.domElement;
  canvas.id = 'toy';
  const cues = guidance($('hud'), () => !paused && prefs.sound && !document.hidden);
  cues.say('');
  const set = await build(stage);
  let b = board(1), movie: Take | undefined;
  let last = performance.now(), justRead = false;
  const log: Take['evidence'][] = [];
  let drawn = set.draw(b, 0);
  const editable = () => !paused && !movie ? b : undefined;
  const allowSound = () => prefs.sound && !paused && !document.hidden;
  effects.mute(!allowSound());
  const play = (name: string, pitch = 1) => { if (allowSound()) void effects.play(name, pitch); };

  const input = controls(canvas, editable, () => drawn, (prop, dest) => {
    if (prop === 'probe') dip(b, dest as Item);
    else place(b, prop, dest as Place | 'home');
    play('grip', prop === 'probe' ? 1.39 : .86);
  }, event => {
    idle = 0;
    dirty = true;
    missed = event === 'miss';
    if (event === 'touch') cues.unlock();
    if (event === 'pick') { play('grip'); cues.quiet(); }
    if (event === 'drop') justRead = false;
  }, key => {
    if (key === 'pause') pause(!paused);
    else if (key === 'clap') advance();
    else if (key === 'replay') replay();
    else if (key === 'back' && b.picked) { input.cancel(); delete b.picked; idle = 0; dirty = true; }
  });
  function reset(n: Level, retake = false) {
    input.cancel();
    const old = b;
    b = board(n);
    if (retake) b.reads = { ...old.reads };
    movie = undefined;
    age = idle = 0;
    dirty = true;
    missed = justRead = false;
    cues.quiet();
    cues.clear();
  }
  function roll(take: Take) {
    movie = take;
    input.cancel();
    delete b.probe;
    age = idle = 0;
    cues.quiet();
    play('clap');
    dirty = true;
  }
  function advance() {
    if (input.active() || paused) return;
    if (!movie) {
      if (input.selected()) return;
      if (b.probe && b.probe.age < settle) return;
      const shot = take(b);
      if (!shot) { idle = 2.68; dirty = true; return; }
      log.push(shot.evidence);
      roll(shot);
    } else if (age >= movie.end) {
      if (movie.mood !== 'right') reset(b.level, true);
      else if (b.level < 3) reset((b.level + 1) as Level);
      else { log.length = 0; reset(1); }
    }
  }
  function replay() {
    if (!movie || paused || age < movie.end) return;
    roll(movie);
  }
  function menu() {
    const el = card(`<div class="trial-menu">
      <h1>${t('bath.name')}</h1>
      <button id="resume">▶　${t('resume')}</button>
      <button id="retake">${say('重拍本关', 'Reset this take')}</button>
      <button id="restart">${t('restart')}</button>
      <button id="leave">${t('scenes')}</button>
      </div>`);
    el.querySelector<HTMLButtonElement>('#resume')!.onclick = () => pause(false);
    $('retake').onclick = () => { pause(false); reset(b.level); };
    $('restart').onclick = () => {
      if (confirmRestart()) { pause(false); log.length = 0; reset(1); }
    };
    $('leave').onclick = showScenes;
  }
  function mute() {
    effects.mute(!allowSound());
    if (!allowSound()) cues.quiet();
    ui.line.disabled = !cues.speaker();
  }
  function pause(on: boolean) {
    input.cancel();
    paused = on;
    cues.clear();
    mute();
    if (on) menu();
    else closeCard();
    document.body.classList.toggle('paused', paused);
    last = performance.now();
    dirty = true;
  }
  $('btn-sound').addEventListener('click', () => { mute(); dirty = true; });
  $('pause').onclick = () => pause(true);
  ui.action.onclick = advance;
  ui.replay.onclick = replay;
  ui.line.onclick = () => { cues.unlock(); cues.read(ui.line.textContent ?? ''); };
  window.speechSynthesis?.addEventListener('voiceschanged', mute);
  window.addEventListener('resize', () => { input.cancel(); dirty = true; });
  window.addEventListener('blur', () => { input.cancel(); dirty = true; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (movie || b.probe || b.picked || input.active())) pause(true);
    mute();
    last = performance.now();
    dirty = true;
  });
  mute();

  function help() {
    cues.clear();
    if (paused || movie || input.selected() || input.active()) return;
    if (b.probe || b.picked || idle < 3.6) return;
    const measuring = b.level === 1 && Object.keys(b.reads).length === 0 && !missed;
    const cycle = (idle - 3.6) % 7.4;
    if (cycle > 3.96) return;
    const alternate = cycle > 1.98;
    const from = drawn.grips.find(g => g.prop === (measuring ? 'probe' : tray[b.level][alternate ? 1 : 0])) ?? drawn.grips[0];
    // Show the motion without recommending a source or a decoy.
    const to = measuring ? drawn.grips[alternate ? 1 : 0].top : b.level === 2
      ? { x: from.at.x, y: from.at.y + 74 } : drawn.stand;
    const u = cycle % 1.98;
    cues.point(onScreen(from.at), onScreen(to), smooth((u - .19) / 1.16), smooth(u / .19) * smooth((1.96 - u) / .42));
  }
  function tick(now: number) {
    requestAnimationFrame(tick);
    if (document.hidden || (paused && !dirty)) { last = now; return; }
    const rapid = input.active() || !!b.probe || (!!movie && age < movie.end);
    // Keep idle preview frames light, especially with other pins open.
    if (!dirty && now - last < (rapid ? 24 : 58)) return;
    const dt = paused ? 0 : Math.max(0, Math.min((now - last) / 1000, .1));
    last = now; time += dt; idle += dt;
    dirty = false;
    if (movie) {
      const was = age;
      age += dt;
      const at = (cue: number) => was < cue && age >= cue;
      if (at(movie.flowAt)) play('stir', b.picked?.item === 'cup' ? 1.55 : .88);
      if (at(movie.jumpAt)) play('hop', 1.36);
      if (at(movie.landAt)) play('quack', movie.mood === 'right' ? .85 : 1.48);
      if (at(movie.end - .36)) play(movie.mood === 'right' ? 'wake' : 'miss');
    } else if (b.probe && !input.selected()) {
      if (justRead) {
        b.probe.age += dt;
        if (b.probe.age > settle + .82) { delete b.probe; justRead = false; idle = 0; }
      } else if (sample(b, dt)) {
        justRead = true;
        play('hit', 1.52);
      }
    }
    if (!b.probe) b.column += (24 - b.column) * (1 - Math.exp(-dt / 4));
    const f = movie?.frame(age);
    drawn = set.draw(b, time, f, input.dragging());
    ui.show(b, drawn, s => { if (allowSound() && !input.active()) cues.read(s); },
      input.selected(), input.hover(), missed, movie, f, paused);
    help();
    const keys = input.labels().map(({ at }, i) => ({ key: String(i + 1), at: onScreen(at) }));
    if (keys.length || cues.root.querySelector('.guide-key')) cues.keys(keys);
    stage.render(dt);
  }
  // An observer can audit the playtest without any skip or win hooks.
  Object.assign(window, { __omt: { snapshot: () => structuredClone({
    ...drawn, level: b.level, phase: movie?.frame(age).phase ?? 'edit', paused, age,
    picked: b.picked, probe: b.probe, reads: b.reads, selected: input.selected(), column: b.column,
    log, frame: movie?.frame(age), lang, loaded: stage.art.loaded,
  }) } });
  requestAnimationFrame(tick);
}
void startTrial();
