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
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/**
 * One exam-style question from a reporter. Returns which button holds the right answer.
 * `answered` runs once, when the child chooses; `next` when they press on.
 */
export function pressCard(q: Question, on: { answered: (right: boolean, choseEn: string) => void; next: () => void }): number {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const answer = order.indexOf(0);
  const el = card(`<div class="press">${t('press')}</div><h2>${esc(q.ask[lang])}</h2><div class="opts">${order.map((o, i) => `<button data-i="${i}"><i>${i + 1}</i><span>${esc(q.options[o][lang])}</span></button>`).join('')}</div><p id="why" hidden></p><button class="big" id="go" hidden>${t('next')}</button>`);
  const buttons = [...el.querySelectorAll<HTMLButtonElement>('.opts button')];
  buttons.forEach(btn => (btn.onclick = () => {
    const chosen = Number(btn.dataset.i), right = chosen === answer;
    buttons.forEach((x, i) => { x.disabled = true; if (i === answer) x.classList.add('right'); else if (i === chosen) x.classList.add('wrong'); });
    const why = el.querySelector<HTMLElement>('#why')!;
    why.innerHTML = `<b>${t(right ? 'right' : 'wrong')}</b>${esc(q.why[lang])}`;
    why.hidden = false;
    el.querySelector<HTMLElement>('#go')!.hidden = false;
    on.answered(right, q.options[order[chosen]].en);
  }));
  el.querySelector<HTMLElement>('#go')!.onclick = () => { closeCard(); on.next(); };
  return answer;
}
