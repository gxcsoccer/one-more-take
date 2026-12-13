import { t } from '../../i18n';
import { $, setHTML } from '../../kit/hud';
import type { Point } from '../../kit/props/plugs';
import { backToDouble, impact, insert, lastAction, missAge, repair } from './direction';
import type { Save } from './progress';
import { final, inTime, rehearsal, rolling, shut, test } from './rules';
import type { buildSet } from './set';

export const word = (key: string) => t('stunt.' + key);
function put(el: Element, p: Point) {
  (el as HTMLElement).style.left = p.x + 'px';
  (el as HTMLElement).style.top = p.y + 'px';
}
function call(s: Save, age: number) {
  if (s.done === final) {
    if (!s.result) return !s.suspect ? 'suspect' : s.choice < 0 ? 'choose' : 'decide';
    if (age < 3.1) return 'watch';
    if (age < repair) return 'reveal.' + test(s.roll).fault;
    if (age < 9.12) return 'compare';
    return s.result === 'right' ? 'hit' : s.result === 'fault' ? 'missPart' : 'missPhoto';
  }
  if (s.result === 'right') {
    if (age < impact) return 'airborne';
    if (age < impact + 1.64) return 'bow';
    return rolling(s.done) ? 'runWin.' + s.done : s.done ? 'secondWin' : 'firstWin';
  }
  if (s.showing || s.result === 'wrong' && age < insert) return 'act.' + lastAction(s);
  if (s.result) {
    const fall = missAge(s, age);
    if (fall < 1.58) return 'miss';
    if (fall < backToDouble) return 'duck';
    if (rolling(s.done)) return s.result === 'early' && s.actions.length < 2 ? 'two' : s.result;
    return age >= 5.1 ? 'fixed' : s.done ? 'broken' : 'loose';
  }
  if (rolling(s.done)) {
    if (s.actions.length < 2) return s.actions.length ? 'once' : 'call';
    if (s.elapsed >= shut) return 'late';
    return inTime(s.elapsed) ? 'now' : 'wait';
  }
  return s.connected ? 'now' : s.done ? 'second' : 'first';
}
function advance(s: Save) {
  if (s.done === final) return s.result === 'right' ? 'finish' : 'retryTest';
  if (s.result !== 'right') return 'retry';
  if (s.done === final - 1) return 'secret';
  return rolling(s.done) ? 'nextRun' : s.done ? 'runs' : 'next';
}
export function booth(set: Awaited<ReturnType<typeof buildSet>>, on: {
  launch(): void; next(): void; slow(): void;
}) {
  const root = document.createElement('div');
  root.id = 'booth';
  root.hidden = true;
  $('hud').appendChild(root);
  root.innerHTML = `<button id="punch"></button>
    <svg id="hook-cue" viewBox="0 0 54 70" stroke="currentColor" stroke-width="4.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M8 65Q7 22 45 8M26 7L47 6L43 26"/></svg>
    <button id="stunt-slow"></button><button id="stunt-next"></button>`;
  const button = $('punch'), cue = $('hook-cue'), more = $('stunt-next'), speed = $('stunt-slow');
  button.onclick = on.launch;
  more.onclick = on.next;
  speed.onclick = on.slow;
  function label() { set.paint(); }
  function render(s: Save, age: number, held: boolean, finished: boolean) {
    root.hidden = false;
    const hidden = s.done === final;
    button.hidden = !!s.result || s.showing;
    button.classList.toggle('slate', hidden);
    button.setAttribute('aria-label', word(hidden ? 'seal' : 'jump'));
    button.toggleAttribute('disabled', hidden && (!s.suspect || s.choice < 0));
    put(button, hidden ? set.grips.board : set.grips.button);
    cue.toggleAttribute('hidden', !rehearsal(s.done) || !!s.result || s.connected || held);
    cue.classList.toggle('flip', !!s.done);
    put(cue, set.grips.plug);
    more.hidden = !finished;
    if (finished) setHTML(more, word(advance(s)) + '  ›');
    speed.hidden = !hidden || !!s.result;
    if (!speed.hidden) setHTML(speed, word(s.slow ? 'normal' : 'slow'));
    const text = word(call(s, age));
    $('caption').classList.toggle('long', text.length > 33);
    return text;
  }
  return { render, label, hide() { root.hidden = true; } };
}
