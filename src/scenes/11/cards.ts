import { bilingual, t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import { $, card } from '../../kit/hud';
import { p, type Level } from './model';
import { intake, plan, span } from './performance';
import { project, type SetView } from './project';
import { askOwn, book, id, questionLimit, restore, type Save } from './progress';
import { bank, rounds } from './questions';

const words = (key: string) => t('stunt.' + key);
const ideas: [string, Level[]][] = [
  ['skeleton', [3]], ['muscle', [1, 2]], ['breath', [5]], ['digestion', [5]], ['bloodFlow', [4, 6, 7]],
];

/** A child's words stay text, including when they look like markup. */
function questionBox(parent: Element, s: Save) {
  const box = document.createElement('aside'), label = document.createElement('strong');
  box.className = 'stunt-own';
  label.textContent = words('ownTitle');
  parent.insertBefore(box, parent.querySelector('footer'));
  function show() {
    box.hidden = !s.question;
    box.replaceChildren(label, s.question);
  }
  show();
  return show;
}

export function gold() {
  return `<svg viewBox="0 0 64 64" aria-hidden="true" class="gold-seal">
    <path fill="#cf4926" d="M14 33 4 60l14-6 8 8 7-23 9 23 6-9 14 7-14-29Z"/>
    <circle cx="32" cy="27" r="24" fill="#ffb428" stroke="#fff5b3" stroke-width="4"/>
    <path fill="#fffad0" stroke="#b15b14" stroke-width="2" d="m32 9 5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1Z"/>
  </svg>`;
}

/** Save a few socket names per print. The camera can reconstruct the
 * actual winning setup at any size, with no stored image of the child. */
export function filmBook(set: SetView) {
  const prints = new Map<string, string>();
  function photo(s: Save, n: Level, idea: string) {
    const sites = s.wins[n - 1];
    const key = [idea, n, ...sites].join(',');
    if (prints.has(key)) return prints.get(key)!;
    const b = restore(n, sites), run = plan(b);
    const close = n === 5 || n === 6, breathing = idea === 'breath';
    const at = close ? -1 : n === 3 ? 1.19 : n === 7 ? 2 * span + 1.33 : run.duration;
    const supply = n < 4 ? 0 : breathing ? 0.87 : n === 5 ? 3.49 : n === 6 ? 4.2 : intake;
    project(set, b, run, { at, supply, clock: 0.6, time: Math.max(0, at) + supply });
    const src = breathing ? set.print(false, p(288, 213), 2.3) : n === 5 ? set.print(false, p(261, 417), 2.9)
      : n === 6 ? set.print(false, p(428, 382), 1.97)
      : n === 3 ? set.print(false, p(288, 526), 1.79) : set.print();
    if (src) prints.set(key, src);
    return src;
  }
  let current: { n: Level; idea: string } | undefined;
  function enlarge(s: Save, n: Level, idea: string, again: (level: Level) => void, finish: () => void) {
    current = { n, idea };
    const el = card(`<h1>${n} · ${words('goal' + n)}</h1>
      <figure>${s.stamped[n - 1] ? gold() : ''}</figure><p>${words(idea)}</p>
      <footer><button class="big ghost" id="film-back">${words('album')}</button>
      <button class="big" id="reshoot">${words('shootAgain')}</button></footer>`);
    el.classList.add('stunt-detail');
    const src = photo(s, n, idea);
    if (src) {
      const img = new Image();
      img.src = src;
      img.alt = words('goal' + n);
      el.querySelector('figure')!.append(img);
    }
    $('film-back').onclick = () => show(s, again, finish);
    $('reshoot').onclick = () => again(n);
  }
  function show(s: Save, again: (level: Level) => void, finish: () => void) {
    current = undefined;
    const el = card(`<header><h1>${words('albumTitle')}</h1><p>${words('model')}</p></header>
      <div class="stunt-ideas"></div>
      <footer><p>${words('albumHint')}</p><button class="big" id="to-wrap">${words('wrapNext')}</button></footer>`);
    el.classList.add('stunt-album');
    for (const [idea, takes] of ideas) {
      const row = document.createElement('div');
      const text = document.createElement('p');
      text.textContent = words(idea);
      row.append(text);
      for (const level of takes) {
        const src = photo(s, level, idea);
        const print = document.createElement('button');
        print.className = 'stunt-print';
        print.dataset.level = String(level);
        const star = s.stamped[level - 1];
        print.setAttribute('aria-label', [level, words('goal' + level), words(idea), star ? words('clean') : '', words('shootAgain')].join(' '));
        print.innerHTML = '<b>' + level + '</b>' + (star ? gold() : '');
        if (src) {
          const img = new Image();
          img.src = src;
          img.alt = words('goal' + level);
          print.append(img);
        } else print.append(words('goal' + level));
        print.onclick = () => enlarge(s, level, idea, again, finish);
        row.append(print);
      }
      row.dataset.system = idea;
      el.querySelector('.stunt-ideas')!.append(row);
    }
    questionBox(el, s);
    $('to-wrap').onclick = finish;
  }
  function redraw(s: Save, again: (level: Level) => void, finish: () => void) {
    if (current) enlarge(s, current.n, current.idea, again, finish);
    else show(s, again, finish);
  }
  return { show, redraw, clear: () => prints.clear() };
}

export function wrapCard(s: Save, album: Album, again: () => void, press: () => void,
  photos: () => void, checkpoint: () => void, expanded: boolean, draft: string) {
  const entries = book.forRun(s.run);
  const answers = firstAnswers(entries, rounds, bank);
  const complete = s.stats.asked === rounds.length;
  const score = [['shots', s.stats.shots], ['misses', s.stats.misses], ['time', clock(s.stats.time)]];
  const head = ['take', 'tryNo', 'result'].map(key => '<th>' + words(key) + '</th>').join('');
  wrap(id, complete, album, answers, `<div class="wrap-lead"><div><h1>${words('wrap')}</h1>
      <button class="view-film" id="to-album">${words('album')}</button></div></div>
    <form id="ask-own">
      <label for="question">${words('own')}</label>
      <textarea id="question" rows="2" maxlength="${questionLimit}" autocomplete="off"></textarea>
      <button type="submit">${words('ask')}</button>
      <small role="status"></small>
    </form>
    <details id="notebook"><summary>${words('book')}</summary>
      <div class="take-score">${score.map(([label, n]) => '<span>' + words(String(label)) + '<b>' + n + '</b></span>').join('')}</div>
      ${answerMarks(answers)}
      <table><thead><tr>${head}</tr></thead><tbody></tbody></table>
    </details>`, again, press, expanded);
  $('to-album').onclick = photos;
  const paper = document.querySelector('.wrap-lead .newspaper');
  let updatePaper: (() => void) | undefined;
  if (paper) {
    $('to-album').after($('ask-own'));
    const story = document.createElement('div');
    story.className = 'stunt-story';
    const columns = document.createElement('div');
    columns.className = 'stunt-findings';
    // The first interview rotates. Match each photograph to the actual
    // question on this shoot, even if a print could not be saved.
    paper.querySelectorAll('.photo-fact').forEach(label => label.remove());
    for (const [i, round] of rounds.entries()) {
      const first = entries.find(e => e.kind === 'quiz' && e.data?.round === round);
      const q = bank.find(question => question.id === first?.data?.question);
      const column = document.createElement('div'), title = document.createElement('strong');
      title.className = 'photo-fact';
      title.textContent = answers[i].caption;
      column.append(title, q ? words(q.id.slice('double-'.length) + '.finding') : '');
      columns.append(column);
    }
    story.append(columns);
    updatePaper = questionBox(story, s);
    paper.append(story);
  }
  const rows = $('notebook').querySelector('tbody')!;
  for (const { data, kind } of entries) {
    if (kind === 'quiz' || !data || typeof data.reason !== 'string' || !Number.isInteger(data.level) ||
        !Number.isInteger(data.attempt) || !bilingual('stunt.' + data.reason).en) continue;
    const row = rows.insertRow();
    for (const value of [data.level, data.attempt, words(data.reason)]) row.insertCell().textContent = String(value);
  }
  const form = $<HTMLFormElement>('ask-own'), field = $<HTMLTextAreaElement>('question');
  field.value = draft;
  const update = () => {
    const next = field.value.trim(), same = !!next && next === s.question;
    form.querySelector('small')!.textContent = words(same ? 'kept' : 'local');
    form.querySelector('button')!.disabled = same || !/\p{L}/u.test(next);
  };
  field.oninput = update;
  form.onsubmit = event => {
    event.preventDefault();
    const entry = askOwn(s, field.value);
    if (!entry) return;
    book.record(entry);
    checkpoint();
    updatePaper?.();
    update();
  };
  update();
}
