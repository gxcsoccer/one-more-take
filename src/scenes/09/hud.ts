import { $ } from '../../kit/hud';
import { t, lang } from '../../i18n';
import {
  bloopers,
  forecast,
  listPlan,
  aside,
  call as announce,
  careLine,
  date,
  diary,
  line,
  name,
  place,
  say,
  starLine,
  target,
  title,
} from './copy';
import {
  aimAt,
  lensAt,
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
import { days, ready as planned, choices, targets, type CareFrame } from './care';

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
  moving?: boolean;
  found?: number;
  newClip?: boolean;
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
      <div id="reel-tip"></div>
      <div id="calendar">${days.map(d => '<button type="button" id="day-' + d + '"><b></b><span></span></button>').join('')}</div>
      <button id="rest" type="button"></button>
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
      active = !frame && !demo && !o.moving,
      done = !demo && frame?.phase === 'result';
    const f = frame?.kind === 'double' ? frame : undefined,
      daily = frame?.kind === 'care' ? frame : undefined;
    const care = b.level === 7;
    const ready = care ? planned(b) : complete(b);
    n.style.setProperty('--fit', String(scale()));
    n.style.setProperty('--pulse', String(o.pulse ?? 0));
    n.style.setProperty('--cell', Math.round(spacing(b) - 7) + 'px');
    n.classList.toggle('tiny-parts', b.tray.length > 3);
    n.classList.toggle('intro', demo);
    n.classList.toggle('eng', lang === 'en');
    n.classList.toggle('living', care);
    n.classList.toggle('drought', b.level === 6);
    n.classList.toggle('shade', b.level === 5);
    n.classList.toggle('changing', !!o.moving);
    n.classList.toggle('low', !care && b.fit.trunk === 'short');
    n.classList.toggle('awake', !!o.pulse);
    $('hold').hidden = slate.hidden = demo;
    tests.hidden = demo || care || !!o.moving;
    $('hold').setAttribute('aria-label', t('pause'));
    $('skip').hidden = !demo;
    $('skip').setAttribute('aria-label', say('跳过开场', 'Skip opening'));
    text(slate.children[0], b.level + ' / 7');
    text(slate.children[1], title(b.level));
    text(slate.children[2], o.signed.includes(b.level) ? '★' : '☆');
    slate.classList.toggle('won', o.signed.includes(b.level));
    $('stamp-tip').hidden = !active || b.level !== 1;
    text($('stamp-tip'), say('一条拍成，盖上 ★', 'First take earns a ★'));
    const quip = care ? starLine(b, daily) : aside(b.level, f);
    $('diva').hidden = demo || !quip || !!o.moving || (care && !!o.selected);
    text($('diva'), quip);
    const clip = $('reel-tip');
    clip.hidden = !done || !!frame?.entry.passed;
    text(clip, (o.newClip ? '＋1  ' : '') + say('吹飞集锦', 'Outtakes') + '  ' + o.found + ' / ' + bloopers.length);
    clip.classList.toggle('fresh', !!o.newClip);
    const dateNumber = f?.date ?? 0;
    $('take-date').hidden = demo || !dateNumber;
    if (dateNumber) text($('take-date'), date(dateNumber));
    const shout = announce(frame);
    $('duck-call').hidden = demo || !shout;
    text($('duck-call'), shout);
    const reveal = frame && (frame.phase === 'react' || done);
    const challenge = !f
      ? -1
      : f.entry.test === 0 || f.phase === 'wind'
        ? 0
        : f.phase === 'day' || f.entry.test === 1
          ? 1
          : 2;
    const steps = [storm(b.level) ? say('狂风', 'Gale') : say('大风', 'Wind'), say('送水', 'Water'), say('开花', 'Bloom')];
    if (!care)
      steps.forEach((s, i) => {
        const test = tests.children[i] as HTMLElement;
        test.className =
          i === challenge && !reveal
            ? 'now'
            : i === challenge && reveal && !frame?.entry.passed
              ? 'bad'
              : i <= challenge
                ? 'ok'
                : '';
        const prefix = test.className === 'bad' ? '× ' : test.className === 'ok' ? '✓ ' : '';
        text(test, prefix + s);
      });
    const log = $('care-log'),
      calendar = $('calendar'),
      rest = $('rest');
    log.hidden = !daily;
    calendar.hidden = !care;
    rest.hidden = !care || !active;
    if (care) {
      text(rest, say('今天不用', 'None today'));
      for (const d of days) {
        const tab = $('day-' + d) as HTMLButtonElement;
        const here = (daily?.day ?? b.day) === d;
        tab.className = (here ? 'here ' : '') + (b.scheduled[d - 1] ? 'filled' : '');
        tab.disabled = !active;
        tab.setAttribute('aria-pressed', String(here));
        text(tab.children[0], date(d) + ' · ' + forecast(d));
        const list = listPlan(b, d);
        text(tab.children[1], list);
        tab.children[1].classList.toggle('wide', list.length > 27);
        if (daily) {
          const row = log.children[d - 1] as HTMLElement;
          const note = daily.recorded >= d ? daily.entry.notes[d - 1] : undefined;
          row.className = note
            ? note.dry >= 2 || note.dim >= 2 || note.wind === 'exposed' || note.recovering
              ? 'issue'
              : 'filled'
            : here
              ? 'rolling'
              : '';
          text(row, note ? diary(note) : date(d) + (here ? say(' · 拍摄中', ' · Rolling') : ' · · ·'));
        }
      }
    }
    label.hidden = !f || f.lens < 0.69;
    if (f && !label.hidden) {
      const at = lensAt(f);
      label.style.left = at.x + 'px';
      label.style.top = at.y + 89 + 'px';
      text(label, f.food > 0.07 ? say('金色是食物', 'Gold is food') : say('放大看看', 'Look closer'));
    }
    const hover = o.drag ? seatAt(o.drag.at, b, o.drag.prop) : undefined;
    sockets.hidden = !!frame || care || !!o.moving;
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
    aims.hidden = !care || !!frame || !o.selected;
    if (care && o.selected && isTool(o.selected)) {
      const spots = choices(o.selected);
      for (const s of targets) {
        const el = $('aim-' + s);
        el.hidden = !spots.includes(s);
        const at = aimAt(s, o.selected);
        el.style.left = at.x + 'px';
        el.style.top = at.y + 'px';
        el.className = hover === s ? 'lit' : '';
        text(el.children[0], target(s));
      }
    }
    shelf.hidden = demo || !log.hidden || !!o.moving;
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
      if (here && !care) el.dataset.used = say('已装', 'Fitted');
      else if (el.dataset.used) delete el.dataset.used;
    }
    call.hidden = !!o.moving || (demo && (o.demo! < 2.54 || o.demo! > 3.93));
    replay.hidden = !done;
    speak.hidden = demo;
    text(replay.children[1], say('回放', 'Replay'));
    const hint = care ? careLine(b, daily, o.miss, o.selected) : line(b, f, o.miss);
    text(speak.children[0], hint);
    speak.className = done ? (frame!.entry.passed ? 'good' : 'learn') : '';
    speak.classList.toggle('long', hint.length > (lang === 'zh' ? 27 : 74));
    action.className = demo ? 'dummy' : done ? 'advance' : !ready ? 'dim' : '';
    action.setAttribute('aria-disabled', String(active && !ready));
    const next = o.repeat || care ? say('看剧照', 'Prints') : say('下一关', 'Next');
    const left = care ? b.scheduled.filter(v => !v).length : 0;
    const caption =
      demo || active
        ? left
          ? say('还差' + left + '天', left + (left === 1 ? ' day left' : ' days left'))
          : say('开拍', 'Action!')
        : !done
          ? say('跳过', 'Skip')
          : frame!.entry.passed
            ? next
            : say('重拍', 'Retake');
    text(action.children[1], caption);
    n.inert = o.paused;
    return hint;
  }
  return { n, render };
}
