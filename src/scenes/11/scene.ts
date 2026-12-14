import './scene.css';
import { Album } from '../../kit/album';
import { guidance } from '../../kit/guidance';
import { $, chrome, closeCard, playHud } from '../../kit/hud';
import { pressRound } from '../../kit/quiz';
import { idleCue, rehearsal } from '../../kit/rehearsal';
import { Run } from '../../kit/run';
import { settings } from '../../kit/save';
import { filmBook, wrapCard } from './cards';
import { controls } from './controls';
import { demonstration } from './demonstration';
import { foley } from './foley';
import { label, mount, poster, prompt, words, type Phase } from './hud';
import { atRest, attach, board, choices, ease, grip, levels, mix, p, socket, type Level } from './model';
import { closeUp, intake, plan, span, supplyTime } from './performance';
import { book, develop, fresh, id, layout, openLevel, restore, total, type Save } from './progress';
import { project } from './project';
import { bank, rounds } from './questions';
import { storyboard } from './storyboard';
import { theatre } from './theatre';

const ui = mount(), { action, replay, show, canvas } = ui;
const set = theatre(canvas);
const prefs = settings();
const waves = levels.map(() => ({ targets: [{}] }));
const run = new Run(waves, 0);
const audible = () => prefs.sound && !run.paused && !document.hidden;
const effects = foley(audible);
const cues = guidance($('hud'), audible);
const story = storyboard($('story'), cues, set.screen);
const photos = filmBook(set);
const hud = playHud(waves, total, pause, () => begin());
const rehearsalBoard = board(0);
let phase: Phase = 'title';
let s = fresh(0), b = board(1), script = plan(b);
let album: Album, insert: ReturnType<typeof demonstration> | undefined;
let quiz: ReturnType<typeof pressRound> | undefined;
let questionDraft = '';
let changed = false, dirty = true, replaying = false;
let clock = 0.72, elapsed = 0, idle = 0, attention = 0, intro = 0, pulse = 0;
let last = performance.now();

const input = controls(set, () => phase === 'edit' && !run.paused ? b : null, (i, site) => {
  if (!attach(b, i, site)) return;
  s.sites = layout(b);
  checkpoint();
  effects.snap();
  script = plan(b);
  changed = true;
  idle = 0;
  cues.ping(set.screen(grip(b, b.parts[i])));
  describe();
}, flash => { idle = 0; attention = flash ? 1 : 0; }, cues.keys, advance);

function checkpoint() {
  if (s.run) book.write(structuredClone(s));
}
function describe() {
  dirty = true;
  label(s, phase, script, elapsed < intro, ui);
  hud.update(run.playing, run.paused, s.level - 1, s.wins.length, '');
  hud.label();
  cues.say(prompt(s, phase, script, changed), phase === 'result');
  cues.speaker();
}
function enter(next: Phase) {
  input.cancel();
  phase = next;
  idle = elapsed = attention = pulse = 0;
  cues.clear();
  cues.root.classList.remove('stopped');
  cues.root.querySelectorAll('.guide-ping').forEach(wave => wave.remove());
  $('rewind').hidden = true;
  action.classList.remove('press');
  action.style.removeProperty('--time');
  if (next === 'wrap' || next === 'album') run.phase = 'wrap';
  else if (next === 'quiz') run.phase = 'quiz';
  else if (next !== 'title') run.open(s.level - 1, 0, next !== 'edit');
  describe();
}
function open() {
  poster(book.checkpoint, begin, story.sample());
}
function begin(saved?: Save) {
  closeCard();
  run.paused = false;
  hud.paused(false);
  photos.clear();
  s = saved ? structuredClone(saved) : fresh(Math.max(Date.now(), (book.checkpoint?.run ?? 0) + 1));
  questionDraft = s.question;
  album = new Album(id, s.run, 'stunt.press.back');
  reset(!saved);
}
function reset(demo = false) {
  closeCard();
  changed = false;
  replaying = false;
  b = restore(s.level, s.sites);
  script = plan(b);
  intro = s.phase === 'roll' || s.phase === 'result' ? supplyTime(b, s.attempts[s.level - 1] > 0) : 0;
  if (s.phase === 'album') return showAlbum();
  if (s.phase === 'wrap') return finish();
  enter(demo ? 'demo' : s.phase);
  checkpoint();
}
function next(level: Level) {
  if (openLevel(s, level)) reset();
}
function attempt(again = false) {
  replaying = again;
  intro = supplyTime(b, s.attempts[s.level - 1] > 0);
  if (!again) {
    s.phase = 'roll';
    checkpoint();
  }
  effects.clap();
  enter('roll');
}
function skipIntro() {
  if (run.paused || phase !== 'roll' || elapsed >= intro) return;
  elapsed = intro;
  effects.clear();
  describe();
}
function advance() {
  if (input.held() || run.paused) return;
  if (phase === 'demo') enter('edit');
  else if (phase === 'edit') attempt();
  else if (phase === 'roll') skipIntro();
  else if (phase === 'result') {
    if (script.miss) {
      s.phase = 'edit';
      reset();
    } else if (s.wins.length === total) showAlbum();
    else next(levels[s.level]);
  }
}
function pause(on: boolean) {
  if (!run.playing) return;
  run.paused = on;
  input.cancel();
  if (on) { checkpoint(); cues.quiet(); effects.clear(); }
  last = performance.now();
  hud.paused(on);
  describe();
}
function showAlbum() {
  s.phase = 'album';
  enter('album');
  checkpoint();
  photos.show(s, next, finish);
}
function finish() {
  quiz = undefined;
  insert?.hide();
  s.phase = 'wrap';
  enter('wrap');
  checkpoint();
  wrapUp();
}
function wrapUp(expanded = false) {
  wrapCard(s, album, () => begin(), () => ask(s.stats.asked), showAlbum, checkpoint, expanded, questionDraft);
  // Let a child consult a print or ask a reporter without losing their
  // sentence. Only the explicit submit button records it in the book.
  $('question').addEventListener('input', () => { questionDraft = $<HTMLTextAreaElement>('question').value; });
}
function ask(n: number) {
  enter('quiz');
  const demo = insert ??= demonstration(set);
  quiz = pressRound(id, n, rounds, bank, album, s.run, s.stats, book, {
    pose: mood => set.press.pose(n, mood),
    begin: demo.begin,
    play: i => { cues.quiet(); return demo.play(i); },
    observe: demo.observation, checkpoint,
    reveal: right => { if (right) effects.snap(); else effects.clap(); },
    photo: demo.photo,
    next: () => n + 1 < rounds.length ? ask(n + 1) : finish(),
    leave: finish,
  });
  reader();
}
function reader() {
  const speech = document.querySelector('#interview .speech');
  if (!speech) return;
  speech.querySelector('.stunt-read')?.remove();
  if (!cues.speaker()) return;
  const read = document.createElement('button');
  read.className = 'stunt-read';
  read.setAttribute('aria-label', words('read'));
  read.textContent = '🔊';
  read.onclick = () => {
    if (!cues.speaker()) { read.remove(); return; }
    cues.read(speech.querySelector('h2')?.textContent ?? '');
  };
  speech.append(read);
}
function redraw() {
  describe();
  if (phase === 'title') open();
  if (phase === 'quiz') { quiz?.redraw(); reader(); }
  if (phase === 'wrap') wrapUp($<HTMLDetailsElement>('notebook').open);
  if (phase === 'album') photos.redraw(s, next, finish);
}
chrome(prefs, 'stunt.name', redraw);
$('btn-sound').addEventListener('click', () => {
  if (audible()) { effects.unlock(); cues.speak(); }
  else { effects.clear(); cues.quiet(); }
  cues.speaker();
  reader();
});
action.onclick = advance;
replay.onclick = () => { if (phase === 'result' && !run.paused) attempt(true); };
show.onclick = () => { if (!run.paused) enter(phase === 'demo' ? 'edit' : 'demo'); };
function unlock() { effects.unlock(); cues.unlock(); }
window.addEventListener('pointerdown', e => {
  unlock();
  if (e.isPrimary && e.button === 0 && e.target === canvas) skipIntro();
}, { capture: true });
window.addEventListener('keydown', e => {
  unlock();
  if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.repeat ||
      (e.target instanceof Element && e.target.closest('textarea, input, button, [contenteditable]'))) return;
  if (e.key === 'Escape' && run.playing && input.selected() < 0) pause(!run.paused);
  if (phase !== 'edit' && (e.key === ' ' || e.key === 'Enter')) {
    if (phase === 'title') $('go').click();
    else advance();
    e.preventDefault();
  }
}, { capture: true });

function draw() {
  if (phase === 'quiz') return;
  const demo = phase === 'demo' ? rehearsal(elapsed) : null;
  const edit = phase === 'edit', roll = phase === 'roll', done = phase === 'result';
  if (roll) action.style.setProperty('--time', (100 * elapsed / (intro + script.duration)).toFixed(1) + '%');
  const quiet = idleCue(idle, s.misses, done);
  // Keep unplaced pieces visible between the kit's two lifts.
  const glint = idle >= 12 ? 0.43 + 0.57 * quiet.pulse : s.misses ? idleCue(idle + 11.4, s.misses, false).pulse : 0;
  pulse = edit && !input.held() ? Math.max(glint, attention) : 0;
  const demoPart = rehearsalBoard.parts[0];
  if (demo) demoPart.site = demo.drag === 1 ? 'kick' : null;
  const rig = demo ? rehearsalBoard : b;
  const take = demo ? plan(rig) : script;
  const at = demo ? demo.pressed ? span * demo.safe : -1 :
    roll ? elapsed - intro : done || !run.playing ? take.duration : -1;
  const seconds = roll ? elapsed : done ? intro + take.duration + elapsed : 0;
  const supply = done && b.take >= 4 ? intake : roll && intro ? Math.min(intake, seconds * intake / intro) : 0;
  const drag = demo?.hand === 'move' && demo.drag < 1 ?
    { index: 0, at: mix(demoPart.rack, socket('kick'), demo.drag), target: null } : input.dragged();
  const close = roll && intro === closeUp && elapsed < intro;
  const { frame, positions } = project(set, rig, take, {
    at, supply, close, time: seconds, clock: done || !run.playing ? 0.74 : clock,
    removed: demo ? ease(demo.danger, 0.13, 0.27) : 0,
    flop: demo ? ease(demo.danger, 0.4, 0.28) : 0,
    hideBall: !!demo && elapsed < 4.68, edit: edit || (!!demo && elapsed >= 4.68 && !demo.pressed),
    selected: input.selected(), drag, pulse,
  });
  story.show(rig, frame, (roll && frame.active) || done, done);
  const cut = (!!demo && elapsed < 4.68) || close || (roll && frame.curtain > 0);
  $('story').hidden = cut;
  cues.root.classList.toggle('slump', cut);
  cues.clear();
  if (demo) {
    action.classList.toggle('press', elapsed >= 7.4 && elapsed <= 7.72);
    $('rewind').hidden = !demo.rewinding;
    if (demo.hand === 'move') cues.point(set.screen(demoPart.rack), set.screen(socket('kick')), demo.drag);
    else if (demo.hand === 'press') {
      const rect = action.getBoundingClientRect();
      cues.point(p(rect.left + rect.width / 2, rect.top + rect.height / 2));
    }
  }
  if (done && take.miss && quiet.point) {
    const fault = take.miss;
    const at = fault.muscle == null ? fault.at : positions.get(fault.muscle);
    if (at) {
      cues.root.classList.toggle('stopped', fault.muscle == null);
      cues.point(set.screen(at), set.screen(p(at.x, at.y + 11)), 1);
    }
  }
  set.draw();
}

function tick(now: number) {
  requestAnimationFrame(tick);
  if (document.hidden || run.paused) { last = now; return; }
  const frozen = phase === 'title' || phase === 'wrap' || phase === 'album' ||
    (phase === 'result' && b.take < 4 && elapsed >= 0.74);
  if (frozen && !dirty) { last = now; return; }
  const moving = input.held() || phase === 'roll' || phase === 'demo' || quiz?.status.state === 'acting';
  const seconds = Math.max(0, (now - last) / 1000);
  if (!dirty && seconds < 1 / (moving ? 65 : 24)) return;
  dirty = false;
  const dt = Math.min(0.1, seconds);
  last = now;
  clock += dt;
  if (moving) set.adapt(dt);
  if (phase === 'quiz') {
    insert?.draw(dt, clock);
    set.draw();
    return;
  }
  if (run.playing && phase !== 'demo' && !(phase === 'roll' && replaying)) s.stats.time += dt;
  const before = elapsed;
  elapsed += dt;
  attention = Math.max(0, attention - dt * 1.6);
  if (!input.held()) idle += seconds;
  if (phase === 'demo' && elapsed >= 10) enter('edit');
  if (phase === 'roll') {
    effects.roll(before, elapsed, intro, script);
    if (before < intro && elapsed >= intro) describe();
    if (elapsed >= intro + script.duration) {
      if (!replaying) {
        const entry = develop(s);
        if (entry) book.record(entry);
        checkpoint();
      }
      enter('result');
    }
  }
  draw();
}
canvas.addEventListener('webglcontextrestored', () => { dirty = true; });
function resize() {
  input.cancel();
  set.resize();
  if (phase === 'quiz') { insert?.draw(0, clock); set.draw(); }
  else draw();
  dirty = true;
}
window.addEventListener('resize', resize);
new ResizeObserver(() => {
  // Mobile toolbar and font changes can reflow the board without a
  // window resize. Leave a still frame visible through those changes.
  const bounds = canvas.getBoundingClientRect();
  const origin = set.screen(p(0, 0)), corner = set.screen(p(1024, 768));
  if (origin.x !== bounds.left || origin.y !== bounds.top || Math.abs(corner.x - bounds.right) > 0.01) resize();
}).observe(canvas);
document.addEventListener('visibilitychange', () => {
  input.cancel();
  dirty = true;
  last = performance.now();
  if (document.hidden) { checkpoint(); cues.quiet(); effects.clear(); }
});
window.addEventListener('pagehide', () => { if (run.playing) checkpoint(); });
redraw();
draw();
requestAnimationFrame(tick);

Object.assign(window, {
  __omt: {
    id, art: set.art, ready: set.art.ready,
    get phase() { return run.phase; },
    get mode() { return phase; },
    get wave() { return s.level - 1; },
    get paused() { return run.paused; },
    get seconds() { return clock; },
    get age() { return elapsed; },
    get demo() { return phase === 'demo'; },
    get stats() { return s.stats; },
    get saved() { return book.checkpoint; },
    get log() { return book.forRun(s.run); },
    get pulse() { return pulse; },
    get selected() { return input.selected(); },
    get held() { return input.held(); },
    get grips() { return b.parts.map(part => ({ ...set.screen(grip(b, part)), fixed: part.fixed, site: part.site, kind: part.kind })); },
    get sites() {
      return Object.fromEntries(b.parts.flatMap(part => choices(b, part).map(link => [link, set.screen(atRest(b, link))])));
    },
    get miss() { return phase === 'result' ? script.miss?.reason : undefined; },
    get interview() { return quiz?.status; },
    get quizAnswer() { return quiz?.answer; },
    get experiment() { return insert?.state; },
    get pixelRatio() { return set.quality.ratio; },
  },
});
