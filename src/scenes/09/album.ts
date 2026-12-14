import { $, card, showScenes } from '../../kit/hud';
import { Album } from '../../kit/album';
import { lang } from '../../i18n';
import { bloopers, diary, joke, name, say, title, type Blooper } from './copy';
import type { Note } from './care';
import type { Level, Part } from './model';
import type { Clip } from './roll';
import { canAsk, ownQuestion, questionLimit, type Journal } from './journal';
import { silhouette } from './silhouettes';
import './wrap.css';

// The prototype uses the shared darkroom and paper layout, but never
// imports or writes progress or photographs from another shoot.
export class TabAlbum extends Album {
  constructor(run: number) {
    super('plant-rehearsal', run);
    this.prints.fill('');
  }
  override add(i: number, url: string) {
    this.prints[i] = url;
  }
}
function windowCard(html: string, kind = '') {
  const el = card(html);
  el.classList.add('storm-card');
  if (kind) el.classList.add(kind);
  el.scrollTop = 0;
  return el;
}
const backToPhotos = () => say('回到照片', 'Back to photos');
const newScene = () => say('换一场', 'Change scene');
const myQuestion = () => say('关于植物，你还想知道什么？', 'What else would you like to know about plants?');

function askOwn(j: Journal, el: HTMLElement) {
  el.insertAdjacentHTML(
    'beforeend',
    `<form id="ask-own">
    <label for="question">${myQuestion()}<small>${say('看到哪一幕，你还想查什么？', 'What did you notice and what would you test next?')}</small></label>
    <textarea id="question" maxlength="${questionLimit}" rows="2" autocomplete="off" spellcheck="false"></textarea>
    <div><button type="submit" id="keep">${say('印在报上', 'Save for paper')}</button><small role="status"></small></div>
  </form>`
  );
  const field = $<HTMLTextAreaElement>('question'),
    keep = $<HTMLButtonElement>('keep');
  const update = () => {
    const saved = !!j.question && ownQuestion(j.draft) === j.question;
    keep.disabled = !canAsk(j.draft, j.question);
    $('ask-own').querySelector('[role=status]')!.textContent = saved
      ? say('已记在本页', 'Saved in this tab')
      : say('只留在本页', 'Only in this tab');
  };
  field.value = j.draft;
  field.oninput = () => {
    j.draft = field.value;
    update();
  };
  $('ask-own').onsubmit = e => {
    e.preventDefault();
    if (j.save(field.value)) {
      field.value = j.question;
      update();
    }
  };
  update();
}
function notebook(j: Journal, back: () => void) {
  const answers = j.answers();
  const asked = answers.filter(x => x.count > 0);
  const entries = j.history();
  const el = windowCard(
    `<h1>${say('家长记录', 'For grown-ups')}</h1>
    <p>${say('只记第一次选择的分数。重试次数和选择一并保留。', 'Marks use the first choice. All attempts stay in this tab.')}</p>
    <h3>${say('采访', 'Interview')}　${asked.reduce((n, x) => n + x.marks, 0)} / ${asked.length * 2}</h3>
    <ol id="first-choices"></ol><p id="saved-question"></p>
    <h3>${say('每次开拍', 'Take log')}</h3>
    <table><thead><tr>${[say('场次', 'Level'), say('第几次', 'Try'), say('摆法', 'Setup'), say('结果', 'What happened')].map(x => '<th>' + x + '</th>').join('')}</tr></thead><tbody></tbody></table>
    <footer><button id="back">${backToPhotos()}</button></footer>`,
    'plant-notes'
  );
  for (const a of asked) {
    if (!a.q || !a.option) continue;
    const item = document.createElement('li');
    const all = entries.filter(e => e.kind === 'quiz' && e.data?.round === a.round);
    const attempts = all.map(e => a.q!.options.find(o => o.en === e.data?.chose)?.[lang]).join(' → ');
    item.textContent = [
      a.q.objectives.join(' / '),
      a.q.ask[lang],
      say('首次选了“' + a.option.zh + '”', 'First choice “' + a.option.en + '”'),
      a.marks + ' / 2',
      a.count > 1 ? attempts : '',
    ]
      .filter(Boolean)
      .join(' · ');
    item.dataset.round = a.round;
    $('first-choices').append(item);
  }
  $('saved-question').textContent = 'P02 · ' + (j.question || say('还没留下自己的问题', 'No question saved yet'));
  const rows = el.querySelector('tbody')!;
  for (const e of entries) {
    if (e.kind !== 'take' || !e.data) continue;
    const d = e.data;
    const level = Number(d.level) as Level;
    const label =
      level === 7
        ? entries
            .filter(x => x.shot.startsWith('plant-day-') && x.data?.take === d.take)
            .map(x => diary(x.data as unknown as Note))
            .join('\n')
        : [d.foot, d.trunk, d.crown].map(id => name(id as Part, level)).join(' · ');
    const outcome = d.result === 'bloom' || d.result === 'star' ? say('拍成了', 'Got it') : joke(d.result as Blooper);
    const row = rows.insertRow();
    for (const v of [level, d.attempt, label, outcome]) row.insertCell().textContent = String(v);
  }
  $('back').onclick = back;
}
function paper(album: Album, j: Journal, back: () => void) {
  const el = windowCard(
    `<div id="front-page"></div>
   <footer><button id="back">${backToPhotos()}</button><button id="lot">${newScene()}</button></footer>`,
    'plant-paper'
  );
  const findings = j.answers();
  const page = album.paper(
    say('明星和替身，顶住了！', 'Star and doubles weather the storm'),
    findings.map(a => a.q?.caption[lang] ?? ''),
    true
  );
  page.querySelector('.read-paper')?.remove();
  const note = document.createElement('div');
  note.className = 'question-print';
  const tag = document.createElement('strong');
  tag.textContent = j.question ? say('我的问题', 'My question') : say('明日头版', 'Tomorrow’s front page');
  note.append(tag);
  if (j.question) note.append(document.createTextNode(j.question));
  page.append(note);
  el.querySelector('#front-page')!.append(page);
  $('back').onclick = back;
  $('lot').onclick = showScenes;
}

export type Page = 'album' | 'paper' | 'outtakes';
interface Wrap {
  photos: ReadonlyMap<Level, string>;
  reel: ReadonlyMap<Blooper, Clip>;
  signed: number[];
  notes: Note[];
  journal: Journal;
  album: Album;
  leave: (level?: Level) => void;
  ask: () => void;
  film: () => void;
  auto: boolean;
}
export function prints(w: Wrap, where: Page = 'album') {
  const { photos, reel, signed, notes, journal: j, leave, album } = w;
  const count = reel.size + ' / ' + bloopers.length;
  const name = say('花絮集锦', 'Outtakes');
  const full = reel.size === bloopers.length;
  function still(key: Blooper, clip: Clip) {
    const el = windowCard(`<h1>${joke(key)}</h1>
      <img alt="" class="still">
      <footer>
      <button id="back">${name}</button>
      <button id="reshoot">${say('重拍', 'Reshoot')} · ${title(clip.level)}</button></footer>`);
    el.querySelector('img')!.src = clip.url;
    $('back').onclick = outtakes;
    $('reshoot').onclick = () => leave(clip.level);
  }
  function outtakes() {
    const el = windowCard(`<h1>${name} · ${count}</h1>
      <p>${full ? say('明星勉强同意签名了！', 'Our star finally agreed to sign!') : say('点影子回去找花絮。集齐后，明星会签名放映！', 'Tap a shadow to reshoot. Find them all for a signed movie!')}</p>
      <div class="proofs negatives"></div>
      <footer><button id="back">${backToPhotos()}</button>${full ? '<button id="screen-film">' + say('放映花絮', 'Play film') + '</button>' : ''}</footer>`);
    const roll = el.querySelector('.proofs')!;
    for (const key of bloopers) {
      const item = document.createElement('button'),
        clip = reel.get(key);
      if (!clip) {
        const hint = silhouette(key);
        item.className = 'unseen';
        item.dataset.hint = key;
        item.innerHTML = hint.art + '<span>' + say('第 ' + hint.level + ' 关', 'Level ' + hint.level) + '</span>';
        item.setAttribute('aria-label', say('重拍', 'Reshoot') + ' ' + title(hint.level) + ' · ' + hint.label);
        item.onclick = () => leave(hint.level);
      } else {
        item.dataset.blooper = key;
        item.innerHTML = '<img alt=""><span>' + joke(key) + '</span>';
        item.querySelector('img')!.src = clip.url;
        item.onclick = () => still(key, clip);
      }
      roll.append(item);
    }
    $('back').onclick = page;
    if (full) $('screen-film').onclick = w.film;
  }
  function page() {
    const complete = j.stats.asked === 3;
    const el = windowCard(
      `<header><h1>${say('收工啦！', 'That’s a wrap!')} <span>★ ${signed.length} / 7</span></h1>
      <button id="reel">${name}　${count}</button></header>
      <p class="model-note">${say('替身是机器。真植物的根、茎、叶长在一起，不能拆下来换。', 'The double is a machine. A real plant’s roots, stem and leaves grow together. Leave them attached.')}</p>
      <div id="prints"></div>
      <div id="question-box"></div>
      <footer><button id="to-press">${complete ? say('看明日头版', 'Read the paper') : j.stats.asked ? say('继续采访', 'Resume interview') : say('接受采访', 'Meet the press')}　${j.stats.asked}/3</button>
      <button id="restart-all">${say('再玩一次', 'Play again')}</button>
      <button id="notebook">${say('家长记录', 'For grown-ups')}</button>
      <button id="lot">${newScene()}</button></footer>`,
      'contact-sheet'
    );
    const groups: [Level[], string, string][] = [
      [[1, 6], say('根', 'Roots'), say('抓牢土，吸收水和矿物质。', 'Hold on and take in water and minerals.')],
      [[2, 4], say('茎', 'Stem'), say('撑起花和叶，运送水和食物。', 'Supports the top and carries water and food.')],
      [
        [3, 5],
        say('叶子', 'Leaves'),
        say('用光、水和二氧化碳做食物。', 'Use light, water and carbon dioxide to make food.'),
      ],
      [[7], say('照料', 'Care'), say('看看这三天的变化。', 'Look back over three days.')],
    ];
    for (const [levels, topic, idea] of groups) {
      const row = document.createElement('section');
      row.className = 'lesson';
      const label = document.createElement('div');
      label.innerHTML = '<strong>' + topic + '</strong><span>' + idea + '</span>';
      row.append(label);
      for (const n of levels) {
        const url = photos.get(n)!;
        const print = document.createElement('button');
        print.dataset.level = String(n);
        print.innerHTML = '<b>' + n + (signed.includes(n) ? ' ★' : '') + '</b><img alt=""><span>' + title(n) + '</span>';
        print.setAttribute('aria-label', say('重拍', 'Reshoot') + ' ' + title(n));
        print.querySelector('img')!.src = url;
        print.onclick = () => leave(n);
        row.append(print);
      }
      if (levels.includes(7)) {
        const log = document.createElement('button');
        log.id = 'journal';
        log.textContent = say('三天日记', 'Diary');
        log.onclick = () => {
          windowCard(`<h1>${say('三天日记', 'Three days on set')}</h1>
            <ol id="observations">${notes.map(n => '<li>' + diary(n) + '</li>').join('')}</ol>
            <button id="back">${backToPhotos()}</button>`);
          $('back').onclick = page;
        };
        row.append(log);
      }
      $('prints').append(row);
    }
    el.querySelector('#prints')!.insertAdjacentHTML(
      'afterend',
      '<p class="reshoot-tip">' +
        say('点照片重拍，补星星，收集花絮。', 'Tap a photo to reshoot, earn a star or find an outtake.') +
        '</p>'
    );
    askOwn(j, $('question-box'));
    $('notebook').onclick = () => notebook(j, page);
    $('to-press').onclick = () => (complete ? paper(album, j, page) : w.ask());
    $('reel').onclick = () => (full && w.auto ? w.film() : outtakes());
    $('restart-all').onclick = () => leave();
    $('lot').onclick = showScenes;
  }
  if (where === 'outtakes') outtakes();
  else if (where === 'paper') paper(album, j, page);
  else page();
}
