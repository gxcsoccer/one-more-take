import './plan.css';
import { t } from '../../i18n';
import { subjects, back, type Mark, type Subject } from './storyboard';
import { planDrawing, powerIcon, clapper } from './drawing';
import type { Direction } from '../../sim/hat';
import type { Trick } from './rules';
import type { Soundtrack } from './sounds';

const layout: Record<Subject, [number, number, number, number]> = {
  0: [111, 23, 86, 93],
  4: [197, 21, 85, 18],
  1: [283, 21, 88, 21],
  2: [378, 22, 100, 112],
  3: [478, 23, 109, 68],
  5: [155, 263, 108, 273],
  6: [433, 257, 91, 266],
  7: [525, 260, 90, 311],
  8: [317, 258, 122, 333],
};
const icon = (d: Direction) => powerIcon(d > 0);
const polarity = (d: Direction) => (d > 0 ? 'warm' : 'cool');
const colourName = (d: Direction) => t(d > 0 ? 'hat.hot' : 'hat.cold');
const name = (part: Subject) => t('hat.part' + part);
const undo =
  '<svg viewBox="0 0 48 48" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M12 16h14a11 11 0 0 1 0 22h-8m0-31-9 9 9 9"/></svg>';
type Drag = {
  pointer: number;
  x: number;
  y: number;
  since: number;
  atX: number;
  atY: number;
  moved: boolean;
  part?: Subject;
  ticket?: number;
};

export function planner(music: Soundtrack, changed: () => void, roll: () => void) {
  const veil = document.createElement('div');
  veil.className = 'hat-planner';
  const paper = document.createElement('div');
  paper.className = 'hat-paper';
  const token = document.createElement('div');
  token.className = 'hat-pencil';
  const strip = document.createElement('div');
  strip.className = 'hat-running';
  veil.append(paper, token);
  document.body.append(veil, strip);
  veil.hidden = strip.hidden = token.hidden = true;
  const history: Mark[][] = [];
  let direction: Direction = 1,
    drag: Drag | undefined,
    game: Trick;
  function select(dir: Direction) {
    direction = dir;
    music.pluck(dir);
    paper
      .querySelectorAll('button[data-dir]')
      .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-dir')) === dir)));
  }
  function cancel() {
    drag = undefined;
    token.hidden = true;
    paper.querySelectorAll('.hover').forEach((b) => b.classList.remove('hover'));
  }
  // Empty spaces belong to their own leg. A mark on the return
  // drawing is always numbered 5 or higher, even if placed first.
  const slots = (marks: Mark[]) =>
    [false, true].flatMap((home) => {
      const row: (Mark | undefined)[] = marks.filter((m) => back(m.part) === home);
      row.length = 4;
      return Array.from(row);
    });
  function slips(marks: Mark[], editing: boolean) {
    const ordered = slots(marks);
    return ordered
      .map((_, i) => {
        const m = ordered[i];
        const body = m
          ? '<b>' + String(i + 1) + '</b>' + icon(m.dir) + '<span>' + name(m.part) + '</span>'
          : '<b>' + String(i + 1) + '</b>';
        const attrs =
          'class="hat-slip ' +
          (m ? polarity(m.dir) + (game.board.failed === m.part ? ' failed' : '') : 'empty') +
          '"';
        if (!editing) return '<div ' + attrs + '>' + body + '</div>';
        return (
          '<button ' +
          attrs +
          ' data-ticket="' +
          (m ? marks.indexOf(m) : -1) +
          '" ' +
          (m ? 'aria-label="' + name(m.part) + ' · ' + colourName(m.dir) + '"' : 'disabled') +
          '>' +
          body +
          '</button>'
        );
      })
      .join('');
  }
  function render() {
    const b = game.board;
    const ordered = slots(b.marks);
    const points = subjects
      .map((part) => {
        const [x, y, w, h] = layout[part],
          i = ordered.findIndex((m) => m?.part === part);
        const m = ordered[i];
        const alternate = (part === 0 || part === 4) && ordered.some((x) => x?.part === (part === 0 ? 4 : 0));
        const badge = m ? '<b>' + String(i + 1) + '</b>' + icon(m.dir) : alternate ? '' : '?';
        const desc = m ? String(i + 1) + ' · ' + name(part) + ' · ' + colourName(m.dir) : name(part);
        return `<button class="hat-subject ${m ? polarity(m.dir) : 'empty'} ${alternate ? 'alternative' : ''} ${b.failed === part ? 'failed' : ''}" data-part="${part}" aria-label="${desc}"
        style="left:${(x - w / 2) / 10}%;top:${y / 6.4}%;width:${w / 10}%;height:${((back(part) ? 461 : 226) - y) / 6.4}%;--spot:${(h - y) / 10}cqw">
        <span class="hat-stamp">${badge}</span><span class="hat-part-name">${name(part)}</span></button>`;
      })
      .join('');
    const tools = ([1, -1] as const)
      .map(
        (d) =>
          `<button class="hat-ink ${polarity(d)}" data-dir="${d}" aria-label="${colourName(d)}" aria-pressed="${d === direction}">${icon(d)}</button>`
      )
      .join('');
    paper.innerHTML =
      planDrawing +
      points +
      `<span class="hat-leg">${t('hat.out')}</span><span class="hat-leg back">${t('hat.back')}</span>
      <div class="hat-order">${slips(b.marks, true)}</div>
      <div class="hat-tools">${tools}
      <button class="hat-undo" aria-label="${t('hat.undo')}" ${history.length ? '' : 'disabled'}>${undo}</button>
      <button class="hat-roll" aria-label="${t('hat.record')}" data-incomplete="${!b.ready}">${clapper}</button></div>`;
  }
  function edit(action: () => void) {
    history.push(game.board.marks.slice());
    if (history.length > 32) history.shift();
    action();
    render();
    music.play('tick');
    changed();
  }
  const mark = (part: Subject) => {
    if (game.board.marks.some((m) => m.part === part && m.dir === direction)) return;
    edit(() => game.board.mark(part, direction));
  };
  const buttonAt = (x: number, y: number) =>
    document.elementFromPoint(x, y)?.closest<HTMLButtonElement>('.hat-paper button');
  // A missed drop still belongs to the pencil. Leave a clear target
  // lit after the pencil has sprung back, even on a slow first frame.
  function pulse(el: Element) {
    el.classList.add('missing');
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { boxShadow: '0 0 0 0 #ffdd8d', scale: '1' },
        { boxShadow: '0 0 1.2cqw .48cqw #ffb840', scale: '1.09', backgroundColor: '#ffe4a1' },
        { boxShadow: '0 0 0 0 #ffdd8d', scale: '1' },
      ],
      { duration: 960, iterations: 4, easing: 'ease-in-out' }
    );
  }
  const blanks = () => paper.querySelectorAll('.hat-subject.empty:not(.alternative) .hat-stamp');
  function spring(e: PointerEvent, d: Drag) {
    const pencil = token.cloneNode(true) as HTMLElement;
    pencil.classList.add('spring');
    pencil.hidden = false;
    veil.append(pencil);
    const dx = d.x - e.clientX,
      dy = d.y - e.clientY;
    const flight = pencil.animate(
      [
        { translate: '0 0' },
        { translate: '0 -12px', scale: '1.16', offset: 0.25 },
        { translate: dx * 1.035 + 'px ' + dy * 1.035 + 'px', offset: 0.83 },
        { translate: dx + 'px ' + dy + 'px', scale: '.72' },
      ],
      { duration: 820, easing: 'ease-out' }
    );
    flight.oncancel = flight.onfinish = () => pencil.remove();
    let nearest: Element | undefined,
      best = Infinity;
    blanks().forEach((el) => {
      const r = el.getBoundingClientRect();
      const dist = Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2);
      if (dist < best) {
        best = dist;
        nearest = el;
      }
    });
    if (nearest) pulse(nearest);
    music.play('squeak');
  }
  paper.addEventListener('pointerdown', (e) => {
    if (drag || e.button !== 0 || veil.hidden) return;
    const b = buttonAt(e.clientX, e.clientY);
    if (!b || b.disabled) return;
    const { dir, ticket, part } = b.dataset;
    const existing = part === undefined ? -1 : game.board.marks.findIndex((m) => m.part === Number(part));
    if (dir === undefined && ticket === undefined && existing < 0) return;
    if (dir) select(Number(dir) as Direction);
    drag = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      atX: e.clientX,
      atY: e.clientY,
      moved: false,
      since: game.time,
      ticket: ticket === undefined ? (existing < 0 ? undefined : existing) : Number(ticket),
    };
    b.setPointerCapture(e.pointerId);
  });
  paper.addEventListener('pointermove', (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    const d = drag,
      x = e.clientX,
      y = e.clientY;
    if (!d.moved && Math.hypot(d.x - x, d.y - y) < 6) return;
    d.moved = true;
    const b = buttonAt(x, y);
    const subject = b?.dataset.part;
    const part = subject === undefined ? undefined : (Number(subject) as Subject);
    if (d.part !== part || Math.hypot(x - d.atX, y - d.atY) > 6) {
      d.part = part;
      d.since = game.time;
      d.atX = x;
      d.atY = y;
    }
    const m = d.ticket === undefined ? undefined : game.board.marks[d.ticket];
    token.className = 'hat-pencil ' + polarity(m?.dir ?? direction);
    token.innerHTML = m ? name(m.part) : icon(direction);
    token.hidden = false;
    token.style.left = x + 'px';
    token.style.top = y + 'px';
    paper.querySelectorAll('.hover').forEach((el) => el.classList.remove('hover'));
    if (d.ticket === undefined ? part !== undefined : b?.dataset.ticket !== undefined) b?.classList.add('hover');
  });
  paper.addEventListener('pointercancel', cancel);
  paper.addEventListener('pointerup', (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    const d = drag;
    cancel();
    if (!d.moved) return;
    const b = buttonAt(e.clientX, e.clientY);
    if (d.ticket !== undefined) {
      const to = Number(b?.dataset.ticket);
      const from = d.ticket;
      if (to !== from && game.board.marks[to]) {
        if (back(game.board.marks[from].part) === back(game.board.marks[to].part))
          edit(() => game.board.move(from, to));
      } else if (
        !b &&
        Math.hypot(e.clientX - d.x, e.clientY - d.y) > 45 &&
        !paper.querySelector('.hat-order')!.contains(document.elementFromPoint(e.clientX, e.clientY))
      )
        edit(() => game.board.remove(from));
    } else if (d.part !== undefined && b?.dataset.part === String(d.part) && game.time - d.since >= 1 / 3)
      mark(d.part);
    else {
      render();
      spring(e, d);
      return;
    }
    // Replace the dragged element before a synthetic click can be
    // delivered to it by Safari. A short drag never erases a ticket.
    render();
  });
  paper.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (!b || b.disabled || veil.hidden || game.mode !== 'plan') return;
    const { part, ticket, dir } = b.dataset;
    if (dir !== undefined) {
      if (e.detail === 0) select(Number(dir) as Direction);
    } else if (part !== undefined) mark(Number(part) as Subject);
    else if (ticket !== undefined) {
      const item = game.board.marks[Number(ticket)];
      if (item) select(item.dir);
    } else if (b.classList.contains('hat-undo')) {
      const old = history.pop();
      if (old) {
        game.board.marks = old;
        game.board.failed = undefined;
        render();
        changed();
        music.play('tick');
      }
    } else if (b.classList.contains('hat-roll')) {
      if (game.board.ready) roll();
      else {
        music.play('squeak');
        b.animate(
          [{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '8deg' }, { rotate: '-4deg' }, { rotate: '0deg' }],
          { duration: 480 }
        );
        const empty = paper.querySelectorAll('.hat-slip.empty');
        empty.forEach(pulse);
        empty[0]?.classList.add('first-gap');
        blanks().forEach(pulse);
      }
    }
  });
  window.addEventListener('blur', cancel);
  return {
    show(g: Trick, paused: boolean) {
      if (game !== g) {
        history.length = 0;
        direction = 1;
      }
      game = g;
      cancel();
      veil.hidden = paused || g.mode !== 'plan';
      strip.hidden =
        paused ||
        !g.playback ||
        !(g.playing || g.jumping || g.mode === 'flop' || (g.mode === 'return' && g.journey.leg !== 'home'));
      if (!veil.hidden) render();
      if (!strip.hidden) strip.innerHTML = slips(g.board.marks, false);
    },
    step() {
      if (drag && drag.moved && drag.ticket === undefined) {
        const q = drag.part === undefined ? 0 : Math.min(1, (game.time - drag.since) * 3);
        token.style.setProperty('--rest', q + 'turn');
      }
      if (strip.hidden) return;
      const current = game.playback?.index ?? -1;
      Array.from(strip.children).forEach((e, i) => {
        e.classList.toggle('other-leg', game.returning !== i >= 4);
        e.classList.toggle('now', current === i);
        e.classList.toggle('past', current > i);
      });
    },
  };
}
