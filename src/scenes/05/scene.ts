/** Scene 05 · Ice Duck Rescue. The demonstration has no take book. */
import './scene.css';
import { t } from '../../i18n';
import { Album } from '../../kit/album';
import { opening } from '../../kit/cards';
import { flake, flame } from '../../kit/guidance';
import { $, chrome, closeCard, playHud } from '../../kit/hud';
import { view } from '../../kit/props/iceKitchen';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import { idleHand } from '../../kit/rehearsal';
import { Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { camera } from './camera';
import { wrapCard } from './cards';
import { hands } from './controls';
import { demonstration } from './demonstration';
import { layout, total } from './layout';
import { guided, lesson } from './lessons';
import { nudge } from './nudge';
import { book, develop, exchange, fresh, openLevel, park, retryTake, type Save } from './progress';
import { questions, rounds } from './questions';
import { cause, explanation, goal, id, outcome, type Cause } from './rules';
import { buildSet } from './set';
import { soundEffects } from './sounds';

const waves = Array.from({ length: total }, () => ({ targets: [{}] }));
const run = new Run(waves, 1),
  stage = new Stage($('stage'), view);
const prefs = settings(),
  audible = () => prefs.sound && !run.paused;
const sounds = soundEffects(audible);
const world = await buildSet(stage, sounds, book.checkpoint?.original);
const lens = camera(stage, world, audible, (level) => enter(level));
const { cues } = lens;
const hud = playHud(waves, total, pause, begin);
const bank = questions();
let s = fresh(0),
  album: Album,
  clock = 0,
  last = 0,
  age = 0,
  idle = 0;
let move: ReturnType<typeof nudge> | undefined;
let demo: number | null = null,
  changed = false,
  tip: Cause | null = null;
let quiz: ReturnType<typeof interview> | undefined;
let cast: ReturnType<typeof reporters> | undefined;
let insert: ReturnType<typeof demonstration> | undefined;

function checkpoint() {
  if (s.run) book.write(structuredClone(s));
}
let replyUntil = 0,
  pointToDial = false,
  spoken = '';
function reply(key: string, dial = false) {
  if (demo !== null || run.paused || s.phase === 'album') return;
  spoken = key;
  replyUntil = clock + 2.35;
  pointToDial = dial;
  cues.say(key);
}
function dismissNotes() {
  if (!s.crossingNotes) return;
  delete s.crossingNotes;
  $('ice-notes').hidden = true;
  checkpoint();
}
function greet(i: number) {
  if (demo !== null || run.paused) return;
  dismissNotes();
  idle = 0;
  world.greet(i);
  cues.ping(world.badge(i));
  if (!world.board.actors[i].thaw) return reply(world.melted(i) ? 'ice.play.melt' : 'ice.play.queen');
  if (world.board.gift === i) {
    if (s.released) return reply('ice.play.freed');
    if (!world.melted(i)) return reply('ice.play.carry');
  }
  reply(world.melted(i) ? 'ice.play.outOfIce' : 'ice.play.duck');
}
const hand = hands(stage, run, world, {
  pause,
  checkpoint,
  action,
  greet,
  ping: cues.ping,
  burner() {
    cues.ping(world.burnerPosition(0));
    sounds.chime(279, 417);
    if (s.phase === 'arrange' && s.parked === null) reply('ice.play.burner', true);
    else if (s.phase === 'burn') reply('ice.play.burning');
    else if (s.parked !== null) reply('ice.play.fill');
    else if (s.phase === 'photo') reply('ice.play.cooling');
  },
  released: () => s.released,
  touch(fromKeyboard = false) {
    if (fromKeyboard && !keyboard) {
      keyboard = true;
      pinControls();
    }
    idle = 0;
    dismissNotes();
    cues.clear();
  },
  park(index) {
    if (index === null) s.parked = null;
    else if (!park(s, index)) return false;
    world.park(s.parked);
    tip = null;
    label();
    checkpoint();
    sounds.chime(415, 519);
    return true;
  },
  refused(i) {
    world.refuse(i);
    sounds.chime(243, 157);
  },
  tube(i) {
    cues.ping(world.pipePosition(i));
    reply('ice.play.pipe');
    sounds.chime(252, 171);
  },
  swap(a, b) {
    if (!exchange(s, a, b)) return;
    world.park(s.parked);
    world.exchange(a, b);
    changed = true;
    move = undefined;
    tip = null;
    label();
    idle = 0;
    sounds.chime(346, 441);
    checkpoint();
  },
});
stage.renderer.domElement.addEventListener(
  'pointerdown',
  (e) => {
    if (!run.paused && run.playing && (s.phase === 'burn' || s.phase === 'photo')) hand.react(e.clientX, e.clientY);
  },
  { capture: true }
);

function pause(on: boolean) {
  if (!run.playing) return;
  run.paused = on;
  last = performance.now();
  hand.clear();
  sounds.mute(on);
  if (on) {
    // A modal photo would otherwise leave Resume behind an inert page.
    lens.dismissPreview();
    cues.quiet();
    checkpoint();
  } else {
    sounds.unlock();
    cues.speaker();
    label();
  }
  hud.paused(on);
  hud.update(true, on, s.level, s.wins.length, '');
}
function help() {
  return t(keyboard ? 'ice.controls' : 'ice.touch');
}
function intro() {
  const save = book.checkpoint;
  const level = save?.phase === 'album' || save?.phase === 'wrap' ? total : (save?.level ?? 0);
  opening(id, save, level, total, begin, help());
}
function begin(saved?: Save) {
  closeCard();
  keyboard = false;
  s = saved ?? fresh(Math.max(Date.now(), (book.checkpoint?.run ?? 0) + 1));
  album = new Album(id, s.run);
  lens.clear();
  cues.unlock();
  sounds.unlock();
  run.paused = false;
  if (s.phase === 'wrap') return finish();
  if (s.phase === 'album') return showAlbum();
  reset(!saved);
}
function enter(n: number) {
  if (!run.paused && openLevel(s, n)) reset(guided(n) && n === s.wins.length);
}
let castSize = '',
  keyboard = false;
// A mouse alone doesn't tell us whether a keyboard is in use. Keep
// focus on the Start button if a player tabs into the title card.
function titleHelp() {
  const line = document.querySelector('#modal .controls');
  if (line) line.textContent = help();
}
window.addEventListener('keydown', (e) => {
  if (run.phase !== 'intro' || e.isComposing || e.metaKey || e.altKey || e.ctrlKey || !e.code) return;
  keyboard = true;
  titleHelp();
});
// A tap on the HUD (including a badge or the next arrow) also returns
// the board to touch mode, without moving the selected spoon.
window.addEventListener(
  'pointerdown',
  () => {
    if (!keyboard) return;
    keyboard = false;
    if (run.phase === 'intro') titleHelp();
    cues.keys([]);
  },
  { capture: true }
);
function pinControls() {
  const canChoose = keyboard && demo === null && s.phase === 'arrange';
  const count = world.slots.length - Number(!s.released && world.board.gift !== undefined);
  cues.keys(
    canChoose ? Array.from({ length: count }, (_, i) => ({ key: String((i + 1) % 10), at: world.position(i) })) : []
  );
  world.board.actors.forEach((_, i) => cues.anchor(i, world.badge(i)));
  castSize = stage.fitted;
}
function label() {
  replyUntil = 0;
  pointToDial = false;
  spoken = '';
  lens.label(demo !== null, s.wins.length === total);
  if (s.phase === 'album') return;
  const done = s.phase === 'photo' || s.phase === 'reward';
  const board = world.board;
  const key = done
    ? explanation(s.level, outcome(board, s.materials, s.released).reason, s.original)
    : goal(s.level, s.released, s.original);
  cues.say(demo !== null ? lesson(s.level, demo)?.line || key : s.parked !== null ? 'ice.play.fill' : key, done);
  cues.cast(
    board.actors.map((p) => (p.thaw ? flame : flake)),
    demo === null ? greet : undefined,
    world.hasBadge
  );
  pinControls();
  $('watch').hidden = !guided(s.level) || s.phase !== 'arrange';
  if (s.phase === 'arrange')
    $('next').hidden = demo !== null || (s.parked !== null && s.wins.length < total) || !s.wins[s.level];
}
function reset(watch: boolean, shot?: 'ignite' | 'flash' | 'gold') {
  if (s.phase === 'wrap' || s.phase === 'album') return;
  hand.clear();
  age = idle = 0;
  move = undefined;
  if (watch && s.level === 2 && s.parked === null) s.crossingNotes = true;
  demo = watch ? 0 : null;
  changed = false;
  lens.hud.hidden = false;
  world.set.visible = true;
  const board = layout(s.level, s.original);
  world.load(s.level, watch ? board.start : s.materials, watch ? null : s.parked, s.original);
  tip = s.phase === 'photo' ? cause(board, s.materials, s.released) : null;
  run.open(s.level, 0, watch || s.phase !== 'arrange');
  hud.update(true, false, s.level, s.wins.length, '');
  lens.reset(s, shot === 'ignite');
  $('ice-notes').hidden = watch || !s.crossingNotes;
  label();
  $('rewind').hidden = true;
  // Establish the new pose before the first render, even if this cut
  // happened inside a frame. A sealed tray must never flash a second spoon.
  world.dress(clock, 0, { phase: s.phase, age: 0, released: s.released });
  if (s.phase === 'photo') {
    lens.photo(s, world.actors, outcome(board, s.materials, s.released).right, !!shot, shot === 'gold');
  }
  checkpoint();
}
function action() {
  if (!run.playing || run.paused) return;
  if (demo !== null) return reset(false);
  if (s.phase === 'photo') {
    if (!$('retry').hidden) retry();
    else advance();
    return;
  }
  if (s.phase === 'album') return finish();
  if (s.phase !== 'arrange') return;
  if (s.parked !== null) {
    world.refuse(s.parked);
    cues.ping(world.gap()!);
    cues.say('ice.play.fill');
    sounds.chime(243, 157);
    return;
  }
  delete s.crossingNotes;
  s.phase = 'burn';
  reset(false, 'ignite');
  sounds.chime(164, 224);
}
function retry() {
  if (!run.paused && retryTake(s)) reset(false);
}
function advance() {
  if (run.paused || !s.wins[s.level] || (s.phase !== 'arrange' && s.phase !== 'photo')) return;
  if (s.wins.length === total) {
    s.parked = null;
    world.park(null);
    showAlbum();
  } else if (s.parked === null) enter(s.level + 1);
}
function showAlbum() {
  closeCard();
  hand.clear();
  cues.clear();
  demo = null;
  delete s.crossingNotes;
  s.phase = 'album';
  run.open(s.level, 0, true);
  hud.update(true, false, s.level, total, '');
  lens.hud.hidden = false;
  world.set.visible = true;
  lens.album(s);
  checkpoint();
}
$('ice-camera').onclick = () => {
  if (!run.canMove) return;
  idle = 0;
  reply('ice.play.film');
};
$('next').onclick = advance;
$('retry').onclick = $('redo').onclick = retry;
$('finish').onclick = () => {
  if (!run.paused) finish();
};
$('watch').onclick = () => {
  if (!run.paused) reset(demo === null);
};

function point() {
  const show = demo === null ? null : lesson(s.level, demo);
  if (show?.drag === 1 && !changed) {
    world.exchange(show.to, show.from);
    changed = true;
  }
  $('rewind').hidden = !show?.rewinding;
  cues.clear();
  const tray = world.slots.length - 1;
  if (show) {
    if (show.line && show.line !== spoken) {
      spoken = show.line;
      cues.say(show.line);
    }
    if (show.hand === 'move') cues.point(world.position(show.from), world.position(show.to), show.drag);
    if (show.hand === 'pipe') cues.point(world.pipePosition(1));
    if (show.hand === 'press') cues.point(world.dial());
  } else if (!hand.active && hand.marked < 0) {
    if (pointToDial) cues.point(world.dial());
    else if (s.parked !== null) {
      const beat = idleHand(idle - 0.32);
      if (beat) cues.point(world.gap()!, undefined, 0, beat.alpha);
    } else if (tip) {
      const p =
        tip.kind === 'friend'
          ? world.friendPosition(tip.index)
          : tip.kind === 'path'
            ? world.pathPosition(tip.index, tip.fraction)
            : world.position(tip.index);
      const beat = s.misses >= 2 && idleHand(idle - 0.48);
      if (beat) cues.point(p, undefined, 0, beat.alpha);
      cues.mark(p, tip.kind === 'friend');
    } else if (s.phase === 'arrange') {
      // Give the player time to plan before offering a single gesture.
      const first = s.level === 0;
      const beat = idleHand(idle - (first ? (s.materials[tray] === 'steel' ? 0.95 : 0) : 7));
      if (beat) {
        if (move === undefined) {
          move =
            first && s.materials[tray] === 'wood' ? { from: tray, to: 1 } : nudge(world.board, s.materials, s.released);
        }
        if (move) cues.point(world.position(move.from), world.position(move.to), beat.progress, beat.alpha);
        else cues.point(world.dial(), undefined, 0, beat.alpha);
      }
    }
  }
  return show;
}
function play(dt: number) {
  if (s.phase === 'album' || s.phase === 'wrap') return;
  age += dt;
  if (replyUntil && clock >= replyUntil) label();
  if (!hand.active) idle += dt;
  if (demo !== null) {
    demo += dt;
    if (!lesson(s.level, demo)) return reset(false);
  } else {
    if (s.phase !== 'photo') s.stats.time += dt;
    if (s.phase === 'burn' && age >= world.stop) {
      const first = !s.stamped.some(Boolean);
      const entry = develop(s);
      if (entry) {
        book.record(entry);
        checkpoint();
        if (entry.data?.right) sounds.chime(449, 566, 675, 898);
        else sounds.chime(329, 219);
      }
      return reset(false, first && entry?.data?.clean ? 'gold' : 'flash');
    }
    if (s.phase === 'reward' && age >= (s.level === 5 ? 3.84 : 2.17)) {
      s.released = true;
      s.phase = 'arrange';
      sounds.chime(512, 700, 920);
      return reset(false);
    }
  }
  const show = point();
  // The released duck stays safe. Pick up a spoon from the finished
  // route to show it can be reused, then put it back without a swap.
  let lift = 0;
  if (s.phase === 'reward' && s.level === 5 && age >= 1.46) {
    if (spoken !== 'ice.play.nextCold') {
      spoken = 'ice.play.nextCold';
      cues.say(spoken);
    }
    const beat = Math.min(1, (age - 1.46) / 2.12);
    lift = 5.64 * Math.sin(Math.PI * beat) ** 2;
    const p = world.position(world.liftSlot);
    cues.point(p, { x: p.x, y: p.y - (lift * innerHeight) / 91.5 }, 1);
  }
  world.dress(clock, dt, {
    phase: s.phase,
    age,
    released: s.released,
    show,
    changed,
    lift,
    marked: hand.marked,
    active: hand.active,
  });
  if (castSize !== stage.fitted) pinControls();
}
function finish() {
  run.phase = 'wrap';
  s.phase = 'wrap';
  lens.hud.hidden = true;
  hud.update(false, false, s.level, total, '');
  cues.quiet();
  insert?.hide();
  cast?.hide();
  quiz = undefined;
  world.set.visible = true;
  checkpoint();
  wrapUp();
}
function wrapUp(expanded = false) {
  wrapCard(s, album, bank, begin, () => ask(s.stats.asked), showAlbum, expanded);
}
function ask(n: number) {
  run.phase = 'quiz';
  world.set.visible = false;
  const demo = (insert ??= demonstration(stage, world.get, bank));
  const press = (cast ??= reporters(stage, 17, 8));
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: (mood) => press.pose(n, mood),
    begin: demo.begin,
    play: demo.play,
    observe: demo.observation,
    checkpoint,
    reveal: (right) => (right ? sounds.chime(523, 659, 784) : sounds.chime(329, 219)),
    photo: demo.photo,
    next: () => (n + 1 < rounds.length ? ask(n + 1) : finish()),
    leave: finish,
  });
  reader();
}
function reader() {
  const speech = document.querySelector('#interview .speech');
  if (!speech) return;
  speech.querySelector('.ice-read')?.remove();
  if (!cues.speaker()) return;
  const read = document.createElement('button');
  read.className = 'ice-read';
  read.setAttribute('aria-label', t('ice.listen'));
  read.textContent = '🔊';
  read.onclick = () => {
    if (!cues.speaker()) {
      read.remove();
      return;
    }
    cues.read(speech.querySelector('h2')?.textContent ?? '');
  };
  speech.append(read);
}

// Only the set is static on these pages. The speech controls and photo
// animations are DOM elements, and pressing a button can start play at once.
let still = '';
function redraw() {
  still = '';
}
window.addEventListener('resize', redraw);
document.addEventListener('visibilitychange', redraw);
stage.renderer.domElement.addEventListener('webglcontextrestored', redraw);
function frame(now: number) {
  const dt = document.hidden || run.paused ? 0 : Math.min(0.075, Math.max(0, (now - last) * 0.001));
  last = now;
  clock += dt;
  if (!run.paused) {
    if (run.playing) play(dt);
    else if (run.phase === 'quiz') {
      cast?.update(clock);
      insert?.draw(clock, dt);
    }
    const hold = run.phase === 'intro' || run.phase === 'wrap' || (run.playing && s.phase === 'album');
    const page = hold ? run.phase + s.phase + stage.fitted + '/' + stage.pixelRatio : '';
    if (!hold || page !== still) {
      if (s.phase === 'photo') lens.fit();
      stage.render(dt);
      still = page;
    }
  }
  requestAnimationFrame(frame);
}
document.body.classList.add(id);
// Preview the actual checkpoint without starting the clock or writing a take.
const preview = book.checkpoint ?? s;
world.load(preview.level, preview.materials, preview.parked, preview.original);
const previewPhase = preview.phase === 'wrap' || preview.phase === 'album' ? 'photo' : preview.phase;
world.dress(0, 0, { phase: previewPhase, age: 0, released: preview.released });
lens.hud.hidden = true;
chrome(prefs, 'ice.name', () => {
  hud.label();
  if (run.phase === 'intro') intro();
  else if (run.phase === 'wrap') wrapUp(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
  else if (run.phase === 'quiz') {
    quiz?.redraw();
    reader();
  } else label();
});
$('btn-sound').addEventListener('click', () => {
  sounds.mute(!audible());
  if (!prefs.sound) cues.quiet();
  else sounds.unlock();
  cues.speaker();
  reader();
});
hud.label();
intro();
stage.art.ready = true;
Object.assign(window, {
  __omt: {
    id,
    get ready() {
      return stage.art.ready;
    },
    get art() {
      return { ready: stage.art.ready, loaded: [...stage.art.loaded] };
    },
    get phase() {
      return run.phase;
    },
    get paused() {
      return run.paused;
    },
    get age() {
      return age;
    },
    get cause() {
      return tip && { ...tip };
    },
    get seconds() {
      return clock;
    },
    get wave() {
      return run.phase === 'intro' ? preview.level : s.level;
    },
    get demo() {
      return demo;
    },
    get stats() {
      return { ...s.stats, done: s.wins.length };
    },
    get saved() {
      return structuredClone(book.checkpoint);
    },
    get log() {
      return structuredClone(book.forRun(s.run));
    },
    get prize() {
      return world.prize;
    },
    get trayHeat() {
      return world.trayHeat;
    },
    get hits() {
      return world.hits;
    },
    get grips() {
      return {
        slots: world.slots.map((_, i) => world.position(i)),
        knob: world.dial(),
        gap: world.gap(),
        friends: world.actors.map((_, i) => world.friendPosition(i)),
        burner: world.burnerPosition(0),
        tubes: world.board.tubes.map((_, i) => world.pipePosition(i)),
      };
    },
    get interview() {
      return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length, trial: insert?.trial };
    },
    get quizAnswer() {
      return quiz?.answer ?? -1;
    },
    get pixelRatio() {
      return stage.pixelRatio;
    },
  },
});
last = performance.now();
requestAnimationFrame(frame);
