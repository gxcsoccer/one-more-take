import './scene.css';
import { lang, t } from '../../i18n';
import { audioBus } from '../../kit/audio';
import { guidance } from '../../kit/guidance';
import { $, card, chrome, closeCard, confirmRestart, showScenes } from '../../kit/hud';
import { idleCue } from '../../kit/rehearsal';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { prints, TabAlbum, type Page } from './album';
import { journalFor } from './journal';
import { press } from './press';
import { project } from './project';
import { outtake, type Clip } from './roll';
import {
  planDays,
  evidenceFrame,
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
import { bloopers, type Blooper, say, title } from './copy';
import { mount } from './hud';
import { input } from './input';
import { arrival, changeTime, grips, isTool, placeItem, screen, seats, view, type SetUp } from './layout';
import { splitAt, playbackRate, segment, setup, take, type Frame, type Level, type Take, type Build } from './model';
import { opening, curtainUp } from './opening';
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
    if (interviews?.snapshot) interviews.redraw();
    else if (showing && !projection) album(document.getElementById('front-page') ? 'paper' : 'album');
  });
  $('top-right').hidden = $('slate').hidden = true;
  const stage = new Stage($('stage'), view);
  const canvas = stage.renderer.domElement;
  const cue = guidance($('hud'), () => prefs.sound && !paused && !document.hidden);
  cue.say('');
  const set = await build(stage);
  $('top-right').hidden = $('slate').hidden = false;
  let book = journalFor(),
    paper = new TabAlbum(book.run),
    filmSeen = false;
  let interviews: ReturnType<typeof press> | undefined, projection: ReturnType<typeof project> | undefined;
  const photos = new Map<Level, string>(),
    signed: number[] = [];
  const reel = new Map<Blooper, Clip>();
  let clip: Clip | undefined,
    lastBuild: Build | undefined,
    firstRoot = false;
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
      } else {
        b = n === 7 ? planDays() : setup(n, Math.random, lastBuild);
        if (clear && (b.level === 5 || b.level === 6)) b.fit = {};
      }
    }
    settle();
    if (n >= 4 && n <= 6 && !retry) entering = 0;
    newClip = firstRoot = false;
    clip = undefined;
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
    $('hold').hidden = false;
    closeCard();
    ui.n.hidden = false;
    $('top-right').hidden = false;
    $('slate').hidden = false;
    reshoot = !!n;
    if (!n) {
      log.length = signed.length = 0;
      seen.clear();
      lastBuild = undefined;
      photos.clear();
      reel.clear();
      journal = [];
      book = book.nextRun();
      paper = new TabAlbum(book.run);
      filmSeen = false;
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
            '水壶只能浇一次，灯只能亮一天，挡风板只有一个支架。点日卡，再拖道具或点两下放好。一天可以用好几件。换一天再放，道具也会跟着换天。',
            'One pour, one day of battery power, one stand for the screen. Tap a day, then drag or tap each tool and its spot. Several fit on a day. Place it again to move it.'
          )
        : say(
            '拖到合适的位置，或先点零件再点位置。试试替身能不能扛风、喝水、开花。',
            'Drag or tap a part and its spot. Will the double stand, drink and bloom?'
          );
    const keys = controls.status().keyboard
      ? say('数字键选道具、选位置，空格开拍，R 回放。', 'Numbers pick a prop then a spot. Space films, R replays.') +
        (b.level === 7 ? say('左右键换天，0 今天不用。', ' Arrows change day, 0 skips tools.') : '')
      : '';
    const pane = card(`<h1>${title(b.level)}</h1><p>${help}</p>
      ${keys ? '<p class="keyboard">' + keys + '</p>' : ''}
      <button id="resume">${t('resume')}</button><button id="empty">${b.level === 7 ? say('重摆今天', 'Reset today') : say('清空重装', 'Clear parts')}</button>
      ${reshoot ? '<button id="roll-back">' + say('回到照片', 'Back to photos') + '</button>' : ''}
      <button id="restart">${t('restart')}</button><button id="lot">${say('换一场', 'Change scene')}</button>`);
    pane.classList.add('storm-card');
    $('resume').onclick = () => pause(false);
    $('empty').onclick = () => {
      pause(false);
      reset(b.level, true, true);
    };
    if (reshoot)
      $('roll-back').onclick = () => {
        pause(false);
        album();
      };
    $('restart').onclick = () => {
      if (confirmRestart()) leave();
    };
    $('lot').onclick = showScenes;
  }

  // Sample the actual take, including skipped ones. No demo/replay
  // tokens or outside storage; a tab holds at most 7 prints and 15 gags.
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
    else if (shot.entry.level === 5) lastBuild = { ...b.fit } as Build;
    photos.set(b.level, photo(shot, [0, 4.88, 5.27, 10.79, 1.14, 8.72, 5.58, shot.end][b.level]));
  }
  function collect(shot: Take | CareTake) {
    const gag = outtake(shot, b);
    if (!gag || reel.has(gag.key)) return;
    clip = { ...gag, url: photo(shot, gag.at) };
    reel.set(gag.key, clip);
    newClip = true;
  }
  function album(page: Page = 'album') {
    showing = true;
    dirty = true;
    controls.cancel();
    cue.quiet();
    cue.clear();
    cue.keys([]);
    ui.n.hidden = true;
    $('hold').hidden = $('top-right').hidden = $('slate').hidden = true;
    function film() {
      filmSeen = true;
      projection = project(set, reel, play, () => {
        projection = undefined;
        album('outtakes');
      });
    }
    function ask() {
      $('top-right').hidden = false;
      interviews ??= press(stage, set, play, words => {
        cue.unlock();
        cue.quiet();
        if (words && audible()) cue.read(words);
      });
      interviews.start(book, paper, finished => album(finished ? 'paper' : 'album'));
    }
    prints({ photos, reel, signed, notes: journal, journal: book, album: paper, leave, ask, film, auto: !filmSeen }, page);
  }
  $('return-photos').onclick = () => {
    if (reshoot && done) album();
  };
  function finish() {
    if (!movie || done) return;
    done = true;
    age = movie.end;
    if (!replay) {
      book.film(movie, tries);
      collect(movie);
    }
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
      firstRoot = b.level === 1 && movie.passed && !log.some(a => a.level === 1 && a.passed);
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
    firstRoot = false;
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
        if (shot.entry.spill === note.day && crossed(start + (note.water === 'floor' ? 1.38 : 2.12))) play('quack', 1.56);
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
    if (at(shot.windAt + 0.31) && (!shot.entry.roof || shot.entry.carried)) play('hiss', 0.87);
    if (at(0.95) && !shot.entry.held) play('hop', 0.74);
    if (at(1.97) && !shot.entry.held) play('hit', 0.85);
    if (at(shot.waterAt + 0.16) && shot.entry.held) play('stir', 1.34);
    if (shot.entry.folded && at(shot.windAt + 1.32)) play('hit', 0.91);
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
      const at = f.kind === 'double' ? set.faultPoint(f) : set.carePoint();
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
    if (showing && !document.hidden && (interviews?.snapshot || projection)) {
      if (
        !dirty &&
        (projection?.status.done || now - last < (interviews?.snapshot && interviews.snapshot.state !== 'acting' ? 53 : 32))
      )
        return;
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
      last = now;
      elapsed += dt;
      if (projection) projection.tick(dt);
      else interviews?.tick(dt, elapsed);
      stage.render(dt);
      dirty = false;
      return;
    }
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
    if (demo && elapsed >= curtainUp) reset(1);
    if (demo) {
      const d = intro(elapsed);
      set.draw(d.board, elapsed, d.frame, d.drag, 0, undefined, d.hide);
      const caption = ui.render(d.board, d.frame, {
        demo: elapsed,
        step: d.step,
        paused: false,
        keyboard: false,
        signed,
        repeat: false,
        drag: d.drag,
      });
      hint = caption;
      if (d.step >= 0 && caption !== spoken) {
        spoken = caption;
        if (audible()) cue.read(caption);
      }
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
      const pulse = s.active || paused || movie || idle < 12 ? 0 : 0.53 + 0.47 * idleCue(idle, tries, false).pulse;
      const focus = done && movie?.kind === 'care' && idleCue(idle, tries, true).point ? evidenceFrame(movie) : undefined;
      set.draw(b, elapsed, focus ?? f, s.drag, pulse, s.selected, 0, change);
      hint = ui.render(b, f, {
        paused,
        signed,
        repeat: reshoot,
        miss,
        pulse,
        moving: !!change,
        found: reel.size,
        newClip,
        still: clip?.url,
        firstRoot,
        focusDay: focus?.day,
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
          phase: showing
            ? projection
              ? 'film'
              : interviews?.snapshot
                ? 'press'
                : document.querySelector('#front-page') && !$('modal').hidden
                  ? 'paper'
                  : 'album'
            : demo
              ? 'demo'
              : entering != null
                ? 'arrive'
                : (movie?.frame(age).phase ?? 'edit'),
          time: elapsed,
          idle,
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
          total: bloopers.length,
          journal,
          film: projection?.status,
          quiz: interviews?.snapshot,
          book: book.history(),
          stats: book.stats,
          run: book.run,
          question: book.question,
          draft: book.draft,
          paper: paper.prints.filter(Boolean).length,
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
