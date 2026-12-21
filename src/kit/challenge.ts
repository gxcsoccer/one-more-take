import './challenge.css';
import type { Question } from './quiz';
import { settings, storeSettings } from './save';
import { challengeBook, positions, returnHome } from './world';

// Opened explicitly after a world's last level. Language changes, retries and a
// second visit keep the original answers independent of the shuffled positions.
export function challenge(
  id: string,
  bank: Question[],
  picture: (q: Question) => HTMLElement | undefined,
  version = 1
) {
  const book = challengeBook(id, bank, undefined, version);
  const panel = document.createElement('dialog');
  panel.className = 'challenge';
  panel.setAttribute('aria-labelledby', 'challenge-title');
  const prefs = settings();
  let order = positions(bank);
  let n = 0,
    choices: number[] = [],
    selection: number | undefined;
  function button(text: string, action: () => void, style = '') {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = action;
    b.className = style;
    return b;
  }
  function show(index: number) {
    n = index;
    choices = order[n] ?? [];
    selection = undefined;
    render();
  }
  function render() {
    const lang = prefs.lang;
    const say = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    panel.lang = lang === 'zh' ? 'zh-CN' : 'en';
    panel.replaceChildren();
    const q = bank[n];
    const bar = document.createElement('header');
    const label = document.createElement('b');
    label.textContent = bank[0].caption[lang] + say(' · 挑战', ' · Challenge');
    const change = button(
      say('English', '中文'),
      () => {
        prefs.lang = lang === 'zh' ? 'en' : 'zh';
        storeSettings({ ...settings(), lang: prefs.lang });
        render();
      },
      'language'
    );
    const close = button('×', () => panel.close(), 'close');
    close.setAttribute('aria-label', say('返回', 'Back'));
    bar.append(label, change, close);
    panel.append(bar);
    const title = document.createElement('h2');
    title.id = 'challenge-title';
    title.tabIndex = -1;
    if (!q) {
      title.textContent = say('首次答对 ', 'Right on the first try ') + book.score + ' / ' + bank.length;
      const ask = document.createElement('label');
      ask.textContent = say('你还想知道什么？', 'What else do you want to find out?');
      const note = document.createElement('textarea');
      note.rows = 3;
      note.maxLength = 280;
      note.value = book.note;
      note.oninput = () => {
        book.note = note.value;
      };
      ask.append(note);
      const where = document.createElement('p');
      where.textContent = say('这个问题只留在这台设备上。', 'Your question stays on this device.');
      const row = document.createElement('footer');
      row.append(
        button(
          say('再练一次', 'Practise again'),
          () => {
            order = positions(bank);
            show(0);
          },
          'review'
        ),
        button(
          say('完成', 'Done'),
          () => {
            panel.close();
            returnHome();
          },
          'go'
        )
      );
      panel.append(title, ask, where, row);
    } else {
      const count = document.createElement('span');
      count.textContent = n + 1 + ' / ' + bank.length;
      bar.insertBefore(count, change);
      title.textContent = q.ask[lang];
      panel.append(title);
      const main = document.createElement('div');
      main.className = 'answers';
      const image = picture(q);
      if (image) main.append(image);
      const list = document.createElement('div');
      list.className = 'answers-list';
      for (const [i, choice] of choices.entries()) {
        const item = button(q.options[choice][lang], () => {
          selection = choice;
          book.answer(q, choice);
          render();
        });
        const letter = document.createElement('span');
        letter.textContent = 'ABCD'[i];
        item.prepend(letter);
        if (selection === choice) item.classList.add(choice === 0 ? 'right' : 'wrong');
        item.disabled = selection === 0;
        list.append(item);
      }
      main.append(list);
      panel.append(main);
      const footer = document.createElement('footer');
      const feedback = document.createElement('p');
      feedback.setAttribute('role', 'status');
      if (selection !== undefined) feedback.textContent = selection === 0 ? q.why[lang] : (q.nudge ?? q.why)[lang];
      // Measure both possible messages in the same grid cell so a new
      // hint cannot move the answer the child is about to tap.
      const messages = document.createElement('div');
      messages.className = 'messages';
      messages.append(feedback);
      for (const copy of [q.nudge, q.why]) {
        if (!copy) continue;
        const space = document.createElement('span');
        space.textContent = copy[lang];
        space.setAttribute('aria-hidden', 'true');
        messages.append(space);
      }
      const next = button(
        n === bank.length - 1 ? say('看结果', 'Results') : say('下一题', 'Next'),
        () => show(n + 1),
        selection === 0 ? 'go' : 'space'
      );
      next.disabled = selection !== 0;
      footer.append(messages, next);
      panel.append(footer);
    }
    if (panel.open) {
      if (selection === 0) panel.querySelector<HTMLButtonElement>('.go')?.focus();
      else if (selection !== undefined) panel.querySelector<HTMLButtonElement>('.wrong')?.focus();
      else title.focus();
    }
  }
  return () => {
    document.body.append(panel);
    panel.onclose = () => panel.remove();
    show(book.index);
    panel.showModal();
    panel.querySelector('h2')?.focus();
  };
}
