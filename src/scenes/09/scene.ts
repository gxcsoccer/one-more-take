import './scene.css';
import { lang, t } from '../../i18n';
import { audioBus } from '../../kit/audio';
import { guidance } from '../../kit/guidance';
import { $, card, chrome, closeCard, confirmRestart, showScenes } from '../../kit/hud';
import { idleCue } from '../../kit/rehearsal';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { prints, type Clip } from './album';
import {
  planDays,
  noTools,
  ready,
  dayLength,
  gustAt,
  days,
  bowAt,
  type Day,
  observe,
  type CareFrame,
  type CareTake,
  type Note,
} from './care';
import { type Blooper, say, title } from './copy';
import { mount } from './hud';
import { input } from './input';
import { arrival, changeTime, grips, isTool, placeItem, screen, seats, view, type SetUp } from './layout';
import { dayAt, splitAt, playbackRate, segment, setup, take, type Frame, type Level, type Take } from './model';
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
  const reel = new Map<Blooper, Clip>();
  let newClip = false,
    entering: number | undefined;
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
  const editable = () => (!demo && entering == null && !movie && !paused && !showing ? b : undefined);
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
      if (b.level === 7 && editable()) {
        if (key === 'next') choose(days[b.day % 3]);
        if (key === 'prev') choose(days[(b.day + 1) % 3]);
        if (key === 'rest') choose(b.day, true);
      }
    },
    () => {
      idle = 0;
      dirty = true;
      cue.unlock();
      cue.quiet();
    }
  );
  function choose(d: Day, empty = false) {
    if (b.level !== 7 || !editable() || controls.status().active) return;
    controls.cancel();
    cue.quiet();
    cue.unlock();
    b.day = d;
    if (empty) noTools(b);
    idle = 0;
    dirty = true;
    miss = undefined;
    play('grip', empty ? 0.91 : 1.27);
  }
  function settle() {
    entering = undefined;
    stage.reframe(view);
    idle = 0;
    dirty = true;
  }
  function reset(n: Level, retry = false, clear = false) {
    controls.cancel();
    cue.clear();
    cue.quiet();
    if (!retry || clear) {
      if (n === 7 && b.level === 7 && retry) {
        if (movie?.kind === 'care') b.day = movie.frame(age).day;
        b.plan[b.day - 1] = {};
        b.scheduled[b.day - 1] = false;
      } else b = n === 7 ? planDays() : setup(n);
    }
    settle();
    if (n >= 4 && n <= 6 && !retry) entering = 0;
    newClip = false;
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
      reel.clear();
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
            '点日卡安排这三天。拖道具到虚线框，或先点道具再点位置。拖回托盘收起道具。',
            'Tap a day to plan it. Drag tools to an outline, or tap a tool and a spot. Drag tools back to put them away.'
          )
        : say('把零件拖到接口，或先点零件再点接口。', 'Drag a part to a socket, or tap the part and then the socket.');
    const keys = controls.status().keyboard
      ? say('数字键选道具、选位置，空格开拍，R 回放。', 'Numbers pick a prop then a spot. Space films, R replays.') +
        (b.level === 7 ? say('左右键换天，0 今天不用。', ' Arrows change day, 0 skips tools.') : '')
      : '';
    const pane = card(`<h1>${title(b.level)}</h1><p>${help}</p>
      ${keys ? '<p class="keyboard">' + keys + '</p>' : ''}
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

  // Sample the actual take, including skipped ones. No demo/replay
  // tokens or outside storage; a tab holds at most 7 prints and 13 gags.
  function photo(shot: Take | CareTake, at: number) {
    set.draw(b, at, shot.frame(at));
    stage.render(0);
    const image = document.createElement('canvas');
    image.width = 480;
    image.height = 360;
    const h = Math.min(canvas.height, canvas.width * 0.75);
    image
      .getContext('2d')!
      .drawImage(canvas, (canvas.width - (h * 4) / 3) / 2, (canvas.height - h) / 2, (h * 4) / 3, h, 0, 0, 480, 360);
    return image.toDataURL('image/jpeg', 0.87);
  }
  function remember(shot: Take | CareTake) {
    if (shot.kind === 'care') journal = [...shot.entry.notes];
    photos.set(b.level, photo(shot, [0, 1.29, 5.27, 9.47, 1.14, 7.91, 4.13, shot.end][b.level]));
  }
  function collect(shot: Take | CareTake) {
    if (shot.verdict === 'bloom' || shot.verdict === 'star' || reel.has(shot.verdict)) return;
    const at =
      shot.kind === 'care'
        ? shot.verdict === 'gust'
          ? gustAt + 1.31
          : shot.reactAt + 1.22
        : !shot.entry.held
          ? 2.11
          : shot.entry.test === 1
            ? shot.reactAt + 0.74
            : shot.verdict === 'covered'
              ? shot.reactAt + 0.19
              : splitAt + 0.68;
    reel.set(shot.verdict, { level: b.level, url: photo(shot, at) });
    newClip = true;
  }
  function album() {
    showing = true;
    dirty = true;
    cue.quiet();
    cue.clear();
    cue.keys([]);
    ui.n.hidden = true;
    $('top-right').hidden = $('slate').hidden = true;
    prints(photos, reel, signed, journal, leave);
  }
  function finish() {
    if (!movie || done) return;
    done = true;
    age = movie.end;
    if (!replay) collect(movie);
    if (!replay && movie.passed && tries === 1 && !signed.includes(b.level)) signed.push(b.level);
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
    if (entering != null) {
      settle();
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
    else if (!movie.passed) {
      if (movie.kind === 'care' && b.level === 7) b.day = movie.entry.problemDay ?? 1;
      reset(b.level, true);
    } else {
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
    newClip = false;
    speed = 1;
    dirty = true;
    cue.quiet();
    cue.clear();
    play('clap');
  }
  for (const d of days) $('day-' + d).onclick = () => choose(d);
  $('rest').onclick = () => {
    if (b.level === 7) choose(b.day, true);
  };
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
      for (const note of shot.entry.notes) {
        const start = (note.day - 1) * dayLength;
        if (start && crossed(start)) play('grip', 1 + 0.07 * note.day);
        if (crossed(start + 0.29) && note.water !== 'none') play('stir', 1.14);
      }
      if (crossed(gustAt)) play('hiss', 0.83);
      if (crossed(shot.reactAt)) play(shot.passed ? 'hop' : 'quack', shot.passed ? 1.22 : 0.84);
      if (shot.passed && crossed(bowAt + 0.84)) play('grow', 1.17);
      if (shot.passed && crossed(bowAt + 2.04)) play('quack', 1.35);
      if (age >= shot.end) finish();
      return;
    }
    const before = age,
      section = segment(shot.frame(age));
    speed = playbackRate(section, seen, replay);
    age += dt * speed;
    const f = shot.frame(age);
    if (segment(f) !== section) seen.add(section);
    const at = (sec: number) => before < sec && age >= sec;
    if (at(0.31)) play('hiss', 0.87);
    if (at(0.95) && !shot.entry.held) play('hop', 0.74);
    if (at(1.97) && !shot.entry.held) play('hit', 0.85);
    if (at(dayAt + 0.16) && shot.entry.held) play('stir', 1.34);
    if (at(splitAt) && shot.passed) play('grow', 0.83);
    if (at(shot.reactAt) && shot.entry.held) play(shot.passed ? 'hop' : 'shrink', shot.passed ? 1.24 : 0.88);
    if (at(shot.reactAt + 0.41) && !shot.passed) play('quack', 0.89);
    if (age >= shot.end) finish();
  }
  function help(f?: Frame | CareFrame) {
    if (paused || showing) return;
    const s = controls.status();
    cue.root.classList.toggle('on-part', done);
    cue.root.classList.toggle('marking-socket', b.level !== 7);
    if (done && f?.entry.fault && idleCue(idle, tries, true).point) {
      const at =
        f.kind === 'double' ? set.faultPoint(f) : screen({ x: 184 + ((f.entry.problemDay ?? 1) - 1) * 328, y: 102 });
      if (at) cue.point(at);
    }
    if (s.keyboard && editable() && s.selected)
      cue.keys(
        seats(b, s.selected).map(({ at }, i) => ({
          key: String(i + 1),
          at: screen(b.level === 7 ? at : { x: at.x - 98, y: at.y }),
        }))
      );
    else if (cue.root.querySelector('.guide-key')) cue.keys([]);
  }
  function tick(now: number) {
    requestAnimationFrame(tick);
    if (document.hidden || showing || (!dirty && (paused || (done && idle > 0.85)))) {
      last = now;
      return;
    }
    const s = controls.status(),
      rapid = demo || entering != null || (movie && !done) || s.active;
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
      if (entering != null) {
        entering += dt;
        if (entering >= changeTime) settle();
      }
      const change = entering != null ? arrival(b.level, entering) : undefined;
      if (change) stage.reframe(change.view);
      if (!paused && movie && !done) run(movie, dt);
      if (idle > 2.48) miss = undefined;
      const f = movie?.frame(age);
      const pulse = s.active || paused ? 0 : idleCue(idle, tries, !!movie).pulse;
      set.draw(b, elapsed, f, s.drag, pulse, s.selected, 0, change);
      hint = ui.render(b, f, {
        paused,
        signed,
        repeat: reshoot,
        miss,
        pulse,
        moving: !!change,
        found: reel.size,
        newClip,
        ...s,
      });
      const words = change ? '' : hint;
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
          phase: showing ? 'album' : demo ? 'demo' : entering != null ? 'arrive' : (movie?.frame(age).phase ?? 'edit'),
          time: elapsed,
          age,
          paused,
          reshoot,
          replay,
          tries,
          speed,
          ready: entering == null && (b.level === 7 ? ready(b) : !!take(b)),
          day: movie?.kind === 'care' ? movie.frame(age).day : b.level === 7 ? b.day : undefined,
          notes: movie?.kind === 'care' ? movie.entry.notes.slice(0, movie.frame(age).recorded) : undefined,
          plan: b.level === 7 ? b.plan : undefined,
          scheduled: b.level === 7 ? b.scheduled : undefined,
          reel: [...reel.keys()],
          newClip,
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
