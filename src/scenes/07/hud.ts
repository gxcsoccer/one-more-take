import { t } from '../../i18n';
import { $, setHTML } from '../../kit/hud';
import type { Key } from '../../sim/mail';
import { finished, shut, type Frame } from './direction';
import { belt, dispute, due, fault, final, letters, limit, running, testing, type Dispute, type Guess } from './rules';
import type { Save } from './progress';
import type { buildSet } from './set';

export const word = (key: string, vars?: Record<string, string | number>) => t('mail.' + key, vars);
const nameOf = (index: number) => index ? 'B' : 'A';
export function reason(s: Save) {
  const { index, result } = fault(s);
  return result === 'right' ? word('onboard') : word('miss.' + result, { name: nameOf(index) });
}
export const nextBelt = (s: Save) => s.done === belt && s.result === 'right' && s.index < 2;
export function title(s: Save, age: number) {
  if (finished(s, age)) {
    if (nextBelt(s) || dispute(s) === 'can') return '';
    return word(s.result === 'right' || s.result === 'seen' ? 'next' : 'again');
  }
  if (s.result) return '';
  if (s.done === belt && !due(s)) return word('stamp');
  if (s.done === final && s.index === 2 && age >= shut) return word('action');
  return '';
}

export function caption(s: Save, f: Frame, age: number, hint: boolean) {
  if (!s.opened) return '';
  const done = finished(s, age);
  if (testing(s)) {
    const kind = dispute(s);
    if (!kind) return word('choose');
    if (!s.result) return word('will.' + kind);
    if (done) return word('saw.' + kind);
    return word(kind === 'can' ? 'weighing' : age < 4.53 ? 'measuring' : 'equal');
  }
  if (s.done === final) {
    if (done) return reason(s);
    if (s.result) {
      if (f.reel < 0) return word('rolling');
      const name = nameOf(f.reel);
      return word('reel', { name }) + (f.print ? ' · ' + word(letters(s)[f.reel].result) : '');
    }
    if (age < shut) return word('rolling');
    if (s.index === 2) return word('ready');
    if (s.plans[s.index].length === 2) return word('tries');
    if (s.index === 1) return word('pickB');
    return word(age < 3.1 && !s.plans[0].length ? 'mid' : 'pickA');
  }
  if (s.done === belt) {
    if (f.print) return word(s.result !== 'right' ? s.result : nextBelt(s) ? 'belt.go' : 'belt.right');
    if (s.result) return word('belt.drop');
    if (!running(s)) return word(age > 4 && age < 8 ? 'belt.pips' : 'belt.start');
    return word('belt', { n: s.index + 1 });
  }
  if (done && !s.attempt && s.stats.free) return word('free');
  return f.print ? word(s.result) : word(hint ? 'hint' : 'intro');
}

export function counter(set: Awaited<ReturnType<typeof buildSet>>, act: {
  press(k: Key): void; clap(): void; pick(k: Dispute): void; guess(g: Guess): void;
  lock(i: number): void; undo(): void;
}) {
  const host = $('hud');
  const group = document.createElement('div');
  group.hidden = true;
  host.append(group);
  const button = (name: string, click: () => void, style = 'post-key') => {
    const b = document.createElement('button');
    b.id = 'mail-' + name;
    b.className = style;
    b.onclick = click;
    group.appendChild(b);
    return b;
  };
  const left = button('in', () => act.press('in')), right = button('out', () => act.press('out'));
  const board = button('clap', act.clap);
  const seals = [0, 1].map(i => button('seal-' + i, () => act.lock(i), 'post-key post-seal'));
  const undo = button('undo', act.undo);
  const can = button('can', () => act.pick('can'), 'post-tag');
  const bell = button('bell', () => act.pick('bell'), 'post-tag');
  const choices = document.createElement('div');
  choices.className = 'post-choices';
  const same = button('same', () => act.guess('same'), 'post-answer');
  const up = button('up', () => act.guess('up'), 'post-answer');
  const next = button('next', act.clap, 'post-answer');
  choices.append(same, up, next);
  const speech = document.createElement('div'), timer = document.createElement('div');
  speech.className = 'post-says';
  timer.className = 'mail-timer';
  group.append(speech, choices, timer);
  function pin(b: HTMLButtonElement, pos: { x: number; y: number }, label: string, visible: boolean) {
    b.hidden = !visible;
    if (!visible) return;
    b.style.left = pos.x + 'px';
    b.style.top = pos.y + 'px';
    b.setAttribute('aria-label', label);
  }
  return {
    hide() { group.hidden = true; },
    render(s: Save, f: Frame, age: number, open: boolean, boardText: string, loading: boolean) {
      group.hidden = false;
      const g = set.grips, kind = dispute(s);
      const hint = !s.done && !s.result && s.opened && (s.attempt > 0 || age > 6);
      pin(left, g.in, word('airIn'), open);
      pin(right, g.out, word('airOut'), open);
      right.classList.toggle('help', hint);
      pin(board, g.board, boardText, !!boardText);
      const choose = s.done === 1 && !s.first && !loading;
      pin(can, g.can, word('pick.can'), choose);
      pin(bell, g.bell, word('pick.bell'), choose);
      if (choose) {
        setHTML(can, '<span>' + word('pick.can') + '</span>');
        setHTML(bell, '<span>' + word('pick.bell') + '</span>');
      }
      const predicting = !!kind && !s.result && !loading;
      const canNext = kind === 'can' && finished(s, age);
      choices.hidden = !predicting && !canNext;
      same.hidden = up.hidden = !predicting;
      next.hidden = !canNext;
      if (!choices.hidden) {
        setHTML(same, word('same'));
        setHTML(up, word('up'));
        setHTML(next, word('next') + ' →');
        up.style.order = s.done === 1 ? '1' : '-1';
      }
      speech.hidden = !predicting && !finished(s, age) || !kind || loading;
      if (!speech.hidden) {
        speech.classList.toggle('weigh', kind === 'can');
        setHTML(speech, word((predicting ? 'claim.' : s.guess === 'up' ? 'yes.' : 'no.') + kind));
      }
      const plan = f.cover === 1 && !s.result;
      seals.forEach((seal, i) => {
        const label = word(i < s.index ? 'unseal' : 'seal', { name: nameOf(i) });
        pin(seal, g.seals[i], label, plan);
        if (!plan) return;
        seal.disabled = i > s.index;
        seal.classList.toggle('help', i === s.index);
        setHTML(seal, s.plans[i].map(k => '<span class="' + k + '">' + word(k) + '</span>').join(''));
      });
      pin(undo, g.undo, word('undo'), plan);
      undo.disabled = !s.index && !s.plans[0].length;
      timer.hidden = !running(s) || !!s.result;
      if (!timer.hidden) timer.style.transform = 'scaleX(' + (1 - s.elapsed / limit) + ')';
      return loading ? word('wait') : caption(s, f, age, hint);
    },
  };
}
