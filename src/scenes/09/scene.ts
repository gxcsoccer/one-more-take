import '../../kit/tabletop.css';
import './scene.css';
import * as T from 'three';
import { t } from '../../i18n';
import { $, chrome, playHud } from '../../kit/hud';
import { node, project } from '../../kit/props/tabletop';
import { Stage } from '../../kit/stage';
import { Clapper } from '../../kit/props/clapper';
import { guidanceClock } from '../../kit/guidance';
import { viewfinder } from '../../kit/props/wings';
import { audioBus } from '../../kit/audio';
import { Album } from '../../kit/album';
import { book, fresh, id, recordPair, replay } from './progress';
import { closing, confirmTake, openShoot } from './press';
import { ShootDays, interviewSet, type Phase } from './shoot';
import { handleDay, firstFrame, moonFrame, type Day } from './days';
import { elbow, focusProps } from './focus';
import { settings } from '../../kit/save';
import { clamp, dist, smooth, tip, type Point } from '../../sim/grow';
import { type CloseUp, bud, drinking, faceTip, type Role } from './take';
import { centre, interviewView, intoAir, intoGlass, scale, screen, shot, soil, stem } from './space';
import { loadProps } from './props';
import { greenhouse } from './set';
import { crew } from './crew';
import { star } from './star';
import { fibres } from './fibre';
import { foliage } from './leaves';
import { earth } from './soil';
import { sap } from './sap';
import { rushes } from './print';
import { portraitMark } from './goal';
import { gestures } from './gestures';

document.body.classList.add('plant', 'tabletop');
document.body.setAttribute('aria-busy', 'true');
const stage = new Stage($('stage'), (a) => shot(a));
const board = stage.renderer.domElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sound = audioBus();
const prefs = settings();
const fingers = new Set<number>();
let owner: number | undefined;
let paused = false;
let film = book.checkpoint ?? fresh(Date.now());
let reel = new Album(id, film.run, 'plant.album');
let shoot = new ShootDays(film, reel);
let phase: Phase = 'intro';
let press: ReturnType<typeof closing> | undefined;
let c = shoot.actor(handleDay(film.done + 1));
let clock: ReturnType<typeof guidanceClock> | undefined;
function setActor(actor: CloseUp) {
  clock?.dispose();
  c = actor;
  clock = guidanceClock();
  clock.pause(paused);
  c.guide = clock;
}
let elapsed = 0;
let then = 0;
let openingCard = () => {};
const hud = playHud([], 3, pause, restart);
const slate = new Clapper(stage, { x: -27.75, z: 38.9, turn: -0.18, rest: 0.55, ready: 0.66 }, () => '');
const world = new T.Group();
stage.scene.add(world);
const radius = 4.3;
const finder = viewfinder(stage, world, radius);
function resetHand() {
  c.up(true);
  fingers.clear();
  owner = undefined;
}
function pause(on: boolean) {
  if (phase !== 'live') return;
  resetHand();
  paused = on;
  clock?.pause(paused);
  shoot.pauseClock(paused);
  sound.mute(on);
  hud.paused(paused);
  then = performance.now();
  label();
}
function take(day: Day) {
  resetHand();
  phase = 'live';
  shoot.startClock();
  setActor(shoot.actor(day));
  then = performance.now();
  label();
}
function restart() {
  press?.close();
  shoot.saveTime(true);
  film = replay(film);
  reel = new Album(id, film.run, 'plant.album');
  shoot = new ShootDays(film, reel);
  book.write(film);
  take(1);
}
function title() {
  if (c.testing) return t(c.proof?.choosing ? 'plant.choose' : 'plant.follow');
  return t('plant.day' + c.day);
}
function label() {
  hud.label();
  hud.update(phase === 'live', paused, c.day - 1, film.done, phase === 'live' ? title() : '');
  board.setAttribute('aria-label', title());
  document.title = t('plant.name') + ' · ' + t('title');
}
chrome(prefs, 'plant.name', () => {
  label();
  if (phase === 'intro') openingCard();
  else if (phase !== 'live') press?.redraw();
});
label();
const play = (name: string, rate = 1) => {
  if (prefs.sound && !paused) void sound.play(name, rate);
};
const toScreen = (o: T.Object3D) => project(stage, o);
const at = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });

async function start() {
  const [models] = await Promise.all([loadProps(stage), finder.load, slate.dress(), stage.dress(false)]);
  const light = greenhouse(stage, models);
  const corner = finder.frame.children[2];
  const rail = new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  finder.frame.traverse((m) => {
    if (m instanceof T.Mesh) m.material = rail;
  });
  const blink = new T.MeshBasicMaterial({
    color: 0xffeaca,
    transparent: true,
    opacity: 0.86,
    depthTest: false,
    depthWrite: false,
  });
  corner.traverse((o) => {
    if (o instanceof T.Mesh) o.material = blink;
  });
  const goal = portraitMark(finder.frame);
  let showingGoal = false;
  const flower = star(world, models['plant-flower']);
  const crewStand = new T.Group();
  world.add(crewStand);
  const cast = crew(crewStand, models, stage.camera.position);
  const matte = document.createElement('div');
  matte.className = 'plant-matte';
  matte.hidden = true;
  $('hud').append(matte);
  const leaves = foliage(world, models['plant-canopy']);
  const focusOn = focusProps(world, models['plant-loupe']);
  const grow = fibres(world);
  const answer = gestures(stage, world, models['plant-drip'], $('hud'));
  const print = rushes(stage, world, models['heat-photo'], (actor, src) => {
    if (actor === c && phase === 'live') shoot.expose(actor, src);
  });
  const ground = earth(world);
  const flow = sap(world, models['plant-drip'], leaves.vein, flower.kernel);
  const gaze = new T.Vector2();
  let boardCentre = slate.grip;
  function reporters() {
    if (!press)
      press = closing(stage, {
        save: () => film,
        reel: () => reel,
        begin: restart,
        sound: play,
        enter(mode) {
          resetHand();
          if (mode === 'quiz') shoot.startClock();
          else shoot.saveTime(true);
          if (phase === 'live' || phase === 'intro') c = interviewSet(film.plant!);
          clock?.dispose();
          clock = undefined;
          phase = mode;
          hud.update(false, false, 2, 3, '');
          then = performance.now();
        },
        target(i) {
          if (i === 0) return soil(c.plant.water[1].contact ?? c.plant.water[1], 0.55);
          if (i === 1) return stem({ x: 2, y: -65 }, 1.1);
          if (i === 2) return leaves.vein(c.plant.leaves[0], 0.82);
          return flower.petal();
        },
      });
    return press;
  }
  openingCard = () =>
    openShoot((saved) => {
      if (!saved) restart();
      else if (saved.done === 3) reporters().intro();
      else take(handleDay(saved.done + 1));
    });
  function marks() {
    const p = c.plant;
    return {
      bud: screen(stage, soil(bud(p), 0.32)),
      root: screen(stage, soil(tip(p.roots[0].path))),
      springs: p.water.filter((_, i) => i !== 1).map((w) => screen(stage, soil(w))),
      cuts: [
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ].map((q) => screen(stage, soil(q))),
      tips: p.roots.map((r) => screen(stage, soil(tip(r.path)))),
      prongs: c.newTips.map((q) => screen(stage, soil(q))),
      card: toScreen(cast.card),
      red: toScreen(cast.trigger),
      stone: p.level.rocks.map((q) => screen(stage, soil(q))),
      stem: toScreen(flower.root),
      frame: screen(stage, centre(c.frame)),
      stalk: screen(stage, stem({ x: 0, y: -49 })),
      leaves: p.leaves.map((l) => screen(stage, leaves.vein(l, 0.86))),
      duck: toScreen(cast.face),
      sun: screen(stage, new T.Vector3(c.heat?.sunX ?? -20.24, 35.91, 11.4)),
      wall: print.hung.filter((x) => x.pin.visible).map((x) => toScreen(x.pin)),
      camera: toScreen(cast.box),
      slate: boardCentre,
      light: toScreen(node(models['plant-slider'], 'Daylight')),
      slider: toScreen(node(models['plant-slider'], 'Grip')),
      kink: screen(stage, elbow(c)),
      routes: [1, 2].map((i) => screen(stage, soil(p.water[i]))),
    };
  }
  type Contact = { role: Role; side?: number; handle?: Point; blade?: number };
  function pick(q: Point): Contact {
    const m = marks(),
      p = c.plant;
    const u = dist(screen(stage, soil({ x: 0, y: 0 })), screen(stage, soil({ x: 10, y: 0 }))) / 0.78;
    const near = (a: Point, r: number) => dist(q, a) < Math.max(24, r * u);
    if (near(m.slate, 4.85) || slate.hit(q.x, q.y)) return { role: 'slate' };
    const pos = intoGlass(stage, q);
    if (c.testing) {
      if (c.proof) {
        for (const [i, end] of m.routes.entries()) if (near(end, 4.13)) return { role: 'route', side: i + 1 };
        if (Math.abs(pos.x) < 184 && pos.y > 5 && pos.y < 165) {
          const path = c.proof.negative.water;
          for (const i of [1, 2])
            if (path[i].route?.some((x) => x.s > 32 && dist(x, pos) < 21)) return { role: 'route', side: i };
        }
      }
      return { role: 'table' };
    }
    if (cast.card.visible && c.predictionReady && (near(m.card, 4.32) || stage.hit(q.x, q.y, cast.card)))
      return { role: 'card' };
    if (c.heat && near(m.sun, 5.65)) return { role: 'sun' };
    if (c.heat) {
      const nearest = m.leaves.reduce((n, v, i) => (dist(v, q) < dist(m.leaves[n], q) ? i : n), 0);
      if (near(m.leaves[nearest], 3.32)) return { role: 'leaf', side: p.leaves[nearest].side, blade: nearest };
    }
    if (c.elbow > 0.12 && near(m.kink, 4.13)) return { role: 'kink' };
    // A fingertip can straddle the glass edge. Measure in CSS pixels,
    // including on a small screen or a day with an unusually tall plant.
    const handles = c.heat ? c.newTips : [...c.newTips, bud(p)];
    const points = c.heat ? m.prongs : [...m.prongs, m.bud];
    let closestTip,
      distance = Infinity;
    for (const [i, pt] of points.entries()) {
      const d = dist(pt, q);
      if (d < distance) {
        distance = d;
        closestTip = handles[i];
      }
    }
    if (closestTip && distance <= Math.max(32, 2.53 * u)) return { role: 'root', handle: closestTip };
    if (Math.abs(pos.x) <= 202 && pos.y >= -12 && pos.y < 184) return { role: 'soil', handle: closestTip };
    for (const [i, h] of print.hung.entries())
      if (h.pin.visible && near(toScreen(h.pin), 4.1)) return { role: 'print', side: i + 1 };
    if (print.rig.visible && near(toScreen(print.rig), 6.21)) return { role: 'print' };
    // Use the turned mesh and the same live vein as the beads. Drooping
    // or folding a leaf must not leave its hit area behind in the air.
    const closest = m.leaves.map((pt, i) => ({ i, d: dist(pt, q) })).sort((a, b) => a.d - b.d);
    for (const { i, d } of closest) {
      const hit = leaves.leaves[i].shapes.some((shape) => stage.hit(q.x, q.y, shape));
      if (hit || (near(m.leaves[i], 3.3) && d < Math.min(dist(q, m.stem), dist(q, m.stalk))))
        return { role: 'leaf', side: p.leaves[i].side, blade: i };
    }
    if (near(m.stem, 6.3)) return { role: 'stem' };
    if (near(m.stalk, 2.46)) return { role: 'stalk' };
    // The flash's additive halo is much larger than its brass housing.
    if (
      (cast.trigger.visible && (dist(q, toScreen(cast.trigger)) < 39 || stage.hit(q.x, q.y, cast.trigger))) ||
      near(m.camera, 5.75) ||
      near(toScreen(cast.flash), 2.7) ||
      near(toScreen(cast.lens), 2.64)
    )
      return { role: 'camera' };
    if (near(m.duck, 7.1) || near({ x: m.duck.x + 2 * u, y: m.duck.y + 7 * u }, 7)) return { role: 'duck' };
    for (let i = m.leaves.length - 1; i >= 0; i--)
      if (near(m.leaves[i], 4.1)) return { role: 'leaf', side: p.leaves[i].side, blade: i };
    if (near(m.slider, 3.72) || near(m.light, 8.3) || stage.hit(q.x, q.y, models['plant-window']))
      return { role: 'light' };
    if (p.shoots[0].path.some((pt) => near(screen(stage, stem(pt)), 2.7))) return { role: 'stalk' };
    return { role: 'table' };
  }
  let previousSound = -1,
    growth = 0;
  function move(q: Point) {
    const g = c.grip;
    if (!g) return;
    c.drag(
      q,
      ['stem', 'stalk', 'leaf', 'kink'].includes(g.role) ? intoAir(stage, q, g.start, g.anchor) : intoGlass(stage, q)
    );
    const d = c.plant.drag;
    if (!d || d.blocked || d.kind === 'ready') return;
    const path = d.root?.path ?? d.shoot!.path;
    const length = tip(path).s - g.anchorLength;
    if (length - growth > 17 && c.time - previousSound > 0.122) {
      previousSound = c.time;
      growth = length;
      play(d.root ? 'stir' : 'grow', (d.root ? 0.79 : 0.92) + clamp(length / 207) * 0.59);
    }
  }
  board.addEventListener('pointerdown', (e) => {
    if (phase !== 'live' || paused || e.button !== 0) return;
    board.setPointerCapture(e.pointerId);
    fingers.add(e.pointerId);
    if (owner !== undefined || shoot.change || shoot.ringCloseUp || c.exposure?.staging) return;
    owner = e.pointerId;
    const q = at(e);
    const hit = pick(q);
    c.down(hit.role, q, hit.side, hit.handle, hit.blade);
    if (hit.role === 'print' && hit.side) print.zoom(hit.side - 1, elapsed);
    else print.putBack();
    board.style.cursor = 'grabbing';
    growth = 0;
    previousSound = -1;
    if (hit.role === 'duck') play('quack', 1.09);
    else if (hit.role === 'light' || hit.role === 'leaf') play('hop', 1.22);
    else if (hit.role !== 'table') play('grip', 1.14);
  });
  board.addEventListener('pointermove', (e) => {
    if (paused || phase !== 'live' || shoot.change) return;
    if (owner === e.pointerId) move(at(e));
    else if (owner === undefined && e.pointerType === 'mouse')
      board.style.cursor = pick(at(e)).role === 'table' ? 'default' : 'grab';
  });
  function clap(confirmed = false) {
    const next = shoot.clap(c, confirmed);
    if (next === 'confirm') {
      // The modal owns focus. Keep the current day and the hand's
      // demonstration still until either answer, including Escape.
      paused = true;
      clock?.pause(true);
      shoot.pauseClock(true);
      sound.mute(true);
      confirmTake((yes) => {
        paused = false;
        sound.mute(false);
        clock?.pause(false);
        shoot.pauseClock(false);
        then = performance.now();
        if (yes) clap(true);
        else label();
      });
    } else if (next) {
      setActor(next);
      then = performance.now();
      label();
    }
  }
  function lift(e: PointerEvent) {
    fingers.delete(e.pointerId);
    if (owner !== e.pointerId) return;
    if (e.type === 'pointerup') move(at(e));
    const tappedSlate = e.type === 'pointerup' && c.grip?.role === 'slate' && !c.grip.moved && fingers.size === 0;
    c.up(e.type !== 'pointerup');
    // A day-one shutter fires on release, between animation frames.
    // Expose that frame here, even if the tab closes before the next one.
    if (shoot.commit(c)) draw(0);
    if (tappedSlate) clap();
    owner = undefined;
    board.style.cursor = 'default';
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) board.addEventListener(name, lift);
  board.oncontextmenu = (e) => e.preventDefault();
  addEventListener('blur', resetHand);
  addEventListener('resize', resetHand);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) shoot.saveTime();
    resetHand();
    then = performance.now();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') pause(!paused);
  });

  let previous: CloseUp | undefined;
  let lastClap = -1,
    lastPerk = -1,
    lastMiss = -1,
    lastBump = -1,
    lastDrink = -1,
    finale = false;
  let firstSeed = false;
  let replayBoard = '';
  let pair = 0,
    caption = '';
  function draw(dt: number) {
    const p = c.plant;
    const focus = centre(c.frame);
    if (c.night) focus.x -= 4.55;
    const live = phase === 'live';
    const inspect = phase === 'quiz' ? press?.update(dt, elapsed) : undefined;
    if (live && caption !== title()) {
      caption = title();
      label();
    }
    const push = reduced.matches ? 0 : smooth(c.shot / 0.97) * (1 - smooth((c.shot - 2.1) / 1.31));
    const extra = c.day === 1 ? 0 : Math.max(6, focus.y - 31);
    const peek = reduced.matches ? Number(c.preview > 0.5) : c.preview;
    const opening = live ? shoot.ringCloseUp : 0;
    const rings = reduced.matches ? Number(opening > 0.5) : opening;
    const seeds = c.hungryPreview && peek > 0;
    const lens = rings ? centre(faceTip(p)) : seeds ? flower.root.position.clone() : focus;
    // Hold the whole glass in frame while the new intake answers.
    const curl =
      live && !c.testing && !c.cameraAnswer && !seeds && !c.preview && !c.poolCue ? (c.heat?.detail ?? 0) : 0;
    const close = reduced.matches ? Number(curl > 0.51) : curl;
    // Frame the change in the glass together with its effect on the
    // leaves. In the tight leaf shot both old pools used to dry offscreen.
    const glass = close ? soil({ x: 0, y: 42 }) : undefined;
    const interviewing = phase === 'quiz' || phase === 'wrap';
    stage.reframe((a) =>
      interviewing
        ? interviewView(a, centre(tip(c.plant.shoots[0].path)))
        : glass
          ? shot(a, 0.65 * close, glass, extra * (1 - close))
          : shot(a, Math.max(rings, peek, push * (c.night ? 0.85 : 1)), lens, extra * (1 - rings))
    );
    crewStand.visible = !interviewing;
    const look = c.grip?.at;
    const face = screen(stage, flower.root.position);
    const target = look
      ? new T.Vector2(clamp((look.x - face.x) / 115, -1, 1), clamp((face.y - look.y) / 127, -1, 1))
      : c.needsWater || c.testing
        ? new T.Vector2(0.37 * Math.sin(c.time * 1.7), -1)
        : c.needsLight
          ? new T.Vector2(-1, 0.24 + 0.33 * Math.cos(c.time * 2.41))
          : new T.Vector2(0.68 * Math.cos(c.time), 0.56 * Math.sin(c.time * 0.91));
    if (c.bump?.kind === 'light' && c.time - c.bump.at < 3.85) {
      const leaf = p.leaves.find((l) => !l.lit) ?? p.leaves[0];
      const at = screen(stage, leaves.vein(leaf, 0.87));
      target.set(clamp((at.x - face.x) / 62, -1.6, 1.6), -1.85);
    } else if (!look && c.time - c.firstKernel < 1.37) target.set(-0.3, 1.18);
    gaze.lerp(target, 1 - Math.exp(-dt * 13));
    light(c, reduced.matches);
    flower.update(c, gaze, reduced.matches);
    leaves.update(c, reduced.matches);
    grow(p, c.pose, c.heat && !c.testing ? c.heat.oldCount : 0);
    focusOn(c, reduced.matches, inspect);
    ground(c, reduced.matches);
    flow(c, reduced.matches);
    cast.update(c, reduced.matches, leaves.vein, flower.kernel);
    if (cast.trigger.visible) {
      // Keep the red surface itself at least 64 CSS pixels across.
      const edge = cast.trigger.localToWorld(new T.Vector3(1.11, 0, 0));
      const size = dist(toScreen(cast.trigger), screen(stage, edge));
      // Both setups use the same projected shutter, independent of zoom.
      const target = clamp(window.innerHeight * 0.055, 31, 39);
      cast.trigger.scale.multiplyScalar(target / Math.max(1, size));
    }
    if (previous !== c) {
      previous = c;
      firstSeed = false;
      lastClap = lastPerk = lastMiss = lastBump = lastDrink = -1;
      finale = false;
      pair = 0;
    }
    if (c.proof && c.proof.results.length === 2 && c.proof.attempts > pair) {
      recordPair(film, c.proof.results);
      pair = c.proof.attempts;
    }
    if (c.firstKernel >= 0 && !firstSeed) {
      play('wake', 1.65);
      firstSeed = true;
    }
    if (c.sip && c.sip.at > lastDrink) {
      lastDrink = c.sip.at;
      play('hop', 1.55);
    }
    if (c.shot > 2.83 && !finale) {
      finale = true;
      play('quack', 1.28);
    }
    if (c.clap > lastClap) {
      lastClap = c.clap;
      slate.clap();
      play('clap');
    }
    if (c.perk > lastPerk) {
      lastPerk = c.perk;
      play('wake');
    }
    if (c.miss > lastMiss) {
      lastMiss = c.miss;
      play('quack', 0.8);
    }
    if (c.bump && c.bump.at > lastBump) {
      lastBump = c.bump.at;
      if (c.bump.kind === 'stone') play('hit', 0.83);
      else if (c.bump.kind === 'dry') play('hiss', 1.47);
      else play('shrink', 1.18);
    }
    const next = c.photo !== undefined;
    const badge = next ? '➜' : '↻';
    if (badge !== replayBoard) {
      slate.paint(badge);
      replayBoard = badge;
    }
    const called = c.time - c.clap < 0.95 || next || c.demonstrationTarget === 'slate';
    slate.update(dt, c.time, live && !opening, called);
    boardCentre = slate.lay(0.16 + 0.23 * (1 - smooth((c.shot - 3.6) / 0.64)));
    // The board rises when the retry hand appears. Project the grip
    // after moving it, so even the very first ring follows this frame.
    if (live) answer(c, reduced.matches, marks());
    finder.frame.position.copy(focus);
    print.wall(reel.takes, live ? c.day : 4, elapsed);
    const peg = shoot.change?.from === c.day ? smooth(shoot.change.age / 1.06) : 0;
    const shutter = print.update(c, flower.root.position, reduced.matches, () => play('clap', 1.49), peg);
    finder.frame.visible =
      live &&
      !seeds &&
      rings < 0.3 &&
      !c.testing &&
      (!c.night?.missed || peek > 0) &&
      (!c.heat || c.ready || peek > 0) &&
      c.shot < 0 &&
      !shutter;
    const crop = c.night ? moonFrame : firstFrame;
    finder.frame.scale.set((crop.halfWidth * scale) / radius, (crop.halfHeight * scale) / radius, 1.93);
    showingGoal = goal(c);
    matte.hidden = peek <= 0;
    if (!matte.hidden) {
      const a = seeds
        ? screen(stage, lens.clone().add(new T.Vector3(-9.6, 9.6, 0)))
        : toScreen(finder.frame.children[0]);
      const b = seeds
        ? screen(stage, lens.clone().add(new T.Vector3(9.6, -9.6, 0)))
        : toScreen(finder.frame.children[2]);
      Object.assign(matte.style, {
        borderRadius: seeds ? '50%' : '0',
        left: a.x + 'px',
        top: a.y + 'px',
        width: b.x - a.x + 'px',
        height: b.y - a.y + 'px',
        opacity: String(peek),
      });
    }
    const low = c.belowFrame && (peek > 0 || (c.day === 1 ? c.canPose : c.night?.moonUp && !c.night.missed));
    // The right lower corner sits under the flower, opposite the moon.
    corner.scale.setScalar(low ? (peek > 0 ? 2.9 : 2.1) : 1.5);
    const waiting = c.night && !c.night.moonUp;
    const lit = c.flowerGoal?.moonLit;
    rail.color.set(lit ? 0xffed83 : waiting ? 0x9dbfe9 : 0xffeaca);
    rail.opacity = lit ? 1 : waiting ? 0.69 : 0.86;
    blink.color.set(low ? 0xff8b3c : rail.color);
    blink.opacity = low && !reduced.matches ? 0.64 + 0.36 * Math.sin(c.time * 6.1) : 0.86;
    const flash = 1 - smooth(Math.abs(c.shot - 1.49) / 0.31);
    stage.renderer.toneMappingExposure = 1.025 - 0.135 * c.dark + (reduced.matches ? 0 : flash * 0.25);
    if (shoot.change)
      stage.renderer.toneMappingExposure *=
        1 -
        (reduced.matches ? 0.41 : 0.94) * smooth(shoot.change.age / 1.08) * (1 - smooth((shoot.change.age - 1.21) / 1));
    stage.render(dt);
  }
  let curtainUp = false;
  function frame(now: number) {
    const dt = then ? clamp((now - then) / 1000, 0, 0.12) : 0;
    then = now;
    if (!paused && !document.hidden) {
      elapsed += dt;
      // Continue can be tapped through a rising curtain. Count the
      // insert only while all four sockets can actually be seen.
      if (!curtainUp && phase === 'live') {
        const cloth = getComputedStyle(document.body, '::before');
        curtainUp = cloth.content === 'none' || cloth.visibility === 'hidden';
      }
      const next = shoot.update(phase, c, dt, fingers.size > 0, !curtainUp);
      if (next === 'quiz') reporters().intro();
      else if (next) {
        take(next);
        play('wake', 0.8);
      }
      draw(dt);
      if (phase === 'live' && print.settled) shoot.hang(c);
    }
    requestAnimationFrame(frame);
  }
  openingCard();
  draw(0);
  stage.art.ready = true;
  document.body.removeAttribute('aria-busy');
  Object.assign(window, {
    __omt: {
      id,
      get phase() {
        return phase;
      },
      get seconds() {
        return elapsed;
      },
      get saved() {
        return film;
      },
      get log() {
        return book.forRun(film.run);
      },
      get interview() {
        return press?.status;
      },
      get quizAnswer() {
        return press?.answer ?? -1;
      },
      ready: true,
      art: stage.art,
      get state() {
        const p = c.plant;
        return {
          time: c.time,
          duration: shoot.duration ?? film.stats.time,
          day: c.day,
          phase,
          done: film.done,
          transition: shoot.change?.age,
          checking: c.checking,
          hint: c.demo?.part,
          goal: showingGoal,
          offer: c.predictionReady,
          shootable: c.shootable,
          cameraWait: c.cameraWait,
          beckon: c.beckon,
          frameHeight: c.night?.height ?? -c.frame.y,
          direction: c.pointAt,
          cameraAnswer: cast.wand.visible && cast.wand.parent?.visible ? c.cameraAnswer : undefined,
          preview: c.preview,
          ringCloseUp: shoot.ringCloseUp,
          inspectingSeeds: c.hungryPreview,
          count: c.tally?.slot,
          short: !!c.tally?.shake,
          covered: c.covered,
          sockets: c.tally?.filled ?? c.flowerGoal?.filled,
          target: c.flowerGoal,
          receipt: c.receipt,
          liftAge: c.liftAge,
          seedCue: c.showSeedCost,
          hand: c.demo,
          corner: blink.color.getHex(),
          low: c.belowFrame,
          stranded: c.stranded,
          slate: replayBoard,
          burns: c.exposure?.burns,
          ring: p.store / c.kernel,
          openLeaves: p.leaves.map((l) => l.open),
          handles: c.plant.roots.map((r) => tip(r.path)),
          budget: c.keep,
          dark: c.dark,
          heat: c.heat && {
            age: c.heat.age,
            detail: c.heat.detail,
            firstWilt: c.heat.firstWilt,
            drained: Number.isFinite(c.heat.drained) ? c.heat.drained : undefined,
            example: c.heat.example,
            suggest: c.heat.suggest(p),
            shade: c.heat.shaded,
            plan: c.heat.plan,
            fork: c.heat.fork,
            demand: c.heat.demand,
            folds: [...c.heat.folded],
            loss: p.leaves.map((_, i) => c.heat!.loss(i)),
            fan: c.heat.fan,
            visible: cast.card.visible,
            over: c.heat.overdrawn,
            steady: c.heat.steady,
          },
          elbow: c.elbow,
          bank: c.night?.bank,
          clock: c.night?.clock,
          braked: c.night?.braked,
          nightCue: c.nightCue,
          active: c.active,
          idle: c.idle,
          moon: c.night?.moonUp,
          failed: c.night?.missed,
          pose: c.exposure?.pose,
          consumed: c.exposure?.spent,
          delivered: c.exposure?.litSockets,
          transit: c.exposure?.arriving,
          eject: c.night?.paper,
          proof: c.proof
            ? {
                pick: c.proof.choosing,
                hint: c.routeHint?.route,
                verdict: c.proof.showingWin ? c.proof.verdict : undefined,
                frown: c.proof.dryChoice,
                elapsed: c.proof.elapsed,
                current: c.proof.current,
                queued: c.proof.queued,
                results: c.proof.results,
                attempts: c.proof.attempts,
                pass: c.proof.correct,
              }
            : null,
          price: c.price?.at,
          payments: c.payments.map(({ slot, leavesAt, root }) => ({ slot, leavesAt, root })),
          open: c.opening,
          sag: c.sag,
          cry: c.tear,
          clip: c.night?.attached,
          dragged: c.firstDrag,
          fed: c.canPose,
          rail: c.showRail,
          seedCheck: c.hungryPreview,
          pool: c.poolCue ? { index: c.poolCue.index, dry: c.poolCue.dry, age: c.poolCue.age } : null,
          photos: reel.takes.filter(Boolean).length,
          first: c.firstTouch,
          rolling: c.onAir,
          shot: c.shot,
          grip: c.grip?.role,
          held: fingers.size,
          paused,
          height: -tip(p.shoots[0].path).y,
          root: p.roots.length,
          wet: !!drinking(p),
          drop: c.limp(0),
          folds: p.leaves.map((_, i) => c.limp(i)),
          lit: p.leaves.map((l) => l.lit),
          widths: p.leaves.map((l) => l.length),
          stocks: p.water.map((w) => w.stock),
          income: p.income,
          gold: p.gold.length,
          store: p.store,
          reserve: p.reserve,
          contact: drinking(p)?.x,
          primed: c.ready,
          blind: c.blind,
          bow: c.bow,
          miss: c.miss,
          bump: c.bump && c.time - c.bump.at < 3.85 ? c.bump.kind : undefined,
          ratio: stage.pixelRatio,
          activeAudio: sound.active,
          print: print.rig.visible ? toScreen(print.rig) : null,
          printReady: print.settled,
          boardTap: c.boardTap,
          marks: marks(),
        };
      },
    },
  });
  requestAnimationFrame(frame);
}
await start();
