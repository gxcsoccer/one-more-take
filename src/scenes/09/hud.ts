import { $ } from '../../kit/hud';
import { t, lang } from '../../i18n';
import { aside, line, names, place, say, title } from './copy';
import { mark, pocket, scale, seatAt } from './layout';
import { all, complete, mounted, open, slots, type Board, type Frame, type Part } from './model';
import type { Drag } from './set';

interface Cue {
  demo?: number;
  paused: boolean;
  selected?: Part;
  drag?: Drag;
  miss?: 'empty' | 'wrong';
  keyboard: boolean;
  signed: number[];
  repeat: boolean;
}
export function mount() {
  document.body.classList.add('storm');
  $('top-right').insertAdjacentHTML('beforeend', '<button id="hold" class="chip">Ⅱ</button>');
  $('hud').insertAdjacentHTML(
    'beforeend',
    `
    <div id="nursery">
      <div id="storm-title"><span></span><b></b><i></i></div>
      <div id="tests"><b></b><b></b><b></b></div>
      <div id="diva"></div>
      <div id="iris-label"></div>
      <div id="sockets">${slots.map(s => '<div id="gap-' + s + '"><i>+</i><b></b></div>').join('')}</div>
      <div id="shelf">${all.map(s => '<div id="prop-' + s + '"><b></b></div>').join('')}</div>
      <button id="skip" aria-label="Skip">▶Ⅰ</button>
      <div id="call">
        <button id="line" aria-live="polite"><span></span></button>
        <button id="replay"><b>↻</b><span></span></button>
        <button type="button" id="action"><i></i><span></span></button>
      </div>
    </div>`
  );
  const n = $('nursery'),
    slate = $('storm-title'),
    tests = $('tests'),
    call = $('call');
  const action = $('action'),
    replay = $('replay'),
    speak = $('line'),
    sockets = $('sockets');
  const label = $('iris-label'),
    shelf = $('shelf');
  const text = (x: Element, value: string) => {
    if (x.textContent !== value) x.textContent = value;
  };
  const stepNames = () => [say('大风', 'Wind'), say('热天', 'Heat'), say('开花', 'Bloom')];
  function render(b: Board, f: Frame | undefined, o: Cue) {
    const demo = o.demo != null,
      active = !f && !demo,
      done = !demo && f?.phase === 'result';
    const ready = complete(b),
      n4 = b.level === 4;
    n.style.setProperty('--fit', String(scale()));
    n.classList.toggle('tiny-parts', n4);
    n.classList.toggle('intro', demo);
    n.classList.toggle('eng', lang === 'en');
    $('hold').hidden = $('diva').hidden = slate.hidden = tests.hidden = demo;
    $('hold').setAttribute('aria-label', t('pause'));
    $('skip').hidden = !demo;
    $('skip').setAttribute('aria-label', say('跳过开场', 'Skip opening'));
    text(slate.children[0], b.level + ' / 4');
    text(slate.children[1], title(b.level));
    text(slate.children[2], '★ ' + o.signed.length);
    text($('diva'), aside(b.level, f));
    const challenge = f
      ? f.phase === 'wind' || !f.entry.held
        ? 0
        : f.phase === 'day' || !f.entry.carried || !f.entry.supported
          ? 1
          : 2
      : -1;
    const reveal = f && (f.phase === 'react' || done);
    stepNames().forEach((s, i) => {
      const test = tests.children[i] as HTMLElement;
      test.className =
        i === challenge && !reveal
          ? 'now'
          : i === challenge && reveal && !f?.entry.passed
            ? 'bad'
            : i <= challenge
              ? 'ok'
              : '';
      const prefix = test.className === 'bad' ? '× ' : test.className === 'ok' ? '✓ ' : '';
      text(test, prefix + s);
    });
    label.hidden = !f || f.lens < 0.69;
    if (f && !label.hidden)
      text(label, f.food > 0 ? say('叶子制造食物', 'Food made here') : say('放大示意', 'Model close-up'));
    const hover = o.drag && !o.drag.hood ? seatAt(o.drag.at) : undefined;
    sockets.hidden = !!f;
    for (const slot of slots) {
      const gap = $('gap-' + slot);
      const lifted = !!o.drag && !o.drag.hood && b.fit[slot] === o.drag.prop;
      gap.hidden = !open(b.level, slot) || (!!b.fit[slot] && !lifted && !(o.selected && hover === slot));
      if (gap.hidden) continue;
      gap.style.left = mark[slot].x + 'px';
      gap.style.top = mark[slot].y + 'px';
      gap.className = hover === slot ? 'lit' : o.miss === 'empty' ? 'pulse' : '';
      text(gap.children[1], place(slot));
    }
    shelf.hidden = demo;
    for (const id of all) {
      const el = $('prop-' + id),
        i = b.tray.indexOf(id);
      el.hidden = i < 0;
      if (i < 0) continue;
      const here = mounted(b, id);
      el.style.left = pocket(b, i).x + 'px';
      el.className = (o.selected === id ? 'picked ' : '') + (here ? 'used' : '');
      const key = o.keyboard && active && !o.selected && !here ? i + 1 + ' ' : '';
      text(el.firstElementChild!, key + say(...names[id]));
    }
    call.hidden = demo && (o.demo! < 2.54 || o.demo! > 3.93);
    replay.hidden = !done;
    speak.hidden = demo;
    text(replay.children[1], say('回放', 'Replay'));
    const hint = line(b, f, o.miss);
    text(speak.children[0], hint);
    speak.className = done ? (f!.entry.passed ? 'good' : 'learn') : '';
    action.className = demo ? 'dummy' : done ? 'advance' : !ready ? 'dim' : '';
    const next = o.repeat || n4 ? say('看剧照', 'Prints') : say('下一关', 'Next');
    const caption =
      demo || active
        ? say('开拍', 'Action!')
        : done
          ? f!.entry.passed
            ? next
            : say('重拍', 'Retake')
          : say('跳过', 'Skip');
    text(action.children[1], caption);
    n.inert = o.paused;
    return hint;
  }
  return { n, render };
}
