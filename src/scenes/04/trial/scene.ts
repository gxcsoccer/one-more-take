import './trial.css';
import { lang, t } from '../../../i18n';
import { audioBus } from '../../../kit/audio';
import { guidance } from '../../../kit/guidance';
import { $, card, chrome, closeCard, confirmRestart, showScenes } from '../../../kit/hud';
import { idleCue } from '../../../kit/rehearsal';
import { settings } from '../../../kit/save';
import { Stage } from '../../../kit/stage';
import { controls } from './controls';
import { say } from './copy';
import { onScreen, view } from './frame';
import { mount } from './hud';
import { afterToe, bathWater, board, cause, dip, dwell, flat, full, isSource, place, runPen, sample, take, waiting, withdraw,
  type Board, type Item, type Level, type Take } from './model';
import { opening } from './opening';
import { build } from './set';
import { wrapParty } from './wrap';

async function startTrial() {
  const prefs = settings(), effects = audioBus();
  let paused = false, dirty = true, reshooting = false;
  let party: ReturnType<typeof wrapParty> | undefined;
  const ui = mount();
  chrome(prefs, 'bath.name', () => { if (paused) menu(); party?.refresh(); dirty = true; });
  const stage = new Stage($('stage'), view);
  const canvas = stage.renderer.domElement;
  canvas.id = 'toy';
  const cues = guidance($('hud'), () => !paused && prefs.sound && !document.hidden);
  cues.say('');
  const set = await build(stage);
  const intro = opening(set.draw);
  let b = board(1), movie: Take | undefined, ghost: number | undefined;
  let sinceReset = 0, ghostOther: number | undefined;
  let time = 0, age = 0, idle = 0, flash = 0, speed = 1, demo = true, missed = false;
  let last = performance.now(), tries = 0, stamped = false, finished = false;
  type Shot = { board: Board; movie: Take };
  let toeTest: Shot | undefined, queued: Shot | undefined;
  const log: Take['evidence'][] = [], stamps: number[] = [];
  let drawn = set.draw(b, 0);
  const editable = () => !party?.page && !paused && !movie && !demo ? b : undefined;
  const allowSound = () => prefs.sound && !paused && !document.hidden;
  effects.mute(!allowSound());
  const play = (name: string, pitch = 1) => { if (allowSound()) void effects.play(name, pitch); };
  party = wrapParty(stage, set, stamps, play, (level?: Level) => {
    reshooting = !!level;
    if (!level) log.length = stamps.length = 0;
    reset(level ?? 1);
  });
  const read = (s: string) => { if (allowSound() && !input.active()) cues.read(s); };
  const input = controls(canvas, editable, () => drawn, (prop, dest) => {
    if (prop === 'probe') {
      if (dest === 'home') withdraw(b);
      else dip(b, dest as Item);
    } else {
      set.slide(time);
      place(b, prop, dest);
    }
    play('grip', prop === 'probe' ? 1.39 : .86);
  }, event => {
    idle = 0;
    dirty = true;
    missed = event === 'miss';
    if (event === 'touch') cues.unlock();
    if (event === 'pick') { play('grip'); cues.quiet(); }
  }, key => {
    if (party?.page) return;
    if (key === 'pause') { if (demo) advance(); else pause(!paused); }
    else if (key === 'clap') advance();
    else if (key === 'replay') replay();
    else if (key === 'back' && editable()) { reset(b.level, true); }
  });

  function reset(n: Level, retry = false) {
    input.cancel();
    ghost = retry ? movie && finished ? movie.evidence.after : ghost : undefined;
    ghostOther = retry ? movie && finished ? movie.evidence.second?.after : ghostOther : undefined;
    // A retake keeps both halves of the finale. An album reshoot always
    // starts with a fresh board and its own first-take opportunity.
    if (!retry || n !== 7) b = board(n);
    toeTest = queued = undefined;
    set.clear();
    if (!retry) tries = 0;
    movie = undefined;
    sinceReset = age = idle = flash = 0;
    dirty = true;
    demo = missed = stamped = finished = false;
    cues.quiet();
    cues.clear();
  }
  function roll(shot: Take, replaySeconds = 0) {
    movie = shot;
    input.cancel();
    if (!replaySeconds) {
      if (!b.first) tries++;
      if (shot.toe) toeTest = { board: b, movie: shot };
      else log.push(shot.evidence);
      stamped = shot.passed && tries === 1;
    }
    speed = replaySeconds ? shot.end / replaySeconds : tries > 1 ? shot.end / 2 : 1;
    age = idle = 0;
    finished = false;
    cues.quiet();
    play('clap');
    dirty = true;
  }
  function verdict(skip = false) {
    if (!movie || finished) return;
    if (queued) {
      b = queued.board;
      movie = queued.movie;
      queued = undefined;
      if (!skip) { roll(movie, 1.13); return; }
    }
    if (movie.toe) {
      b = afterToe(b, movie);
      movie = undefined;
      age = idle = 0;
      missed = false;
      dirty = true;
      play('grip');
      return;
    }
    finished = true;
    age = movie.end;
    if (stamped && !stamps.includes(b.level)) stamps.push(b.level);
    idle = 0;
    play(movie.passed ? 'wake' : 'miss');
    dirty = true;
  }
  function advance() {
    if (party?.page || input.active() || paused) return;
    if (demo) { reset(1); return; }
    if (!movie) {
      input.cancel();
      if (full(b)) withdraw(b);
      const shot = take(b);
      if (!shot) {
        flash = 1.13;
        missed = true;
        dirty = true;
        play('grip', .72);
        return;
      }
      roll(shot);
    } else if (!finished) {
      if (b.level === 7 && movie.passed && age < movie.reactAt) {
        // Even a skipped pour gets both verdicts and the premiere of the big wave.
        age = movie.reactAt;
        speed = 1;
      } else verdict(true);
    }
    else if (!movie.passed) reset(b.level, true);
    else {
      party!.remember(b, movie);
      if (b.level < 7 && !reshooting) reset((b.level + 1) as Level);
      else {
        input.cancel();
        cues.quiet();
        cues.clear();
        party!.album();
      }
    }
  }
  function replay() {
    if (party?.page || !movie || !finished || paused) return;
    if (toeTest && b.first) {
      queued = { board: b, movie };
      b = toeTest.board;
      roll(toeTest.movie, .87);
    } else roll(movie, 2);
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
    $('retake').onclick = () => { pause(false); reset(b.level, true); };
    $('restart').onclick = () => {
      if (confirmRestart()) {
        pause(false);
        reshooting = false;
        party?.clear();
        log.length = stamps.length = 0;
        reset(1);
      }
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
  canvas.addEventListener('pointerdown', e => {
    if (e.isPrimary && !paused && (demo || (movie && !finished))) { e.preventDefault(); advance(); }
  });
  $('btn-sound').addEventListener('click', () => { mute(); dirty = true; });
  $('pause').onclick = () => pause(true);
  ui.skip.onclick = ui.action.onclick = advance;
  ui.replay.onclick = replay;
  ui.strip.onclick = () => {
    if (!editable() || !waiting(b) || input.active()) return;
    if (runPen(b, flat)) play('hit', 1.52);
    dirty = true;
    idle = 0;
  };
  ui.line.onclick = () => {
    if (movie && !finished) advance();
    else { cues.unlock(); cues.read(ui.line.textContent ?? ''); }
  };
  window.speechSynthesis?.addEventListener('voiceschanged', mute);
  window.addEventListener('resize', () => { input.cancel(); dirty = true; });
  window.addEventListener('blur', () => { input.cancel(); dirty = true; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !party?.page && !demo && (movie || b.probe || Object.keys(b.at).length || input.active())) pause(true);
    mute();
    last = performance.now();
    dirty = true;
  });
  mute();

  function help() {
    cues.clear();
    const hint = idleCue(idle, tries, !!movie);
    cues.root.classList.toggle('point-above', b.level === 6 && !!movie?.evidence.early);
    cues.root.classList.toggle('point-at-jug', b.level === 7);
    ui.frame.style.setProperty('--hint', String(paused || input.selected() ? 0 : hint.pulse));
    if (paused || !movie || !finished || !hint.point || movie.passed) return;
    if (movie.evidence.recorded && movie.evidence.early) {
      cues.point(onScreen({ x: 69 + movie.evidence.recorded.pen * 26.4, y: 143 }));
      return;
    }
    if (movie.mood === 'right' && b.level !== 7) return;
    const spot = cause(movie, age - movie.end);
    if (!spot) return;
    const prop = isSource(spot.site) ? drawn.spots.find(p => p.site === spot.site)
      : drawn.grips.find(p => p.prop === spot.item);
    if (prop) {
      if (b.level === 7 && 'prop' in prop) {
        cues.point(onScreen({ x: prop.at.x + (prop.prop === 'cup' ? 21 : 34), y: prop.at.y }));
      } else cues.point(onScreen({ x: prop.at.x - 22, y: prop.at.y + ('prop' in prop ? 34 : -23) }));
    }
  }
  function advanceFilm(dt: number) {
    if (movie) {
      const was = age;
      const premiere = b.level === 7 && movie.passed;
      if (finished || speed <= 1 || premiere && age >= movie.reactAt) age += dt;
      else {
        // Repeated takes keep a full second for the rising tags. Compress
        // the return flight instead. A new stunt plays at its own speed.
        const duration = premiere ? movie.reactAt : movie.end;
        const held = (b.level === 4 || b.level === 7) && movie.liftAt ? 2.06 : 0;
        if (held) {
          const sec = age < held ? age / held * 1.07 : 1.07 + (age - held) / (duration - held) * .93;
          const next = sec + dt;
          age = next < 1.07 ? next / 1.07 * held : held + (next - 1.07) / .93 * (duration - held);
        } else age += dt * speed;
      }
      if (finished) return;
      const at = (cue: number) => was < cue && age >= cue;
      if (movie.pouring && at(movie.flowAt)) play('stir', speed > 1 ? 1.56 : .94);
      if (b.level === 5) {
        if (at(movie.contactAt)) { play('stir', .68); play('hit', .63); }
        if (at(movie.meetAt)) play('hit', 1.42);
      }
      if (movie.toe && at(movie.reactAt + .42)) play('hop', movie.mood === 'hot' ? 1.19 : .82);
      if (!movie.toe && at(movie.reactAt + .21)) {
        if (movie.mood === 'hot') { play('hiss'); play('hop', 1.46); }
        if (movie.mood === 'cold') play('shrink', .79);
        if (movie.mood === 'right') play('stir', 1.4);
        cues.quiet();
      }
      if (at(movie.reactAt + 1.44) && movie.far && !movie.toe) play('hit', .74);
      if (b.level === 7) {
        if (at(movie.reactAt + 1.23) && movie.evidence.second?.mood === 'hot') play('shrink', 1.16);
        if (at(movie.reactAt + .55)) play(movie.evidence.second?.mood === 'hot' ? 'hop'
          : movie.evidence.second?.mood === 'cold' ? 'shrink' : 'stir', 1.58);
        if (movie.passed) {
          if (at(movie.waveAt + .44)) play('hop', .68);
          if (at(movie.waveAt + 1)) play('stir', .52);
          if (at(movie.waveAt + 1.81)) play('stir', .83);
          if (at(movie.waveAt + 2.43)) play('hit', .55);
          if (at(movie.waveAt + 4.43)) play('wake', 1.37);
        }
      }
      if (age >= movie.end) verdict();
    } else if (runPen(b, dt)) play('hit', 1.52);
    else if (b.probe && input.selected() !== 'probe' && input.dragging()?.prop !== b.probe.item) {
      if (sample(b, dt)) play('hit', 1.52);
    }
    if (!b.probe) b.column += (24 - b.column) * (1 - Math.exp(-dt / 4));
  }
  function tick(now: number) {
    requestAnimationFrame(tick);
    if (document.hidden || (paused && !dirty)) { last = now; return; }
    if (party?.page) {
      if (!dirty && now - last < 32) return;
      party.tick(Math.min(.1, Math.max(0, now - last) / 1000), dirty);
      last = now;
      dirty = false;
      return;
    }
    const rapid = demo || waiting(b) || input.active() || (b.probe && b.probe.age < dwell) || (movie && !finished);
    if (!dirty && now - last < (rapid ? 24 : 58)) return;
    const dt = paused ? 0 : Math.max(0, Math.min((now - last) / 1000, .1));
    last = now; time += dt; sinceReset += dt; idle += dt; flash = Math.max(0, flash - dt);
    dirty = false;
    if (demo && time >= 10) reset(1);
    if (demo) {
      const frame = intro(time);
      drawn = frame.d;
      ui.show(frame.b, drawn, read, frame.o, []);
      cues.clear();
      if (frame.hand) cues.point(onScreen(frame.hand));
    } else {
      advanceFilm(dt);
      const f = movie?.frame(age);
      const pulse = !paused && !input.selected() ? idleCue(idle, tries, !!movie).pulse : 0;
      drawn = set.draw(b, time, f, input.dragging(), ghost, pulse, sinceReset, ghostOther);
      ui.show(b, drawn, read, { tries, selected: input.selected(), hover: input.hover(), missed, take: movie, f,
        paused, stamped, ghost, reshooting, pulse: flash > 0 }, stamps);
      help();
    }
    const keys = input.labels().map(({ at }, i) => ({ key: String(i + 1), at: onScreen(at) }));
    if (keys.length || cues.root.querySelector('.guide-key')) cues.keys(keys);
    stage.render(dt);
  }
  Object.assign(window, { __omt: { snapshot: () => structuredClone({
    ...drawn, level: b.level, party: party?.snapshot(), phase: party?.page ?? (demo ? 'demo' : movie?.frame(age).phase ?? 'edit'), paused, age, time,
    at: b.at, routes: b.routes, pen: b.pen, probe: b.probe, reads: b.reads, partial: b.partial, first: b.first, before: bathWater(b), selected: input.selected(), column: b.column, ghost, stamps,
    ready: full(b), log, tries, speed, frame: movie?.frame(age), lang, loaded: stage.art.loaded,
  }) } });
  requestAnimationFrame(tick);
}
void startTrial();
