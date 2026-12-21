import './scene.css';
import { t } from '../../i18n';
import { $, chrome, playHud } from '../../kit/hud';
import { settings } from '../../kit/save';
import { guidanceClock } from '../../kit/guidance';
import { Stage } from '../../kit/stage';
import { view } from './light';
import { build } from './set';
import { Film } from './film';
import { Hands } from './hands';
import { soundtrack } from './sounds';
import { effects } from './hud';
import { keyRadius } from './rim';
import { darkroom } from './photo';

import './layout.css';
import { opening } from '../../kit/cards';
import { Album } from '../../kit/album';
import { pressRound } from '../../kit/quiz';
import { frontPage } from './notebook';
import { interviewSet } from './interview';
import { bank, rounds } from './questions';
import { id, book, done, fresh, restore, save, beginPlan, type Save } from './progress';

document.body.classList.add('cookie', 'tabletop');
const stage = new Stage($('stage'), view);
const set = await build(stage);
const prefs = settings();
const guidance = guidanceClock();
let paused = false;
let clock = 0;
const audio = soundtrack(() => prefs.sound && !paused);
// Draw a silent puppet behind the title. The saved take and the
// rehearsal clock stay untouched until the child chooses a button.
let intro = true;
guidance.pause(true);
let film = new Film();
let hands = control();
let s = book.checkpoint ?? fresh(0);
let album: Album;
let current = '';
let insert: ReturnType<typeof interviewSet> | undefined;
let quiz: ReturnType<typeof pressRound> | undefined;
const overlay = effects($('hud'), set.camera.frame);
const hud = playHud([1, 2, 3], 3, pause, () => start());
const room = darkroom(stage, set, () => film, {
  cover(open) {
    guidance.pause(open || paused);
  },
  change() {
    if (film.filming && film.wave === 1 && !film.exposures) s.bites++;
    if (film.mode === 'press') ask(s.stats.asked);
    else {
      checkpoint();
      label();
    }
  },
  print(p) {
    const manual = film.wave !== 3;
    const shot = manual ? p.brief : 'plan-' + p.brief;
    // A resumed strip replays both cameras, including any exposure
    // already recorded before reload.
    if (
      !manual &&
      book.forRun(s.run).some((e) => e.shot === shot && e.kind === 'take' && e.data?.attempt === s.takes)
    )
      return;
    book.record({
      run: s.run,
      shot,
      kind: 'take',
      objectives: ['H02', 'I03'],
      data: { part: p.part, hit: p.hit, frame: p.number, grains: p.grains, attempt: manual ? s.bites : s.takes },
    });
    if (manual) s.stats.shots++;
    if (p.hit)
      book.record({ run: s.run, shot, kind: 'got-shot', objectives: ['H02', 'I03'], data: { part: p.part } });
    checkpoint();
  },
  pin(part) {
    book.record({ run: s.run, shot: 'question', kind: 'take', objectives: ['H03'], data: { part } });
    checkpoint();
  },
});
function checkpoint() {
  // An exposure belongs in the book only once its actual image is ready.
  if (!intro && !film.frozen) save(s, film, room.photos);
}
let interview = 0;
function stopInterview() {
  interview++;
  quiz = undefined;
  insert?.hide();
}
function ask(index: number) {
  if (index >= rounds.length) return finish();
  hands.clear();
  overlay.clear();
  film.enter('press');
  set.company.visible = false;
  checkpoint();
  const show = (insert ??= interviewSet(stage, set.load, audio.play));
  // Leaving mid-act releases the demonstration promise. Only this
  // question may grade it, save a photograph or move the reporter.
  const round = ++interview;
  const active = () => interview === round;
  const marks = { ...s.stats };
  quiz = pressRound(
    id,
    index,
    rounds,
    bank,
    album,
    s.run,
    marks,
    {
      asked: book.asked,
      forRun: book.forRun,
      record: (entry) => {
        if (active()) book.record(entry);
      },
    },
    {
      pose: (mood) => {
        if (active()) show.reporter.pose(index, mood);
      },
      begin: show.begin,
      play: show.play,
      observe: () => bank[index].nudge,
      checkpoint() {
        if (!active()) return;
        s.stats.asked = marks.asked;
        s.stats.right = marks.right;
        checkpoint();
      },
      reveal: (ok) => {
        if (active()) audio.play(ok ? 'chime' : 'knock');
      },
      async photo() {
        if (!active()) return '';
        const image = await show.photo();
        return active() ? image : '';
      },
      next: () => ask(index + 1),
      leave: finish,
    }
  );
  label();
}
function finish() {
  stopInterview();
  set.company.visible = true;
  film.enter('wrap');
  audio.play('print');
  checkpoint();
  label();
}
function control() {
  return new Hands(film, {
    note: (part, preview) => void room.note(part, preview),
    practice: () => void room.practice(),
    photo: () => void room.print(),
    clap: () => {
      const mode = film.mode;
      if (!film.action()) return;
      if (mode !== 'second') room.reset();
      if (mode === 'ready') s.bites++;
      if (mode === 'plan' && beginPlan(s, film.pins)) {
        book.record({
          run: s.run,
          shot: 'plan',
          kind: 'take',
          objectives: ['H02', 'I03'],
          data: { gold: film.pins.gold!, water: film.pins.water!, attempt: s.takes },
        });
      }
      checkpoint();
      label();
    },
    peek: () => {
      if (film.bench) void room.practice(true);
      else if (room.count) room.peek();
      else {
        film.sound('wind');
        if (film.slate) film.reject(set.points().film[0], 'wait');
      }
    },
  });
}
function pause(yes: boolean) {
  if (intro || film.mode === 'press' || film.mode === 'wrap' || room.open) return;
  hands.clear();
  paused = yes;
  guidance.pause(yes);
  hud.paused(yes);
  audio.mute();
  overlay.clear();
  if (yes && film.mode !== 'toy') checkpoint();
  label();
}
function start(saved?: Save) {
  intro = false;
  s = saved ? structuredClone(saved) : fresh(Math.max(Date.now(), (book.checkpoint?.run ?? 0) + 1));
  stopInterview();
  set.company.visible = true;
  room.begin(s.run);
  album = new Album(id, s.run, 'cookie.toWrap');
  film = new Film(audio.play, guidance);
  hands = control();
  if (saved) {
    restore(s, film);
    room.restore(s.prints);
  } else if (book.checkpoint) checkpoint();
  if (film.mode === 'press') ask(s.stats.asked);
  else label();
}
function label() {
  hud.label();
  if (intro) {
    const saved = book.checkpoint;
    hud.update(false, false, 0, 0, '');
    opening(id, saved, saved ? done(saved) : 0, 3, start);
    return;
  }
  current = film.mode;
  document.body.classList.toggle('filming', film.filming);
  const key =
    film.mode === 'auto'
      ? 'automatic'
      : film.wave === 3
        ? 'plan'
        : film.bench
          ? 'practice'
          : film.wave === 2
            ? 'secondTitle'
            : 'assign';
  if (film.mode === 'press') quiz?.redraw();
  else if (film.mode === 'wrap')
    frontPage(
      s,
      album,
      room.notes.map((n) => n.part),
      () => start(),
      () => ask(s.stats.asked)
    );
  const playing = film.mode !== 'press' && film.mode !== 'wrap';
  hud.update(playing, paused, film.wave - 1, done(s), playing ? t('cookie.' + key) : '');
  set.camera.slate.paint(film.slate ? t('cookie.take') : film.mode === 'toy' ? t('cookie.drill') : '');
}
function translate() {
  set.camera.duck.label();
  label();
  room.redraw();
}
chrome(prefs, 'cookie.name', translate);
translate();
$('btn-sound').addEventListener('click', audio.mute);
const canvas = stage.renderer.domElement;
const pos = (event: PointerEvent) => ({ x: event.clientX, y: event.clientY });
canvas.addEventListener('pointerdown', (event) => {
  if (intro || paused || room.open || (!film.play && !film.waitingPrint) || event.button !== 0) return;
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
    if (film.mode === 'plan') checkpoint();
  });
}
// A touch on the 3D set can leave a photograph pin or lift the slate.
// Its compatibility click must not reopen the just-created pin.
canvas.addEventListener(
  'touchend',
  (event) => {
    if (event.cancelable) event.preventDefault();
  },
  { passive: false }
);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && !event.repeat) {
    if (room.open) room.closePin();
    else pause(!paused);
  }
});
window.addEventListener('blur', () => hands.clear());
window.addEventListener('pagehide', (event) => {
  if (!intro && film.mode !== 'toy') checkpoint();
  if (!event.persisted && quiz) stopInterview();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !room.open) pause(true);
});

const plate = document.createElement('div');
plate.className = 'cookie-caption';
$('hud').appendChild(plate);
function updatePlate(q: ReturnType<typeof set.points>) {
  const f = film;
  plate.hidden = room.open || f.enlarged !== undefined || (f.lens !== f.need && f.grab != null);
  const label = t('cookie.' + f.lens);
  if (label !== plate.textContent) plate.textContent = label;
  plate.style.left = q.glass.x + 'px';
  const rim = f.play && f.lens === 'large' && f.need === 'large' && !f.borrowed && !f.food.inTransit && !f.food.ended;
  plate.style.top = (rim ? q.pressure[2].y + keyRadius(q.radius) + 5 : q.glass.y + q.radius * 1.11) + 'px';
}
let last = performance.now();
function advance(delta: number) {
  if (intro) {
    set.draw(film, 0);
    return;
  }
  clock += delta;
  if (film.mode === 'press') {
    insert?.step(clock, delta);
    return;
  }
  if (film.mode !== 'wrap') {
    s.stats.time += delta;
    if (hands.held) hands.tick(set.points());
    film.step(delta, hands.held);
    if (film.pending && !film.frozen) void room.print();
    if (current !== film.mode) {
      // A page can already be restored during this flash, before the paper rises.
      const developed = film.mode === 'flash' && film.wave === 3;
      if (film.mode === 'ready' || film.mode === 'page' || developed) {
        if (developed && film.won) {
          book.record({
            run: s.run,
            shot: 'plan',
            kind: 'got-shot',
            objectives: ['H02', 'I03'],
            data: { attempt: s.takes },
          });
        }
        checkpoint();
      }
      label();
    }
    room.tick(film);
  }
  set.draw(film, delta);
}
function frame(now: number) {
  const elapsed = paused || room.open || !stage.art.ready ? 0 : Math.max(0, (now - last) * 0.001);
  const delta = Math.min(0.075, elapsed);
  last = now;
  if ((!paused && !room.open) || !stage.art.ready) {
    advance(delta);
    stage.render(delta);
    const props = set.points();
    room.locate(film, props);
    updatePlate(props);
    if (!intro && !room.open && film.mode !== 'press' && film.mode !== 'wrap') overlay.draw(film, hands, props);
    else overlay.clear();
    if (!stage.art.ready) {
      stage.art.ready = true;
    }
  }
  requestAnimationFrame(frame);
}
Object.assign(window, {
  __omt: {
    id,
    ...(import.meta.env.DEV
      ? {
          stepFilm() {
            if (!paused && !room.open && stage.art.ready) advance(1 / 30);
          },
        }
      : {}),
    get phase() {
      if (intro) return 'intro';
      return film.mode === 'press' ? 'quiz' : film.mode === 'wrap' ? 'wrap' : 'live';
    },
    get quizAnswer() {
      return quiz?.answer ?? -1;
    },
    get interview() {
      return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length, trial: insert?.sample };
    },
    get saved() {
      return structuredClone(book.checkpoint);
    },
    get stats() {
      return { ...s.stats, done: done(s), takes: s.takes, bites: s.bites };
    },
    get log() {
      return structuredClone(book.forRun(s.run));
    },
    get seconds() {
      return clock;
    },
    get ready() {
      return stage.art.ready;
    },
    get paused() {
      return paused;
    },
    get art() {
      return { loaded: [...stage.art.loaded], ready: stage.art.ready };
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
        mode: intro ? 'intro' : film.mode,
        waitingPrint: film.waitingPrint,
        printReady: film.printReady,
        enlarged: film.enlarged,
        slot: film.slot,
        wanted: film.wanted,
        shutterLit: film.shutterLit,
        sampleVisible: film.sampleVisible,
        directing: film.directing,
        tilted: film.tilted,
        waste: film.waste,
        delivery: film.deliveryAge,
        soggy: m.soggy,
        loose: m.loose,
        cores: m.cores,
        movingDrop: m.movingDrop,
        wave: film.wave,
        pins: film.pins,
        first: film.first,
        selected: film.selected,
        slate: film.slate,
        roll: film.roll,
        discovered: film.seen.size,
        left: m.left,
        stalled: film.stalled,
        inTransit: m.inTransit,
        smooth: m.stomach.smooth,
        split: m.split,
        swallowing: m.swallowing,
        waterProof: m.waterProof,
        pressing: m.pressing,
        ready: m.ready,
        notes: room.notes.map((s) => s.part),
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
        shake: film.shakeHead,
      };
    },
  },
});
requestAnimationFrame(frame);
