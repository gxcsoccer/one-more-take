import '../../kit/tabletop.css';
import './scene.css';
import { Group } from 'three';
import { book, fresh, reserve, crossed, status } from './progress';
import { closing } from './press';
import type { Wave } from './load';
import { Stage } from '../../kit/stage';
import { $, chrome, playHud } from '../../kit/hud';
import { guidanceClock } from '../../kit/guidance';
import { opening } from '../../kit/cards';
import { audioBus } from '../../kit/audio';
import { Clapper } from '../../kit/props/clapper';
import { t } from '../../i18n';
import { settings } from '../../kit/save';
import { light, scenery, stock, v } from './props';
import { cup, van } from './van';
import { bridge, travel } from './bridge';
import { cargo } from './cargo';
import { crew } from './crew';
import { company } from './company';
import { contacts, hands } from './hands';
import { manifest } from './manifest';
import { Loading, mix, smooth } from './load';

document.body.classList.add('van', 'tabletop');
document.body.setAttribute('aria-busy', 'true');
const prefs = settings(),
  audio = audioBus();
let film = book.checkpoint ?? fresh(Date.now());
let phase: 'intro' | 'live' | 'quiz' | 'wrap' = 'intro';
const sound = (n: string, r?: number) => void audio.play(n, r);
let timing = guidanceClock();
timing.pause(true);
const current = () => new Loading(sound, film.done >= 3 ? 1 : ((film.done + 1) as Wave), film.deal, timing);
let c = current();
let press: ReturnType<typeof closing> | undefined;
let again = () => {};
const camera = (a: number) => {
  if (phase === 'quiz' || phase === 'wrap') {
    const height = Math.max(56, 79 / a);
    return {
      pos: v(12, 73, 244),
      width: height * a,
      height,
      centreX: height * a * 0.168 - (press?.status?.round === 2 ? 11.7 : press?.status?.round === 1 ? 4.5 : 0),
      centreY: 9.16,
    };
  }
  const read = smooth(c.eye),
    pour = c.pouring;
  // Frame both inlets before the jug can be picked up. On the first
  // van keep that very shot through either pour and the driver's catch.
  const lift =
    c.lesson && c.read !== undefined
      ? c.wet
        ? 1 - smooth((c.time - c.landed) / 0.71)
        : 1
      : pour && pour.target !== 1
        ? smooth(pour.time / 0.68) * (1 - smooth((pour.time - 2.85) / 1.18))
        : 0;
  const wide = Math.max(62.4, (c.planning ? 83.2 : 91.8) / a);
  const eye = cup.clone().add(v(1.56, 11.872667, 49.627));
  const focal = eye.y;
  eye.y += (1 - c.level) * 14;
  const road = c.shooting === 'spill',
    movie = travel(c);
  const follow = c.shooting === 'bridge' ? smooth((c.film - 2.87) / 2.57) : 0;
  const height = mix(
    mix(wide + lift * 5.25, road ? Math.max(68, 115 / a) : Math.max(92 - 14 * follow, (143 - 28 * follow) / a), movie),
    (Math.max(13.112, 15 / a) * eye.z) / 49.627,
    read
  );
  return {
    pos: v(14 - 9 * movie, 85 - (road ? 4 : 24) * movie, 244 + 27 * movie).lerp(eye, read),
    width: height * a,
    height,
    centreX:
      read * eye.x +
      movie * (road ? 5 : c.shooting === 'barrier' ? -71.87 : follow * 77.52) -
      (c.planning ? 0 : 1.3) * (1 - read) * (1 - movie),
    centreY: mix(
      mix(7.433 + lift * (c.lesson ? 2.39 : 4.72), road ? 10.4 : 25.2, movie),
      eye.y + ((focal - eye.y) * eye.z) / (eye.z - cup.z),
      read
    ),
  };
};
const stage = new Stage($('stage'), camera);
let paused = false,
  title = () => {},
  reset = () => {};
function pause(on: boolean) {
  reset();
  paused = on;
  timing.pause(paused || (phase !== 'live' && phase !== 'quiz'));
  hud.paused(on);
  label();
}
const hud = playHud([], 3, pause, () => again());
const slate = new Clapper(stage, { x: -25.98, turn: -0.252, z: 44.29, rest: 0.455, ready: 0.55 }, () => '');
function label() {
  hud.label();
  hud.update(phase === 'live', paused, c.wave - 1, film.done, phase === 'live' ? t('van.name') : '');
  document.title = t('van.name') + ' · ' + t('title');
}
chrome(prefs, 'van.name', () => {
  label();
  if (phase === 'intro') title();
  else if (phase !== 'live') press?.redraw();
});
label();
window.addEventListener('keydown', (e) => {
  if (phase === 'live' && e.code === 'Escape') pause(!paused);
});
async function start() {
  const [hang] = await Promise.all([stock(stage), stage.dress(false), slate.dress()]);
  const back = scenery(stage.scene, hang);
  light(stage, camera, back.stage);
  let marks: ReturnType<typeof contacts>;
  let world: ReturnType<typeof mount>;
  let now = 0,
    call = '',
    lastClap = c.clapped,
    selected = '';
  function mount() {
    const set = new Group();
    stage.scene.add(set);
    const l = van(set, hang, c);
    const slips = manifest(set, stage, hang, l, c, film.notes);
    const perform = company(l, c),
      act = crew(l, c),
      load = cargo(stage, l, c, hang),
      trip = bridge(set, hang, back, l, c);
    marks = contacts(stage, l, slate.grip, slips);
    const controls = hands(
      stage,
      l,
      c,
      () => marks,
      () => paused || phase !== 'live',
      advance
    );
    reset = controls.reset;
    lastClap = c.clapped;
    selected = JSON.stringify(c.booking.slips);
    return { set, l, slips, perform, act, load, trip, controls };
  }
  function enter(next: typeof phase) {
    phase = next;
    timing.pause(paused || (phase !== 'live' && phase !== 'quiz'));
    label();
  }
  function fit(begin = true) {
    if (world) {
      world.controls.dispose();
      stage.scene.remove(world.set);
      timing.dispose();
      timing = guidanceClock();
      timing.pause(true);
      c = current();
    }
    if (c.planning) {
      Object.assign(c.booking.slips, film.slips);
      c.booking.fault = film.fault;
      if (film.fault) c.booking.returned = c.clock;
    }
    world = mount();
    if (begin) beginTake();
  }
  function beginTake() {
    if (film.done === 3) press!.intro();
    else enter('live');
  }
  function advance() {
    if (c.canAdvance && film.done === c.wave) fit();
  }
  again = () => {
    const deal = (((film.deal % 6) + 1 + Math.floor(Math.random() * 5)) % 6) + (film.deal < 6 ? 6 : 0);
    film = fresh(Math.max(film.run + 1, Date.now()), deal);
    book.write(film);
    press?.close();
    pause(false);
    fit();
  };
  press = closing(stage, { save: () => film, begin: again, enter, loader: () => c, van: () => world.l });
  fit(false);
  title = () =>
    opening(film.done === 2 ? 'van.plan' : 'van', book.checkpoint, status()?.done ?? 0, 4, (saved) => {
      if (!saved && book.checkpoint) return again();
      book.write(film);
      beginTake();
    });
  title();
  function frame(ms: number) {
    const dt = Math.min(0.1, (ms - now) / 1000);
    now = ms;
    audio.mute(paused || !prefs.sound);
    if (!paused && !document.hidden) {
      const { l, trip, perform, act, load, controls, slips } = world;
      const busy = c.moving;
      if (phase === 'live' || phase === 'quiz') c.update(dt, controls.count > 0);
      if (busy && !c.moving) timing.progress();
      if (phase === 'live' && c.planning) {
        const placed = JSON.stringify(c.booking.slips);
        if (placed !== selected || film.fault !== c.booking.fault) {
          selected = placed;
          reserve(film, c);
        }
      }
      // The arrow only changes the set. Once the van reaches the quay,
      // a dropped tab must resume after this take, even before the tap.
      if (phase === 'live' && c.arrived && film.done < c.wave) crossed(film, c);
      // The projected marks below belong to the last frame the
      // player saw. Don't reframe until the last finger lifts.
      if (!controls.count) stage.reframe(camera);
      if (phase === 'quiz') press?.update();
      trip.ride();
      perform();
      load(dt);
      act();
      trip.after();
      slips?.draw();
      const replay = c.canAdvance;
      const called = c.ready || replay;
      const paint = replay ? '➜' : called ? t('van.action') : '';
      if (paint !== call) {
        call = paint;
        slate.paint(call);
      }
      if (c.clapped !== lastClap) {
        lastClap = c.clapped;
        slate.clap();
      }
      const shake = (1 - smooth((c.time - c.rejectedClap) / 0.98)) * Math.sin((c.time - c.rejectedClap) * 24);
      slate.place(replay ? 35.87 : (c.planning ? -25.98 : -28.39) + shake, replay ? 43 : c.planning ? 44.29 : 53.15);
      const visible = c.lesson
        ? called || (c.lesson.shutting > 0 && c.lesson.shutting < 0.52)
        : (!c.shooting && !c.run && !c.reading) || replay;
      slate.update(dt, c.time, phase === 'live' && visible, called);
      const point = slate.lay(called ? 0.16 : 1.48 - Math.abs(shake) * 0.53);
      marks = contacts(stage, l, point, slips);
      if (phase === 'live') controls.hints();
      else if (phase !== 'intro') {
        l.red.visible = press?.status?.round === 2;
        l.copper.visible = l.red.visible;
        l.bag.visible = press?.status?.round === 0;
        l.jug.visible = press?.status?.round === 1;
        l.shadows.forEach((s) => (s.visible = false));
      }
      stage.render(dt);
    }
    requestAnimationFrame(frame);
  }
  stage.art.ready = true;
  document.body.removeAttribute('aria-busy');
  frame(0);
  Object.assign(window, {
    __omt: {
      id: 'van',
      ready: true,
      art: stage.art,
      get seconds() {
        return c.age;
      },
      get phase() {
        return phase;
      },
      get interview() {
        return press?.status;
      },
      get answer() {
        return press?.answer;
      },
      get evidence() {
        return book.forRun(film.run);
      },
      get marks() {
        return marks;
      },
      get state() {
        const r = c.pouring;
        return {
          time: c.time,
          age: c.age,
          held: world.controls.count,
          phase,
          done: film.done,
          photos: press?.photos,
          runId: film.run,
          cards: c.booking.order,
          selected: c.booking.picked,
          notes: c.booking.notes,
          saved: film.notes,
          fault: c.run?.fault ?? c.booking.fault,
          pan: c.onPan,
          panGrams: c.panGrams,
          payload: c.payload,
          start: c.lesson?.start,
          showing: c.lesson?.mass ?? c.grams,
          refusing: c.refusing,
          wrongShape: c.lesson?.mismatch,
          closing: c.lesson?.shutting,
          waiting: c.lesson?.waiting,
          busy: c.moving,
          pumping: c.pumping,
          unloading: c.unloading,
          retake: c.retake?.cause,
          retakeAge: c.retake?.age,
          cylinder: c.cylinder,
          refill: c.topUp,
          returning: c.returning,
          firstPair: c.firstPair,
          capacities: c.tanks.map((t) => t.capacity),
          grip: c.held,
          hover: c.grip?.hover,
          pause: paused,
          zero: c.zero,
          canAdvance: c.canAdvance,
          inviting: c.inviteTare,
          tapHint: c.tareHint?.down,
          grams: c.grams,
          scaleBusy: c.scaleBusy,
          boot: c.boot,
          seated: c.seated,
          turns: c.turns,
          other: c.other,
          read: c.read,
          eye: c.eye,
          level: c.level,
          glass: c.glass,
          panic: c.panic,
          clock: c.clock,
          idle: c.idle,
          run: c.run?.cue,
          deal: c.deal,
          slips: c.booking.slips,
          wave: c.wave,
          reading: c.reading,
          aimed: c.aimed,
          pour: r?.target,
          tilt: r?.tilt,
          amount: r?.amount,
          water: c.water,
          spill: r?.spilled,
          catching: c.lesson?.catching,
          overflow: c.lesson?.overflow,
          total: r?.total,
          wet: c.wet,
          air: c.air,
          locked: c.locked,
          ml: c.wind.volume,
          wind: c.wind.content,
          breeze: c.breeze,
          filled: c.wind.filled,
          samples: c.samples,
          firstRead: c.firstRead,
          gate: c.gate,
          shut: c.shut,
          bagGrams: c.bagGrams,
          full: c.full,
          ready: c.ready,
          goal: c.goal,
          shooting: c.shooting,
          film: c.film,
          previous: c.previous,
          takes: c.takes,
          cause: c.feedback?.cause,
        };
      },
    },
  });
}
await start();
