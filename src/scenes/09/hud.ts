import { $ } from '../../kit/hud';
import { t, lang } from '../../i18n';
import { aside, call as announce, careLine, date, diary, line, name, place, say, starLine, target, title } from './copy';
import {
  centre,
  installed,
  isTool,
  items,
  pocket,
  scale,
  seatAt,
  spacing,
  type Drag,
  type Item,
  type SetUp,
} from './layout';
import { complete, open, slots, storm, type Frame } from './model';
import { choices, targets, type CareFrame } from './care';

interface Cue {
  demo?: number;
  paused: boolean;
  selected?: Item;
  drag?: Drag;
  miss?: 'empty' | 'wrong';
  keyboard: boolean;
  signed: number[];
  repeat: boolean;
  pulse?: number;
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
      <div id="take-date"></div>
      <div id="stamp-tip"></div>
      <div id="duck-call"></div>
      <div id="care-log"><div></div><div></div><div></div></div>
      <div id="aims">${targets.map(s => '<div id="aim-' + s + '"><b></b></div>').join('')}</div>
      <div id="iris-label"></div>
      <div id="sockets">${slots.map(s => '<div id="gap-' + s + '"><i>+</i><b></b></div>').join('')}</div>
      <div id="shelf">${items.map(s => '<div id="prop-' + s + '"><b></b></div>').join('')}</div>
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

  function render(b: SetUp, frame: Frame | CareFrame | undefined, o: Cue) {
    const demo = o.demo != null,
      active = !frame && !demo,
      done = !demo && frame?.phase === 'result';
    const f = frame?.kind === 'double' ? frame : undefined,
      daily = frame?.kind === 'care' ? frame : undefined;
    const care = b.level === 7;
    const ready = care ? b.tray.every(k => b.fit[k]) : complete(b);
    n.style.setProperty('--fit', String(scale()));
    n.style.setProperty('--pulse', String(o.pulse ?? 0));
    n.style.setProperty('--cell', Math.round(spacing(b) - 7) + 'px');
    n.classList.toggle('tiny-parts', b.tray.length > 3);
    n.classList.toggle('intro', demo);
    n.classList.toggle('eng', lang === 'en');
    n.classList.toggle('living', care);
    n.classList.toggle('low', !care && b.fit.trunk === 'short');
    n.classList.toggle('awake', !!o.pulse);
    $('hold').hidden = $('diva').hidden = slate.hidden = tests.hidden = demo;
    $('hold').setAttribute('aria-label', t('pause'));
    $('skip').hidden = !demo;
    $('skip').setAttribute('aria-label', say('跳过开场', 'Skip opening'));
    text(slate.children[0], b.level + ' / 7');
    text(slate.children[1], title(b.level));
    text(slate.children[2], o.signed.includes(b.level) ? '★' : '☆');
    slate.classList.toggle('won', o.signed.includes(b.level));
    $('stamp-tip').hidden = !active || b.level !== 1;
    text($('stamp-tip'), say('一条拍成，盖上 ★', 'First take earns a ★'));
    text($('diva'), care ? starLine(b, daily) : aside(b.level, f));
    const dateNumber = f?.date ?? 0;
    $('take-date').hidden = demo || !dateNumber;
    if (dateNumber) text($('take-date'), date(dateNumber));
    const shout = announce(frame);
    $('duck-call').hidden = demo || !shout;
    text($('duck-call'), shout);
    const reveal = frame && (frame.phase === 'react' || done);
    const challenge = care
      ? b.day - 1
      : !f
        ? -1
        : f.entry.test === 0 || f.phase === 'wind'
          ? 0
          : f.phase === 'day' || f.entry.test === 1
            ? 1
            : 2;
    const steps = care
      ? [date(1), date(2), date(3)]
      : [storm(b.level) ? say('狂风', 'Gale') : say('大风', 'Wind'), say('送水', 'Water'), say('开花', 'Bloom')];
    steps.forEach((s, i) => {
      const test = tests.children[i] as HTMLElement;
      const history = care ? b.notes[i] : undefined;
      test.className = history
        ? history.dry || history.dim
          ? 'bad'
          : 'ok'
        : i === challenge && !reveal
          ? 'now'
          : i === challenge && reveal && !frame?.entry.passed
            ? 'bad'
            : i <= challenge
              ? 'ok'
              : '';
      const prefix = test.className === 'bad' ? '× ' : test.className === 'ok' ? '✓ ' : '';
      text(test, prefix + s);
    });
    const log = $('care-log');
    log.hidden = !care || !done;
    if (care && done && daily) {
      const entries = [...b.notes, daily.entry.note];
      for (let i = 0; i < 3; ++i) {
        const row = log.children[i] as HTMLElement;
        const note = entries[i];
        row.className = note ? (note.dry || note.dim || note.wind === 'exposed' ? 'issue' : 'filled') : '';
        text(row, note ? diary(note) : date(i + 1) + ' · · ·');
      }
    }
    label.hidden = !f || f.lens < 0.69;
    if (f && !label.hidden)
      text(
        label,
        f.food > 0.14
          ? say('食物去哪里？', 'Where does food go?')
          : f.food > 0
            ? say('叶子制造食物', 'Food made here')
            : say('放大看看', 'Look closer')
      );
    const hover = o.drag ? seatAt(o.drag.at, b, o.drag.prop) : undefined;
    sockets.hidden = !!frame || care;
    if (!care)
      for (const slot of slots) {
        const gap = $('gap-' + slot);
        const lifted = !!o.drag && b.fit[slot] === o.drag.prop;
        gap.hidden = !open(b.level, slot) || (!!b.fit[slot] && !lifted && !(o.selected && hover === slot));
        if (gap.hidden) continue;
        const at = centre(b)[slot];
        gap.style.left = at.x + 'px';
        gap.style.top = at.y + 'px';
        gap.className = hover === slot ? 'lit' : o.miss === 'empty' ? 'pulse' : '';
        text(gap.children[1], place(slot));
      }
    const aims = $('aims');
    aims.classList.toggle('shine', o.selected === 'lamp');
    aims.hidden = !care || !!frame || !o.selected;
    if (care && o.selected && isTool(o.selected)) {
      const spots = choices(o.selected);
      for (const s of targets) {
        const el = $('aim-' + s);
        el.hidden = !spots.includes(s);
        el.className = hover === s ? 'lit' : '';
        text(el.children[0], target(s));
      }
    }
    shelf.hidden = demo || !log.hidden;
    for (const id of items) {
      const el = $('prop-' + id);
      const i = b.tray.findIndex(item => item === id);
      el.hidden = i < 0;
      if (i < 0) continue;
      const here = installed(b, id);
      el.style.left = pocket(b, i).x + 'px';
      el.className = (o.selected === id ? 'picked ' : '') + (here ? 'used' : '');
      const key = o.keyboard && active && !o.selected ? i + 1 + ' ' : '';
      const which = care && isTool(id) ? b.fit[id] : undefined;
      text(el.firstElementChild!, key + name(id, b.level) + (which ? ' · ' + target(which) : ''));
    }
    call.hidden = demo && (o.demo! < 2.54 || o.demo! > 3.93);
    replay.hidden = !done;
    speak.hidden = demo;
    text(replay.children[1], say('回放', 'Replay'));
    const hint = care ? careLine(b, daily, o.miss, o.selected) : line(b, f, o.miss);
    text(speak.children[0], hint);
    speak.className = done ? (frame!.entry.passed ? 'good' : 'learn') : '';
    speak.classList.toggle('long', hint.length > (lang === 'zh' ? 27 : 74));
    action.className = demo ? 'dummy' : done ? 'advance' : !ready ? 'dim' : '';
    const next = o.repeat || care ? say('看剧照', 'Prints') : say('下一关', 'Next');
    const caption =
      demo || active
        ? say('开拍', 'Action!')
        : !done
          ? say('跳过', 'Skip')
          : care && b.day < 3
            ? date(b.day + 1)
            : frame!.entry.passed
              ? next
              : say('重拍', 'Retake');
    text(action.children[1], caption);
    n.inert = o.paused;
    return hint;
  }
  return { n, render };
}
