/** Scene 05 · A red carpet, a melting queen and a very small bill. */
import './scene.css';
import { lang } from '../../i18n';
import { Album } from '../../kit/album';
import { audioBus } from '../../kit/audio';
import { opening } from '../../kit/cards';
import { $, chrome, playHud } from '../../kit/hud';
import { controls } from '../../kit/input';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import { Run, cursor } from '../../kit/run';
import { settings } from '../../kit/save';
import { Stage } from '../../kit/stage';
import { wrapCard } from './cards';
import { demonstration } from './demonstration';
import { questions, rounds } from './questions';
import { direct, fastTrip, finished, replay, reveal } from './direction';
import { cut, reset } from './evidence';
import { booth, word } from './hud';
import { book, fresh, type Save } from './progress';
import { change, course, cycle, driving, final, id, lineup, linking, long, openStation, race, ready,
  short, total, waves, type Edit } from './rules';
import { buildSet, view } from './set';

const stage = new Stage($('stage'), view), run = new Run(waves, 1);
const prefs = settings(), audio = audioBus(), hud = playHud(waves, total, pause, begin);
let set: Awaited<ReturnType<typeof buildSet>>, ui: ReturnType<typeof booth>;
const bank = questions();
let album: Album, press: ReturnType<typeof reporters> | undefined;
let show: ReturnType<typeof demonstration> | undefined, quiz: ReturnType<typeof interview> | undefined;
let s = fresh(0), time = 0, last = 0;
const done = () => finished(s, run.age);

function checkpoint() { if (s.run) book.write(s); }
function edit(input: Edit) {
  if (!run.canMove || !change(s, input)) return;
  run.move();
  void audio.play(input.type === 'brake' ? 'clap' : 'grip', input.type === 'arrow' && input.arrow === 'up' ? 1.4 : 1);
  checkpoint();
}
function launch() {
  if (!run.canMove || !ready(s)) return;
  if (s.done === final && !run.submit()) return;
  if (s.done === final || s.done === race) set.board.clap();
  cut(s);
  run.phase = 'shot';
  run.age = 0;
  void audio.play(driving(s.done) ? 'hiss' : 'clap', driving(s.done) ? 1.34 : 1);
  checkpoint();
}
function next() {
  if (!done() || run.paused) return;
  reset(s);
  enter();
}

function near(x: number, y: number, p: { x: number; y: number }, w: number, h = w) {
  return Math.abs(x - p.x) <= Math.max(23, innerHeight * w) && Math.abs(y - p.y) <= Math.max(23, innerHeight * h);
}

const input = controls(stage, run, [], {
  tap() { return false; },
  stroke(x, y) {
    const { bench, samples, lever } = set.grips;
    if (s.done === race) {
      const index = bench.markers.findIndex(p => near(x, y, p, .169, .062));
      const cube = bench.cubes.find(c => Math.abs(x - c.x) < innerHeight * .122 && y > c.y - innerHeight * .12 && y < c.base + innerHeight * .04);
      if (index >= 0) edit({ type: 'clear', index });
      else if (cube) edit({ type: 'runner', material: cube.material });
      return;
    }
    if (linking(s.done)) {
      const tip = bench.arrows.find(p => near(x, y, p, .072));
      if (tip) edit({ type: 'arrow', index: tip.index, arrow: tip.arrow });
      else if (near(x, y, bench.latch, .071, .085) && ready(s)) return { move() {}, release: launch };
      return;
    }
    if ((s.done === long || s.done === final) && samples.length && near(x, y, lever, .057, .097)) {
      let offset = 0;
      return {
        move(dx) { offset = dx; },
        release() { edit({ type: 'brake', side: Math.abs(offset) < 9 ? undefined : offset < 0 ? 0 : 1 }); },
      };
    }
    const sample = samples.find(g => near(x, y, g, s.done === final ? .078 : .11, .068));
    if (!sample) return;
    const seat = () => edit({ type: 'plate', material: sample.material, index: sample.index });
    let seated = false;
    return {
      move(_, dy) { if (!seated && dy < -12) { seat(); seated = true; } },
      release() { if (!seated) seat(); },
    };
  },
  pause, checkpoint, action: launch,
});
window.addEventListener('keydown', e => {
  if (run.paused || !run.playing || e.repeat || input.dragging || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  if (e.code === 'Space' || e.code === 'Enter') {
    if (e.target instanceof HTMLButtonElement && e.target.offsetWidth) return;
    e.preventDefault();
    if (s.result) next();
    else launch();
    return;
  }
  const side = ['ArrowLeft', 'ArrowRight'].indexOf(e.code);
  const key = e.code.replace('Key', '');
  if (s.done === race) {
    const material = lineup(s.roll, s.attempt)['ABCDE'.indexOf(key)];
    if (material) edit({ type: 'runner', material });
  } else if (linking(s.done)) {
    const tip = set.grips.bench.arrows['ASDJKL'.indexOf(key)];
    if (tip) edit({ type: 'arrow', index: tip.index, arrow: tip.arrow });
    if (e.code === 'ArrowUp') launch();
  } else if (s.done === final && side >= 0) edit({ type: 'brake', side });
  else if (s.done === long && e.code === 'ArrowDown') edit({ type: 'brake' });
  else {
    const sample = set.grips.samples[s.done === final ? 'ADJL'.indexOf(key) : side];
    if (sample) edit({ type: 'plate', material: sample.material, index: sample.index });
  }
});
function pause(on: boolean) {
  run.paused = on;
  last = performance.now();
  audio.mute(on || !prefs.sound);
  input.clear();
  if (on) checkpoint();
  ui.hide();
  hud.paused(on);
}
function intro() { opening(id, book.checkpoint, book.checkpoint?.done ?? 0, total, begin); }
function begin(saved?: Save) {
  const record = book.checkpoint;
  const roll = record ? (record.roll + Number(record.done === final && !!record.result)) % cycle : 0;
  s = saved ?? fresh(Math.max(Date.now(), (record?.run ?? 0) + 1), roll);
  album = new Album(id, s.run);
  enter();
}
function enter() {
  input.clear();
  ui.hide();
  checkpoint();
  const pos = cursor(waves, s.done);
  if (!pos) return finish();
  run.open(pos.wave, pos.target, !!s.result);
  if (s.elapsed || (s.done === final && (s.liners.some(Boolean) || s.stops.some(Boolean)))) run.move();
  pose(.1);
  void audio.play('clap');
}
function pose(dt: number) {
  if (s.done === race || linking(s.done)) {
    set.rehearse(s, time, run.age, dt);
    return;
  }
  const f = direct(s, run.age);
  set.dress(f, time, dt);
  return f;
}
function step(dt: number) {
  if (!run.playing || run.paused) return;
  run.tick(dt);
  if (done()) return;
  s.stats.time += dt;
  if (s.result) {
    const at = (n: number) => run.age - dt < n && run.age >= n;
    if (s.done === race) {
      if (at(1.58) || at(5.64)) void audio.play('quack');
    } else if (linking(s.done)) {
      if (at(.46)) void audio.play('hit');
    } else {
      const { gate, arrive } = course(s);
      const end = s.done === final ? reveal : gate - arrive;
      if (at(end)) void audio.play(s.result === 'right' ? 'hit' : 'miss');
      if (at(end + .65) || (s.done === final && at(replay + fastTrip + .65))) void audio.play('quack', s.result === 'right' ? 1.2 : .8);
    }
    return;
  }
  if (!driving(s.done)) return;
  if (s.done === short && !s.attempt && run.readiness !== 'moved' && run.age < 4) return;
  const { approach, leave, arrive } = course(s);
  const before = s.elapsed;
  const fast = s.done === short && s.liners[1] === 'wood';
  s.elapsed = Math.min(arrive, before + dt * (fast ? 2.3 : 1));
  const stamped = (approach + leave) / 2;
  if (s.stops[0] && before < stamped && s.elapsed >= stamped) void audio.play('clap', 1.24);
  if (s.elapsed >= arrive) { input.clear(); launch(); }
  else if (before < approach && s.elapsed >= approach || before < leave && s.elapsed >= leave) {
    input.clear();
    checkpoint();
  } else if (Math.floor(before) !== Math.floor(s.elapsed)) checkpoint();
}
function frame(now: number) {
  const dt = run.paused || document.hidden ? 0 : Math.max(0, Math.min(.1, (now - last) / 1000));
  last = now;
  time += dt;
  audio.mute(!prefs.sound || run.paused);
  step(dt);
  let caption = '';
  if (run.phase === 'quiz') {
    show!.update(dt, time);
    press!.update(time);
  } else {
    const f = pose(dt);
    if (run.playing && !run.paused) caption = ui.render(s, f, run.age, done());
  }
  hud.update(run.playing, run.paused, run.waveIx, s.done, caption);
  stage.render(dt);
  requestAnimationFrame(frame);
}

function finish() {
  if (run.phase === 'quiz') stage.reframe(view);
  run.phase = 'wrap';
  press?.hide();
  show?.hide();
  quiz = undefined;
  ui.hide();
  checkpoint();
  showWrap();
}
function showWrap(expanded = false) {
  wrapCard(s, album, bank, begin, () => ask(s.stats.asked), expanded);
}
function ask(n: number) {
  run.phase = 'quiz';
  set.clear();
  const demo = show ??= demonstration(stage, set.stock, bank);
  const cast = press ??= reporters(stage, 13.4, 27);
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: mood => cast.pose(n, mood),
    begin: demo.begin, play: demo.play, observe: demo.observation, checkpoint,
    reveal: right => void audio.play(right ? 'clap' : 'miss'),
    photo: demo.photo,
    next: () => n + 1 < rounds.length ? ask(n + 1) : finish(),
    leave: finish,
  });
  if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
    const read = document.createElement('button');
    read.className = 'ice-read';
    read.setAttribute('aria-label', word('listen'));
    read.textContent = '🔊';
    read.onclick = () => {
      const prompt = document.querySelector('#interview h2')?.textContent;
      if (!prompt) return;
      const voice = new SpeechSynthesisUtterance(prompt);
      voice.lang = lang === 'zh' ? 'zh-CN' : 'en-GB';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(voice);
    };
    document.querySelector('#interview .speech')!.append(read);
  }
}

function visibleRide() {
  if (!driving(s.done) && s.done !== final) return;
  const f = direct(s, run.age);
  if (!f.covered) return f;
  // A closed take exposes the visible temperatures and the player's own
  // settings only. Keep the hidden liner and readings out of the test port.
  return { covered: true, stations: f.stations, tray: f.hideReading ? null : f.tray, hideReading: f.hideReading,
    liner: null, stamp: -1, lamps: 0, carpet: f.carpet, distance: f.distance, plan: f.plan };
}
function measures() {
  const mount = set.measure(), f = visibleRide();
  if (!mount || !f) return null;
  const open = openStation(s), station = open === -1 ? null : f.stations[open];
  const contact = 'contact' in f ? f.contact : null;
  const section = f.covered ? s.result ? 'sealed' : 'plan'
    : 'replay' in f && f.replay ? 'replay' : f.carpet ? 'carpet' : contact ? 'contact' : 'approach';
  return { ...mount, section, open, station, contact, distance: f.distance,
    tray: f.tray === null ? null : Math.round(f.tray), stops: [...s.stops] };
}

async function loadScene() {
  document.body.classList.add(id);
  set = await buildSet(stage, () => word('action'));
  ui = booth(set, next, launch);
  stage.art.ready = true;
  Object.assign(window, {
    __omt: {
      id, get ready() { return stage.art.ready; }, get art() { return stage.art; },
      get phase() { return run.phase; }, get paused() { return run.paused; }, get age() { return run.age; },
      get seconds() { return time; },
      get wave() { return run.waveIx; }, get elapsed() { return s.elapsed; },
      get stats() { return { ...s.stats, done: s.done }; }, get saved() { return book.checkpoint; },
      get log() { return book.forRun(s.run); }, get pose() { return visibleRide(); },
      get measures() { return measures(); },
      get grips() { return set.grips; }, get finished() { return done(); },
      get audio() { return audio.active; }, get pixelRatio() { return stage.pixelRatio; },
      get interview() { return quiz && { ...quiz.status, photos: album.prints.filter(Boolean).length, ...show?.result }; },
      get quizAnswer() { return quiz?.answer ?? -1; },
    },
  });
  chrome(prefs, id + '.name', () => {
    hud.label();
    set.label();
    if (run.phase === 'intro') intro();
    if (run.phase === 'wrap') showWrap(document.querySelector<HTMLDetailsElement>('#notebook')?.open);
    if (run.phase === 'quiz') {
      quiz?.redraw();
      document.querySelector('.ice-read')?.setAttribute('aria-label', word('listen'));
    }
  });
  hud.label();
  intro();
  last = performance.now();
  requestAnimationFrame(frame);
}
void loadScene();
