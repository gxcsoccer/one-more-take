import './wrap.css';
import { lang, t } from '../../../i18n';
import { Album } from '../../../kit/album';
import { $, card, closeCard } from '../../../kit/hud';
import { interview, nextQuestion } from '../../../kit/quiz';
import type { Stage } from '../../../kit/stage';
import { say } from './copy';
import { interviews, observation, rounds, type Insert } from './interviews';
import { type Board, type Level, type Take } from './model';
import { proof } from './proof';
import type { build } from './set';

// The prototype never reads or updates the player's production progress.
class TrialPaper extends Album {
  constructor() { super('bath-trial', -1); this.prints.fill(''); }
  override add(i: number, image: string) { this.prints[i] = image; }
}
const ideas: { levels: Level[]; title: [string, string]; line: [string, string] }[] = [
  { levels: [1, 6], title: ['量一量，等一等', 'Measure and wait'],
    line: ['等红柱停稳，或等纸带上的线走平，再读水温。', 'Read when the column stops moving or the pen draws a flat line.'] },
  { levels: [2, 3], title: ['有多烫，有多少', 'How hot? How much?'],
    line: ['要知道浴缸能暖多少，得看水温，也得看水量。', 'Both the temperature and the amount of water matter.'] },
  { levels: [4, 7], title: ['热从哪里来', 'Where heat comes from'],
    line: ['火、电炉和太阳都是热源。毯子能保温，自己不发热。', 'Fire, a working stove and sunshine supply heat. A blanket slows cooling.'] },
  { levels: [5], title: ['直到一样热', 'Until both are equally warm'],
    line: ['热从热的地方传到冷的地方，直到两边一样热。', 'Heat travels from warmer to cooler places until both reach the same temperature.'] },
];
const title = (n: Level) => [
  say('哪一壶水是热的？', 'Which jug is hot?'), say('滚烫的小杯', 'The very hot cup'),
  say('试水温', 'The toe test'), say('窗台的阳光', 'The sunny sill'),
  say('石头鸭', 'The stone duck'), say('泡泡下的秘密', 'Under the foam'), say('海啸！', 'The big wave!'),
][n - 1];

// A three-claw flourish and a hand-drawn star on every signed print.
export const autograph = (n: number) => `<svg class="signature" viewBox="0 0 152 68" role="img"
  aria-label="${say('一条过，签名', 'Signed first take')} ${n}" style="rotate:${n % 2 ? -7 : 4}deg">
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path stroke="#fff1ac" stroke-width="10" d="M15 47 Q35 0 39 16 L30 45 Q69 -8 60 22 L47 46 Q69 18 80 27 Q84 31 67 43 Q96 34 111 20 M12 60 Q60 44 134 49"/>
    <path stroke="#922819" stroke-width="5" d="M15 47 Q35 0 39 16 L30 45 Q69 -8 60 22 L47 46 Q69 18 80 27 Q84 31 67 43 Q96 34 111 20 M12 60 Q60 44 134 49"/>
    <path fill="#ffd15e" stroke="#912417" stroke-width="3" d="M119 2 125 16 144 14 130 27 137 42 119 32 102 42 109 26 96 15 113 16Z"/>
  </g></svg>`;

type SetView = Awaited<ReturnType<typeof build>>;
type Page = 'album' | 'detail' | 'wrap' | 'press' | 'paper';
interface Answer { id: Insert; choice: number; right: boolean }
type Collection = Map<Level, { photo: string; reading: number }>;
export function wrapParty(stage: Stage, set: SetView, stamps: number[], play: (sound: string, pitch?: number) => void,
  resume: (level?: Level) => void) {
  let page: Page | undefined, detail: Level = 1;
  let paper = new TrialPaper(), expanded = false, editing = false;
  const collection: Collection = new Map();
  const asked: string[] = [];
  let answers: Answer[] = [], news: Insert[] = [];
  let draft = '', caption = '';
  let quiz: ReturnType<typeof interview> | undefined;
  let experiment: ReturnType<typeof proof> | undefined;
  let running: { id: Insert; choice: number; time: number; resolve?: () => void } | undefined;

  // Repose the actual winning arrangement. A skip never leaves a blank print.
  function remember(b: Board, take: Take) {
    const n = b.level;
    const at = [0, take.flowAt + .81, take.flowAt + .99, take.flowAt + .71, 1.71,
      take.contactAt + 1.04, take.end, take.waveAt + 1.43][n];
    set.draw(b, 1.23, take.frame(at), undefined, undefined, 0, 2.8);
    stage.render(0);
    const canvas = stage.renderer.domElement;
    const frame = document.createElement('canvas');
    frame.width = 560;
    frame.height = 420;
    const c = frame.getContext('2d')!;
    const h = Math.min(canvas.width * .75, canvas.height);
    c.drawImage(canvas, (canvas.width - h * 4 / 3) / 2, (canvas.height - h) / 2,
      h * 4 / 3, h, 0, 0, 560, 420);
    if (n === 6) c.drawImage($('strip').querySelector('canvas')!, 13, 54, 179, 129);
    let photo = '';
    try { photo = frame.toDataURL('image/jpeg', .85); } catch { /* A reading still makes a usable print. */ }
    collection.set(n, { photo, reading: take.evidence.after });
  }
  function clear() {
    paper = new TrialPaper();
    answers = [];
    news = [];
    caption = draft = '';
    collection.clear();
    expanded = editing = false;
  }
  function leave(n?: Level) {
    page = undefined;
    closeCard();
    experiment?.hide();
    document.body.classList.remove('bath-finished', 'bath-press');
    set.world.visible = true;
    if (!n) clear();
    resume(n);
  }
  function switchTo(next: Page) {
    page = next;
    document.body.classList.add('bath-finished');
    document.body.classList.toggle('bath-press', next === 'press');
    if (next !== 'press') {
      running = undefined;
      experiment?.hide();
      quiz = undefined;
    }
    set.world.visible = next !== 'press';
    stage.render(0);
  }
  function print(n: Level) {
    const p = collection.get(n)!;
    const signed = stamps.includes(n);
    const el = document.createElement('button');
    el.className = 'trial-print';
    el.dataset.level = String(n);
    el.setAttribute('aria-label', n + ' · ' + title(n) + (signed ? say(' · 已签名', ' · Signed') : ''));
    el.innerHTML = '<b>' + n + '</b>' + (signed ? autograph(n) : '');
    if (p.photo) {
      const image = new Image();
      image.alt = title(n);
      image.src = p.photo;
      el.append(image);
    } else el.append(title(n));
    return el;
  }
  function questionBeside(host: HTMLElement) {
    const text = document.createElement('aside');
    text.className = 'my-bath-question';
    const title = document.createElement('b');
    title.textContent = say('我的问题', 'My question');
    const own = document.createElement('span');
    text.append(title, own);
    host.append(text);
    const write = () => { own.textContent = caption; text.hidden = !caption; };
    write();
    return write;
  }
  function enlarge(n: Level) {
    switchTo('detail');
    detail = n;
    const idea = ideas.find(i => i.levels.includes(n))!;
    const finding = n === 7 ? say('两位演员怕冷怕热的程度不同。水量和热源都选对，两缸才刚好。',
      'The two stars like different temperatures. The amount of water and the heat source both matter.') : say(...idea.line);
    const el = card(`<h1>${n} · ${title(n)}</h1><figure></figure>
      <p>${finding}</p>
      <footer><button id="film-back">${say('返回相册', 'Album')}</button>
      <button id="reshoot">${say('再玩这一关', 'Play this take')}</button></footer>`);
    el.classList.add('bath-card', 'bath-print');
    const photo = print(n);
    photo.onclick = album;
    el.querySelector('figure')!.append(photo);
    $('film-back').onclick = album;
    $('reshoot').onclick = () => leave(n);
  }
  function album() {
    switchTo('album');
    const el = card(`<header><h1>${say('片场相册', 'The set album')}</h1>
      <span>${say('签名', 'Autographs')}　★ ${stamps.length} / 7</span></header>
      <div class="album-body"><div class="bath-pages"></div></div>
      <footer><p>${say('点照片放大，还可以再玩那一关。', 'Tap a print to enlarge it or play that take again.')}</p>
      <button id="to-wrap">${say('去庆功会', 'Wrap party')}　›</button></footer>`);
    el.classList.add('bath-card', 'bath-album');
    for (const idea of ideas) {
      const cell = document.createElement('article');
      cell.innerHTML = '<h2>' + say(...idea.title) + '</h2><div></div><p>' + say(...idea.line) + '</p>';
      for (const n of idea.levels) {
        const pic = print(n);
        pic.onclick = () => enlarge(n);
        cell.querySelector('div')!.append(pic);
      }
      el.querySelector('.bath-pages')!.append(cell);
    }
    questionBeside(el.querySelector<HTMLElement>('.album-body')!);
    $('to-wrap').onclick = finish;
  }
  function frontPage(el: HTMLElement) {
    const paperBody = document.createElement('article');
    paperBody.className = 'newspaper bath-edition';
    paperBody.innerHTML = `<div class="bath-mast">${t('press.masthead')}</div>
      <div class="bath-headline">${say('两位主角，掀起大浪！', 'Two stars make a splash!')}</div>
      <div class="bath-columns"></div>`;
    const columns = paperBody.querySelector('.bath-columns')!;
    news.forEach((id, index) => {
      const question = interviews.find(q => q.id === id)!;
      const item = document.createElement('article');
      const title = document.createElement('h3'), text = document.createElement('p');
      title.textContent = question.caption[lang];
      text.textContent = question.why[lang];
      const photo = new Image();
      photo.alt = title.textContent;
      if (paper.prints[index]) {
        photo.src = paper.prints[index];
        item.append(photo);
      }
      item.append(title, text);
      columns.append(item);
    });
    questionBeside(paperBody);
    const zoom = document.createElement('button');
    zoom.className = 'read-paper';
    const display = () => {
      el.classList.toggle('full', expanded);
      paperBody.classList.toggle('reading', expanded);
      zoom.setAttribute('aria-expanded', String(expanded));
      zoom.setAttribute('aria-label', expanded ? say('缩小报纸', 'Close full page') : say('放大报纸', 'Read full page'));
      zoom.textContent = expanded ? '×' : '↗';
    };
    zoom.onclick = () => { expanded = !expanded; display(); };
    paperBody.appendChild(zoom);
    display();
    return paperBody;
  }
  function finish() {
    const done = news.length === 3;
    const reading = done && !editing;
    switchTo(reading ? 'paper' : 'wrap');
    const el = card(`<header><h1>${say('收工啦！', 'That’s a wrap!')}</h1>
      <button id="to-album">${say('看相册', 'Album')}　★ ${stamps.length} / 7</button></header>
      <section><div class="bath-cover"></div>
      <form id="ask-own">
        <label for="question">${say('关于冷和热，你还想知道什么？', 'What else do you wonder about heat and cold?')}</label>
        <p>${say('如果只换一样东西，你还想试什么？', 'If you changed just one thing, what would you try?')}</p>
        <textarea id="question" rows="3" maxlength="180" autocomplete="off"></textarea>
        <button id="keep" type="submit"></button>
      </form></section>
      <footer><button id="new-shoot">${say('再玩一遍', 'Play again')}</button>
      <button id="edit-own" ${done ? '' : 'hidden'}>${reading ? say('我的问题', 'My question') : say('返回头版', 'Back to the paper')}</button>
      <button id="press" ${done ? 'hidden' : ''}>${news.length ? say('继续采访', 'Resume interview') : say('接受采访', 'Give an interview')}　›</button>
      </footer>`);
    el.classList.add('bath-card', 'bath-party');
    const cover = el.querySelector<HTMLElement>('.bath-cover')!;
    $('to-album').onclick = () => { editing = expanded = false; album(); };
    $('new-shoot').onclick = () => leave();
    $('edit-own').onclick = () => { editing = !editing; finish(); };
    if (reading) {
      el.classList.add('issue');
      cover.append(frontPage(el));
      return;
    }
    const pic = print(7);
    pic.onclick = () => { editing = false; enlarge(7); };
    cover.append(pic);
    const updateQuestion = questionBeside(cover);
    $('press').onclick = ask;
    const form = $<HTMLFormElement>('ask-own'), field = $<HTMLTextAreaElement>('question');
    const keep = $<HTMLButtonElement>('keep');
    field.value = draft;
    const update = () => {
      draft = field.value;
      const same = draft.trim() === caption && !!caption;
      keep.disabled = !draft.trim() || same;
      keep.textContent = same ? say('已记下 ✓', 'Noted ✓') : say('记在照片旁', 'Keep beside the print');
      updateQuestion();
    };
    field.oninput = update;
    form.onsubmit = e => {
      e.preventDefault();
      if (draft.trim()) caption = draft.trim();
      if (done) { editing = false; finish(); }
      else update();
    };
    update();
  }
  function ask() {
    switchTo('press');
    experiment ??= proof(stage, set.stock);
    const index = news.length;
    const round = rounds[index];
    const entry = nextQuestion(interviews, round, asked);
    const id = entry.id as Insert;
    const past = answers.filter(a => a.id === id);
    const lastChoice = past.at(-1)?.choice ?? -1;
    running = { id, choice: lastChoice, time: lastChoice < 0 ? 0 : 3.65 };
    const options = entry.options.map((option, choice) => ({
      ...option, act: () => new Promise<void>(resolve => {
        play('clap');
        running = { id, choice, time: 0, resolve };
      }),
    }));
    quiz = interview({ ...entry, options }, index, past.length, paper, {
      lastChoice, pose: () => {}, observe: () => observation(id),
      record: (right, choice) => {
        answers.push({ id, choice: options.findIndex(o => o.en === choice), right });
        if (right) { asked.push(id); news.push(id); }
      },
      reveal: right => play(right ? 'wake' : 'miss'),
      photo: async () => experiment!.photo(),
      next: () => news.length < 3 ? ask() : finish(),
      leave: finish,
    });
    experiment.draw(id, lastChoice, running.time);
  }
  function tick(dt: number, dirty: boolean) {
    if (page !== 'press' || !running || !experiment) return;
    if (!running.resolve && !dirty) return;
    if (running.resolve) running.time = Math.min(3.65, running.time + dt);
    experiment.draw(running.id, running.choice, running.time);
    if (running.resolve && running.time >= 3.65) {
      const done = running.resolve;
      delete running.resolve;
      done();
    }
  }
  function refresh() {
    if (page === 'press') quiz?.redraw();
    if (page === 'album') album();
    if (page === 'detail') enlarge(detail);
    if (page === 'wrap' || page === 'paper') finish();
  }
  function snapshot() {
    return { page, interview: quiz?.status, count: collection.size,
      answers, news, caption, active: !!running?.resolve, elapsed: running?.time };
  }
  return { tick, remember, clear, refresh, snapshot, album, get page() { return page; } };
}
