import { lang, t, type Lang } from '../i18n';
import { card, closeCard } from './hud';

type Text = Record<Lang, string>;
export interface Question {
  id: string;
  round: string;
  objectives: string[];
  ask: Text;
  /** The first entry is the key. Shuffle just the display order. */
  options: Text[];
  why: Text;
}

/** Prefer the least recently answered question. Merely opening a card
 * cannot consume a question or skip it on the next visit. */
export function nextQuestion(questions: Question[], round: string, asked: string[]) {
  const pool = questions.filter(q => q.round === round);
  return pool.reduce((a, b) => asked.lastIndexOf(b.id) < asked.lastIndexOf(a.id) ? b : a);
}
/** Translate in place so switching languages cannot shuffle or submit again. */
export function pressCard(q: Question, on: { answered: (right: boolean, choseEn: string) => void; next: () => void }) {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const answer = order.indexOf(0);
  const el = card(`<div class="press"></div><h2></h2><div class="opts">${order.map((_, i) =>
    `<button data-i="${i}"><i>${i + 1}</i><span></span></button>`).join('')}</div>
    <p id="why" hidden></p><button class="big" id="go" hidden></button>`);
  const buttons = [...el.querySelectorAll<HTMLButtonElement>('.opts button')];
  const why = el.querySelector<HTMLElement>('#why')!, next = el.querySelector<HTMLElement>('#go')!;
  let chosen = -1;
  function redraw() {
    el.querySelector('.press')!.textContent = t('press');
    el.querySelector('h2')!.textContent = q.ask[lang];
    buttons.forEach((btn, i) => { btn.querySelector('span')!.textContent = q.options[order[i]][lang]; });
    next.textContent = t('next');
    if (chosen < 0) return;
    const verdict = document.createElement('b');
    verdict.textContent = t(chosen === answer ? 'right' : 'wrong');
    why.replaceChildren(verdict, q.why[lang]);
    why.hidden = next.hidden = false;
  }
  buttons.forEach((btn, i) => (btn.onclick = () => {
    if (chosen >= 0) return;
    chosen = i;
    buttons.forEach(b => { b.disabled = true; });
    buttons[answer].classList.add('right');
    if (chosen !== answer) btn.classList.add('wrong');
    redraw();
    on.answered(chosen === answer, q.options[order[chosen]].en);
  }));
  next.onclick = () => { closeCard(); on.next(); };
  redraw();
  return { answer, redraw };
}
