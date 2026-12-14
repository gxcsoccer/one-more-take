import './scene.css';
import { lang, t } from '../../i18n';
import { audioBus } from '../../kit/audio';
import { guidance } from '../../kit/guidance';
import { $, card, chrome, closeCard, confirmRestart, showScenes } from '../../kit/hud';
import { idleCue } from '../../kit/rehearsal';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { morning, observe, type CareFrame, type CareTake, type Note } from './care';
import { call, diary, say, title } from './copy';
import { mount } from './hud';
import { input } from './input';
import { grips, isTool, placeItem, screen, seats, view, type SetUp } from './layout';
import { dayAt, foodAt, segment, setup, take, type Frame, type Level, type Take } from './model';
import { opening } from './opening';
import { build } from './set';

async function start() {
  const prefs = settings(),
    effects = audioBus();
  let dirty = true,
    paused = false,
    showing = false,
    reshoot = false;
  const ui = mount(),
    intro = opening();
  chrome(prefs, 'plant.name', () => {
    dirty = true;
    if (paused) menu();
    if (showing) album();
  });
  const stage = new Stage($('stage'), view);
  const canvas = stage.renderer.domElement;
  const cue = guidance($('hud'), () => prefs.sound && !paused && !document.hidden);
  cue.say('');
  const set = await build(stage);
  const photos = new Map<Level, string>(),
    signed: number[] = [];
  const log: (Take | CareTake)['entry'][] = [];
  let journal: Note[] = [];
  const seen = new Set<string>();
  let b: SetUp = setup(1),
    movie: Take | CareTake | undefined,
    demo = true,
    replay = false,
    done = false;
  let age = 0,
    elapsed = 0,
    idle = 0,
    tries = 0,
    speed = 1,
    last = performance.now();
  let miss: 'empty' | 'wrong' | undefined,
    hint = '',
    spoken = '';
  const audible = () => prefs.sound && !paused && !document.hidden;
  const play = (name: string, rate = 1) => {
    if (audible()) void effects.play(name, rate);
  };
  const editable = () => (!demo && !movie && !paused && !showing ? b : undefined);
  const controls = input(
    canvas,
    editable,
    (prop, site) => {
      const moved = placeItem(b, prop, site);
      if (moved && site !== 'tray' && !isTool(prop)) set.clickIn(prop, elapsed);
      miss = moved ? undefined : 'wrong';
      play('grip', moved ? 1.21 : 0.67);
      dirty = true;
    },
    key => {
      if (showing) return;
      if (key === 'pause') {
        if (demo) advance();
        else pause(!paused);
      }
      if (key === 'clap') advance();
      if (key === 'replay') again();
      if (key === 'reset' && editable()) reset(b.level, true, true);
    },
    () => {
      idle = 0;
      dirty = true;
      cue.unlock();
      cue.quiet();
    }
  );
  function reset(n: Level, retry = false, clear = false) {
    controls.cancel();
    cue.clear();
    cue.quiet();
    if (!retry || clear) b = n === 7 ? morning(retry && b.level === 7 ? b.notes : []) : setup(n);
    if (!retry) tries = 0;
    movie = undefined;
    age = idle = 0;
    speed = 1;
    miss = undefined;
    demo = done = replay = false;
    dirty = true;
    spoken = '';
  }
  function leave(n?: Level) {
    showing = paused = false;
    closeCard();
    ui.n.hidden = false;
    $('top-right').hidden = false;
    $('slate').hidden = false;
    reshoot = !!n;
    if (!n) {
      log.length = signed.length = 0;
      seen.clear();
      photos.clear();
      journal = [];
    }
    reset(n ?? 1);
  }
  function pause(value: boolean) {
    if (demo || showing) return;
    controls.cancel();
    paused = value;
    dirty = true;
    cue.clear();
    cue.quiet();
    effects.mute(!audible());
    if (paused) menu();
    else closeCard();
  }
  function menu() {
    const help =
      b.level === 7
        ? say(
            '把水壶或灯拖到叶片或花盆。挡风板放在花的左边或右边。也可以先点道具再点位置。',
            'Drag the can or lamp to a leaf or the pot. Place the screen on either side. You can also tap a tool then a spot.'
          )
        : say('把零件拖到接口，或先点零件再点接口。', 'Drag a part to a socket, or tap the part and then the socket.');
    const pane = card(`<h1>${title(b.level)}</h1><p>${help}</p>
      <p>${say('数字键选道具、选位置，空格开拍，R 回放。', 'Use numbers for item then spot, Space for Action, R to replay.')}</p>
      <button id="resume">${t('resume')}</button><button id="empty">${b.level === 7 ? say('重摆今天', 'Reset today') : say('清空重装', 'Clear parts')}</button>
      <button id="restart">${t('restart')}</button><button id="lot">${t('scenes')}</button>`);
    pane.classList.add('storm-card');
    $('resume').onclick = () => pause(false);
    $('empty').onclick = () => {
      pause(false);
      reset(b.level, true, true);
    };
    $('restart').onclick = () => {
      if (confirmRestart()) leave();
    };
    $('lot').onclick = showScenes;
  }

  // Keep a print of each successful take in this tab only. The frame is
  // sampled from the same take even if the player tapped Skip.
  function remember(shot: Take | CareTake) {
    if (b.level === 7 && shot.kind === 'care') journal = [...b.notes, shot.entry.note];
    const at = [0, 1.29, 4.83, 7.21, 1.14, 7.84, 4.13, shot.end][b.level];
    set.draw(b, at, shot.frame(at));
    stage.render(0);
    const image = document.createElement('canvas');
    image.width = 480;
    image.height = 360;
    const h = Math.min(canvas.height, canvas.width * 0.75);
    image
      .getContext('2d')!
      .drawImage(canvas, (canvas.width - (h * 4) / 3) / 2, (canvas.height - h) / 2, (h * 4) / 3, h, 0, 0, 480, 360);
    photos.set(b.level, image.toDataURL('image/jpeg', 0.87));
  }
  function album() {
    showing = true;
    dirty = true;
    cue.quiet();
    cue.clear();
    cue.keys([]);
    ui.n.hidden = true;
    $('top-right').hidden = $('slate').hidden = true;
    const el = card(`<h1>${say('收工啦！', 'That’s a wrap!')}　★ ${signed.length} / 7</h1>
      <p>${say('替身是机器。真植物的根、茎、叶长在一起，不能拆下来换。', 'Our double is a machine. A living plant’s roots, stem and leaves grow together. Leave them attached.')}</p>
      <div class="proofs"></div>
      <div class="diary">${journal.map(n => '<span>' + diary(n) + '</span>').join('')}</div>
      <p>${say('点剧照可以重拍，一次拍成就能补上星星。', 'Tap a print to reshoot. Get it in one take to earn the star.')}</p>
      <footer><button id="restart-all">${say('再玩一次', 'Play again')}</button><button id="lot">${t('scenes')}</button></footer>`);
    el.classList.add('storm-card');
    for (const [n, url] of photos) {
      const print = document.createElement('button');
      print.dataset.level = String(n);
      print.innerHTML = '<b>' + n + (signed.includes(n) ? ' ★' : '') + '</b><img alt=""><span>' + title(n) + '</span>';
      print.querySelector('img')!.src = url;
      print.onclick = () => leave(n);
      el.querySelector('.proofs')!.append(print);
    }
    $('restart-all').onclick = () => leave();
    $('lot').onclick = showScenes;
  }

  function finish() {
    if (!movie || done) return;
    done = true;
    age = movie.end;
    const earned = movie.kind === 'double' ? movie.passed : movie.entry.day === 3 && movie.entry.clean;
    if (!replay && earned && tries === 1 && !signed.includes(b.level)) signed.push(b.level);
    speed = 1;
    idle = 0;
    dirty = true;
    if (!replay) play(movie.passed ? 'wake' : 'miss');
  }
  function advance() {
    if (paused || showing || controls.status().active) return;
    if (demo) {
      reset(1);
      return;
    }
    if (!movie) {
      controls.cancel();
      movie = b.level === 7 ? observe(b) : take(b);
      if (!movie) {
        miss = 'empty';
        idle = 0;
        dirty = true;
        play('grip', 0.63);
        return;
      }
      log.push(movie.entry);
      tries++;
      miss = undefined;
      cue.quiet();
      age = idle = 0;
      dirty = true;
      play('clap');
    } else if (!done) finish();
    else if (movie.kind === 'care' && b.level === 7 && b.day < 3) {
      const next = morning([...b.notes, movie.entry.note]);
      reset(7, true);
      b = next;
      tries = 0;
    } else if (!movie.passed) reset(b.level, true);
    else {
      remember(movie);
      if (reshoot || b.level === 7) {
        play('wrap');
        album();
      } else reset((b.level + 1) as Level);
    }
  }
  function again() {
    if (paused || showing || !movie || !done) return;
    age = idle = 0;
    done = false;
    replay = true;
    speed = 1;
    dirty = true;
    cue.quiet();
    cue.clear();
    play('clap');
  }
  $('hold').onclick = () => pause(true);
  $('action').onclick = $('skip').onclick = advance;
  $('replay').onclick = again;
  $('line').onclick = () => {
    cue.unlock();
    cue.read(hint);
  };
  $('btn-sound').addEventListener('click', () => {
    effects.mute(!audible());
    if (!prefs.sound) cue.quiet();
    dirty = true;
  });
  window.addEventListener('resize', () => {
    dirty = true;
  });
  document.addEventListener('visibilitychange', () => {
    cue.quiet();
    controls.cancel();
    last = performance.now();
    effects.mute(!audible());
    dirty = true;
  });

  function run(shot: Take | CareTake, dt: number) {
    if (shot.kind === 'care') {
      const before = age;
      age += dt;
      const crossed = (sec: number) => before < sec && age >= sec;
      if (crossed(0.26) && shot.entry.note.water !== 'moist') play('stir', 1.14);
      if (crossed(2.41) && shot.entry.day === 3) play('hiss', 0.83);
      if (crossed(shot.reactAt)) play(shot.passed ? 'hop' : 'quack', shot.passed ? 1.22 : 0.84);
      if (age >= shot.end) finish();
      return;
    }
    const before = age,
      section = segment(shot.frame(age));
    speed = !replay && seen.has(section) ? (section.startsWith('leaf') ? 1.87 : 2.85) : 1;
    age += dt * speed;
    const f = shot.frame(age);
    if (segment(f) !== section) seen.add(section);
    const at = (sec: number) => before < sec && age >= sec;
    if (at(0.31)) play('hiss', 0.87);
    if (at(0.95) && !shot.entry.held) play('hop', 0.74);
    if (at(1.97) && !shot.entry.held) play('hit', 0.85);
    if (at(dayAt + 0.16) && shot.entry.held) play('stir', 1.34);
    if (at(foodAt + 0.92) && shot.passed) play('grow', 0.83);
    if (at(shot.reactAt) && shot.entry.held) play(shot.passed ? 'hop' : 'shrink', shot.passed ? 1.24 : 0.88);
    if (at(shot.reactAt + 0.41) && !shot.passed) play('quack', 0.89);
    if (age >= shot.end) finish();
  }
  function help(f?: Frame | CareFrame) {
    if (paused || showing) return;
    const s = controls.status();
    cue.root.classList.toggle('on-part', done);
    if (done && f?.entry.fault && idleCue(idle, tries, true).point) {
      const at = f.kind === 'double' ? set.faultPoint(f) : screen(grips(b).find(v => v.prop === f.entry.fault)!.at);
      if (at) cue.point(at);
    }
    if (s.keyboard && editable() && s.selected)
      cue.keys(seats(b, s.selected).map(({ at }, i) => ({ key: String(i + 1), at: screen(at) })));
    else if (cue.root.querySelector('.guide-key')) cue.keys([]);
  }
  function tick(now: number) {
    requestAnimationFrame(tick);
    if (document.hidden || showing || (!dirty && (paused || (done && idle > 0.85)))) {
      last = now;
      return;
    }
    const s = controls.status(),
      rapid = demo || (movie && !done) || s.active;
    if (!dirty && now - last < (rapid ? 24 : 55)) return;
    const dt = paused ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    elapsed += dt;
    idle += dt;
    dirty = false;
    cue.clear();
    if (demo && elapsed >= 9.61) reset(1);
    if (demo) {
      const d = intro(elapsed);
      set.draw(d.board, elapsed, d.frame, d.drag, 0, undefined, d.hide);
      ui.render(d.board, d.frame, { demo: elapsed, paused: false, keyboard: false, signed, repeat: false, drag: d.drag });
      if (d.hand) cue.point(screen(d.hand));
    } else {
      if (!paused && movie && !done) run(movie, dt);
      if (idle > 2.48) miss = undefined;
      const f = movie?.frame(age);
      const pulse = s.active || paused ? 0 : idleCue(idle, tries, !!movie).pulse;
      set.draw(b, elapsed, f, s.drag, pulse, s.selected);
      hint = ui.render(b, f, { paused, signed, repeat: reshoot, miss, pulse, ...s });
      const words = f && !done ? call(f) : hint;
      if (words !== spoken && !s.active && !paused) {
        spoken = words;
        if (words && audible()) cue.read(words);
      }
      help(f);
    }
    stage.render(dt);
  }
  Object.assign(window, {
    __omt: {
      snapshot: () =>
        structuredClone({
          level: b.level,
          phase: showing ? 'album' : demo ? 'demo' : (movie?.frame(age).phase ?? 'edit'),
          time: elapsed,
          age,
          paused,
          reshoot,
          replay,
          tries,
          speed,
          ready: b.level === 7 ? !!observe(b) : !!take(b),
          day: b.level === 7 ? b.day : undefined,
          notes: b.level === 7 ? b.notes : undefined,
          journal,
          ...controls.status(),
          at: b.fit,
          tray: b.tray,
          grips: grips(b),
          slots: seats(b),
          frame: movie?.frame(age),
          log,
          signed,
          prints: photos.size,
          lang,
          loaded: stage.art.loaded,
        }),
    },
  });
  requestAnimationFrame(tick);
}
void start();
