import { $, setHTML } from '../../kit/hud';
import { bath, watch } from '../../sim/heat';
import { canClap, fetching, type Save } from './progress';
import { strip, word } from './recorder';
import { choices, covered, demo, locked, order, total } from './rules';
import type { buildSet, Frame, Point } from './set';

type Set = Awaited<ReturnType<typeof buildSet>>;
const place = (el: HTMLElement, p: Point) => {
  el.style.left = p.x + 'px';
  el.style.top = p.y + 'px';
};

function hint(s: Save, f: Frame) {
  if (f.drag) return 'toDip';
  if (f.motion) return f.motion.released ? '' : 'stop';
  if (fetching(s)) return 'locateHint';
  if (canClap(s)) return locked(s) ? covered(s) ? 'check' : 'clap' : demo(s) ? 'clap' : 'another';
  if (s.done === 1) return s.tags.kettle || s.tags.bucket ? 'otherHint' : 'probeHint';
  if (demo(s)) return s.rehearsal ? 'jugHint' : 'cupHint';
  return 'first';
}

export function panel(set: Set, on: {
  turn(n: number): void; stamp(): void; back(): void; clap(): void; next(): void;
}) {
  const root = document.createElement('div');
  root.id = 'bath-panel';
  root.hidden = true;
  $('hud').appendChild(root);
  root.innerHTML = `<div id="bath-hint"></div>
    <svg id="lift-hint" viewBox="0 0 64 82" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="6">
      <path d="M32 73Q6 43 43 11M21 12L46 9L46 34"/></svg>
    <div id="probe-hint"></div>
    <div id="dial-card">
      <b id="read-cue"></b><div class="dial-face"><button id="down">−</button>
      <button id="wheel"><i></i><strong id="wheel-reading"></strong></button><button id="up">+</button></div>
      <div id="dial-hint"></div><button id="sign" class="take"></button>
      <button id="put-back" class="quiet"></button>
    </div><button id="tap-board"></button><button id="other-batch" class="quiet"></button>
    <div id="trace"></div><button id="carry-on" class="take"></button><div id="from35"></div>`;
  const wheel = $('wheel'), mark = $('tap-board'), next = $('carry-on'), trace = $('trace');
  $('up').onclick = () => on.turn(1);
  $('down').onclick = () => on.turn(-1);
  $('sign').onclick = on.stamp;
  $('put-back').onclick = $('other-batch').onclick = on.back;
  next.onclick = on.next;
  mark.onclick = () => on.clap();
  let spinning: { pointer: number; angle: number; carry: number } | undefined;
  function angle(e: PointerEvent) {
    const r = wheel.getBoundingClientRect();
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
  }
  wheel.onpointerdown = e => {
    if (spinning) return;
    wheel.setPointerCapture(e.pointerId);
    spinning = { pointer: e.pointerId, angle: angle(e), carry: 0 };
  };
  wheel.onpointermove = e => {
    if (!spinning || spinning.pointer !== e.pointerId) return;
    const a = angle(e), d = a - spinning.angle;
    spinning.carry += Math.atan2(Math.sin(d), Math.cos(d)) * 36 / Math.PI / 2;
    const n = Math.trunc(spinning.carry);
    if (n) on.turn(n);
    spinning.carry -= n;
    spinning.angle = a;
  };
  wheel.onlostpointercapture = () => { spinning = undefined; };
  function label() {
    set.board.paint();
    mark.setAttribute('aria-label', word('action'));
    wheel.setAttribute('aria-label', word('turn'));
    $('down').setAttribute('aria-label', word('decrease'));
    $('up').setAttribute('aria-label', word('increase'));
    $('put-back').textContent = word('back');
    $('other-batch').textContent = word('change');
    $('from35').textContent = word('trials');
  }
  let drawn = '';
  function render(s: Save, f: Frame, dial: number, finished: boolean) {
    root.hidden = false;
    const { grips } = set, reading = f.dip >= 0, pan = fetching(s), result = !!s.result;
    const idle = !result && !reading && !f.motion && !f.drag;
    const prompt = $('bath-hint'), arrow = $('lift-hint'), probe = $('probe-hint'), trials = $('from35');
    $('dial-card').hidden = !reading;
    if (reading) {
      $('dial-card').classList.toggle('electronic', pan);
      setHTML($('read-cue'), word(pan ? 'sensor' : 'measure'));
      wheel.style.setProperty('--turn', dial * 10 + 'deg');
      setHTML($('wheel-reading'), Math.round(pan ? f.reading : dial) + '°C');
      setHTML($('dial-hint'), word(pan ? 'wait' : 'turn'));
      setHTML($('sign'), word(pan ? 'fetch' : 'mark'));
    }
    mark.hidden = !(idle && f.ready);
    if (!mark.hidden) place(mark, { x: Math.round(grips.board.x), y: Math.round(grips.board.y) });
    const sign = hint(s, f);
    prompt.hidden = !sign || result || reading;
    if (!prompt.hidden) setHTML(prompt, word(sign));
    const arrowShown = idle && !covered(s) && ['first', 'cupHint', 'jugHint'].includes(sign);
    arrow.toggleAttribute('hidden', !arrowShown);
    if (arrowShown) {
      const v = choices(s)[0];
      place(arrow, grips[v]);
    }
    probe.hidden = !idle || !(pan || s.done === 1 && !s.tags.kettle && !s.tags.bucket);
    if (!probe.hidden) place(probe, grips.probe);
    trials.hidden = !idle || !covered(s) || locked(s);
    $('other-batch').hidden = !idle || s.station < 0 || locked(s);
    trace.hidden = !finished || !s.pours.length;
    if (!trace.hidden) {
      const key = [s.run, s.done, s.rehearsal, s.attempt, word('bath')].join('/');
      if (drawn !== key) {
        drawn = key;
        const before = s.pours.slice(0, -1).reduce((w, p) => watch(w, p), bath(f.start));
        const p = s.pours[s.pours.length - 1];
        setHTML(trace, strip(before, p, s.done === 1 ? s.tags[p.vessel]?.read : undefined));
      }
    }
    next.hidden = !finished;
    if (finished) setHTML(next, word(s.result !== 'right' ? 'retake' : demo(s) ? s.rehearsal ? 'blind' : 'againJug'
      : s.done + 1 === total ? 'wrap' : 'next') + '  ›');
    if (result && f.age > .04) return word(!s.lamps && f.age > 1.85 ? 'gone' : s.result);
    if (reading) return word(pan ? 'locate' : 'measure');
    if (pan) return word(s.elapsed < 2.7 && !s.attempt ? 'empty' : 'locate');
    if (demo(s)) return word(s.rehearsal ? 'tryJug' : 'tryCup');
    if (s.done === 1 && s.elapsed < 2.45 && !s.tags.kettle && !s.tags.bucket) return word('unmarked');
    return word(s.done < 2 ? 'order' : 'single', { n: order(s).goal });
  }
  return { label, render, hide() { root.hidden = true; spinning = undefined; } };
}
