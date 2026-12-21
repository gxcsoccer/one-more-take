import { report, clearRecords } from './report';
import { worlds, type Curriculum } from './worlds';
import './parent.css';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}
function link(label: string, url: string) {
  const a = el('a', label);
  a.href = url;
  return a;
}
function table(headers: string[]) {
  const grid = el('table');
  const header = grid.createTHead().insertRow();
  for (const name of headers) {
    const h = el('th', name);
    h.scope = 'col';
    header.append(h);
  }
  return grid;
}
function resetButton(refresh: () => void) {
  const open = el('button', '清空本机记录');
  open.className = 'clear';
  const modal = el('dialog');
  modal.setAttribute('aria-labelledby', 'clear-title');
  const title = el('h2');
  title.id = 'clear-title';
  const message = el('p');
  const cancel = el('button', '取消');
  const next = el('button', '继续');
  const actions = el('footer');
  cancel.onclick = () => modal.close();
  actions.append(cancel, next);
  modal.append(title, message, actions);
  open.onclick = () => {
    title.textContent = '要清空这台设备的记录吗？';
    message.textContent = '这会删除五个世界的星星、答题记录和孩子的问题。语言设置会保留。';
    next.textContent = '继续';
    next.className = '';
    next.onclick = () => {
      title.textContent = '确认永久删除？';
      message.textContent = '清空后，这些记录无法恢复。';
      next.textContent = '确认清空';
      next.className = 'clear';
      cancel.focus();
      next.onclick = () => {
        try {
          clearRecords(localStorage);
          modal.close();
          refresh();
          open.focus();
        } catch {
          message.textContent = '浏览器无法清空本机记录。请检查本机存储权限。';
        }
      };
    };
    modal.showModal();
    cancel.focus();
  };
  return { open, modal };
}

export async function parentPage() {
  document.documentElement.lang = 'zh-CN';
  document.title = '学习记录';
  document.body.className = 'parent';
  const main = el('main');
  const bar = el('header');
  const home = link('返回游戏', './');
  const page = el('div');
  page.className = 'records';
  const reset = resetButton(render);
  bar.append(home, el('h1', '学习记录'), reset.open);
  main.append(bar, page);
  document.body.replaceChildren(main, reset.modal);
  let data: Curriculum;
  try {
    const response = await fetch('p4.json');
    if (!response.ok) throw new Error('Curriculum unavailable');
    data = await response.json();
  } catch {
    data = { objectives: [], papers: [] };
  }
  function render() {
    if (!data) return;
    const { rows, covered, missed, notes } = report(data.objectives);
    const overview = el('section');
    const summary = table(['世界', '已通关', '星星', '首次答对']);
    summary.className = 'scores';
    const scores = summary.createTBody();
    for (const { world, played, total, score, answered, count } of rows) {
      const row = scores.insertRow();
      row.dataset.world = world.id;
      row.append(el('th', world.zh), el('td', played + ' / ' + world.count), el('td', total + ' / ' + world.count * 3));
      const mark = el('td', answered ? score + ' / ' + count : '—');
      if (answered && answered < count) mark.append(el('small', '已答 ' + answered + ' 题'));
      row.append(mark);
    }
    overview.append(summary, el('p', '每关保留最高星数。题卡按第一次作答计分，重做不改分。'));
    const child = el('section');
    child.className = 'notes';
    child.append(el('h2', '孩子的问题'));
    if (!notes.length) child.append(el('p', '还没有留下问题。'));
    for (const note of notes) {
      const line = el('article');
      const date = note.at
        ? new Date(note.at).toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })
        : '时间未知';
      line.append(el('b', note.world.zh), el('small', date), el('p', note.text));
      child.append(line);
    }
    overview.append(child);
    const errors = el('section');
    errors.className = 'missed';
    errors.append(el('h2', '首次答错的题'));
    if (!missed.length)
      errors.append(el('p', rows.some((r) => r.answered) ? '已答题目中没有错题。' : '还没有答题记录。'));
    for (const { world, question: q, index, choice } of missed) {
      const item = el('article');
      item.append(
        el('b', world.zh + ' · 第 ' + index + ' 题'),
        el('h3', q.ask.zh),
        el('p', '首次选了“' + q.options[choice].zh + '”。正确答案是“' + q.options[0].zh + '”。'),
        el('p', q.why.zh)
      );
      errors.append(item);
    }
    if (data.papers.length) {
      const papers = el('nav');
      papers.append(el('h2', '练习卷'));
      for (const n of data.papers) {
        const href = 'exam/paper-' + n;
        const a = link('练习卷 ' + n, href + '.html'),
          key = link('答案与评分 ' + n, href + '-answers.html');
        papers.append(a, key);
      }
      overview.append(papers);
    }
    overview.append(errors);
    const learning = el('section');
    learning.className = 'curriculum';
    if (!data.objectives.length) {
      learning.append(el('p', '学习目标暂时无法加载，请刷新重试。'));
    } else {
      learning.append(
        el('h2', '接触过的目标　' + covered.size + ' / ' + data.objectives.length),
        el('p', '相关关卡已通过或题卡已作答，就会打勾。勾选仅表示接触过。')
      );
      const list = table(['编号', '学习目标', '接触过']);
      const body = list.createTBody();
      for (const { id, text, lessons } of data.objectives) {
        const row = body.insertRow();
        row.dataset.objective = id;
        const label = el('th', id);
        const cell = el('td', text);
        const names = new Set(lessons.map((l) => worlds.find((w) => w.id === l.world)?.zh));
        label.append(el('small', [...names].join('、')));
        const touched = covered.has(id);
        const status = el('td', touched ? '✓' : '—');
        status.setAttribute('aria-label', touched ? '已接触' : '暂无记录');
        row.append(label, cell, status);
      }
      learning.append(list);
    }
    page.replaceChildren(overview, learning);
  }
  render();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) render();
  });
  window.addEventListener('storage', render);
}
