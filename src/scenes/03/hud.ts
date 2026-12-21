import { t } from '../../i18n';
import { $, setHTML } from '../../kit/hud';
import { contactSheet } from '../../kit/props/contact-sheet';
import type { Stage } from '../../kit/stage';
import type { Point } from '../../sim/beam';
import { deadline, type actorFrame } from './blocking';
import { canClap, type fitRecord } from './evidence';
import { exact, guided, type Save } from './progress';
import { fitting, fittings, looks, materials, results, type Material } from './rules';
import type { buildSet } from './set';

export const word = (k: string, vars?: Record<string, number>) => t('wardrobe.' + k, vars);
type Set = Awaited<ReturnType<typeof buildSet>>;
type Photo = HTMLCanvasElement;
const width = (n: number) => n.toFixed(1) + ' cm';

export function consoleOnSet(stage: Stage, set: Set, on: {
  clap(): void; pick(m: Material): void; select(i: number): void; next(): void;
}) {
  const strip = contactSheet(stage);
  const panel = document.createElement('div');
  panel.id = 'wardrobe-panel';
  panel.innerHTML = `<svg id="costume" aria-hidden="true"><path/><path/></svg>
    <div id="cue"></div><div id="runner-guide"></div><div id="shutter-timer"><i></i></div>
    <div id="rack-hint"></div><button id="shout"></button><button id="proceed"></button>`;
  $('hud').appendChild(panel);
  const shout = $<HTMLButtonElement>('shout'), proceed = $<HTMLButtonElement>('proceed');
  const cue = $('cue'), arrow = $('runner-guide'), timer = $('shutter-timer'), hint = $('rack-hint');
  const outline = panel.querySelector('svg')!;
  const picks = materials.map((m, i) => {
    const prop = document.createElement('button'), print = document.createElement('button');
    prop.className = 'mask-pick';
    print.className = 'film-frame';
    prop.dataset.material = m;
    print.dataset.frame = String(i);
    prop.onclick = () => on.pick(m);
    print.onclick = () => on.select(i);
    panel.append(prop, print);
    return { prop, print };
  });
  shout.onclick = on.clap;
  proceed.onclick = on.next;
  const pin = (el: HTMLElement, { x, y }: Point, w?: number, h?: number) => {
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    if (w) el.style.width = Math.max(44, w) + 'px';
    if (h) el.style.height = Math.max(44, h) + 'px';
  };
  let instruction = '';
  function mode(live = false, rack = false, action = false, next = '') {
    panel.hidden = false;
    shout.hidden = !action;
    proceed.hidden = !next;
    if (instruction !== next) {
      instruction = next;
      set.board.paint(word(next || 'action'));
    }
    if (next) {
      proceed.setAttribute('aria-label', word(next));
      pin(proceed, set.grips.slate, innerHeight * .211, innerHeight * .171);
    }
    outline.style.display = live ? '' : 'none';
    timer.hidden = arrow.hidden = cue.hidden = true;
    hint.hidden = !rack;
    for (const { prop, print } of picks) prop.hidden = print.hidden = !rack;
  }
  function hide() {
    panel.hidden = true;
    if (instruction) set.board.paint();
    instruction = '';
    strip.hide();
  }
  function slate(ready: boolean) {
    pin(shout, set.grips.slate, innerHeight * .211, innerHeight * .171);
    shout.disabled = !ready;
    shout.classList.toggle('ready', ready);
  }
  hide();
  return {
    hide,
    label() {
      set.board.paint(word(instruction || 'action'));
      shout.setAttribute('aria-label', word('action'));
      picks.forEach(({ prop }, i) => setHTML(prop, '<span>' + word(materials[i]) + '</span>'));
    },
    live(s: Save, { aligned, rig }: ReturnType<typeof actorFrame>, waiting: boolean, dragging: boolean) {
      const i = s.stats.done, { move, goal } = fittings[i];
      const grips = set.grips, grip = grips[move], at = rig[move];
      const { target, reason, hit } = fitting(set.moon, i, rig, aligned);
      mode(aligned, false, !waiting);
      strip.hide();
      slate(!waiting);
      if (aligned) {
        const d = target.faces[0].map(({ x, y }) => {
          const p = set.outline(x, y);
          return p.x.toFixed(1) + ',' + p.y.toFixed(1);
        }).join('L');
        outline.querySelectorAll('path').forEach(path => path.setAttribute('d', 'M' + d + 'Z'));
        outline.classList.toggle('fitted', hit);
      }
      const turn = reason === 'turn';
      cue.hidden = false;
      // On a reshoot the child chooses the first direction. Offer a
      // specific hint only after a miss or a few seconds of trying.
      const explore = i >= 2 && !s.attempts && (!s.direction || s.clock < 7);
      let guide = s.moved ? reason : 'slide';
      if (!aligned) guide = 'early';
      else if (hit) guide = 'steady';
      else if (turn) guide = 'flip';
      else if (explore) guide = 'which';
      else if (i >= 2) guide = (move === 'lamp' ? at < goal : at > goal) ? 'closer' : 'farther';
      setHTML(cue, word(guide));
      arrow.hidden = waiting || dragging || hit || !aligned;
      pin(arrow, { x: grip.x, y: grip.y + innerHeight * (move === 'lamp' ? -.168 : .076) });
      setHTML(arrow, turn ? '↻' : explore ? '↔' : at < goal ? '→ →' : '← ←');
      timer.hidden = i >= 2 || !s.moved;
      pin(timer, { x: grips.slate.x, y: innerHeight * .655 });
      timer.firstElementChild!.setAttribute('style', 'width:' + Math.max(0, 100 - s.elapsed / deadline * 100) + '%');
      return word('fit' + i);
    },
    print(record: ReturnType<typeof fitRecord>, forehead: boolean, before?: Photo, after?: Photo) {
      const compare = record.hit && record.part !== 'trolley';
      mode(false, false, false, compare ? 'saved' : record.hit ? '' : 'retake');
      if (compare) {
        strip.show([{ title: word('before'), note: width(record.was), photo: before },
          { title: word('after'), note: width(record.width), photo: after }]);
      } else strip.hide();
      return word(compare ? 'compare' : record.hit ? 'kept' : forehead ? 'forehead' : record.reason);
    },
    rack(s: Save, trial: boolean, index: number, photos: Photo[], examples: Photo[]) {
      const reveal = photos.length === 3, ready = canClap(s), assist = guided(s);
      const full = !s.picks.includes(null), complete = reveal && exact(s);
      mode(false, true, !s.exposed, reveal ? complete ? 'finish' : 'next' : '');
      slate(ready);
      const requests = results(s.wanted, s.picks);
      const grips = set.grips.samples;
      const raised = s.exposed ? s.picks[index] : trial ? (assist ? materials[index] : 'gauze') : s.picks[s.slot];
      const frames = strip.show(requests.map(({ goal, prop, correct }, i) => {
        const demo = looks.indexOf(goal);
        const example = !s.exposed && examples[demo];
        return { title: word(goal), note: word(prop ?? (example ? materials[demo] : 'blank')),
          active: !s.exposed ? s.slot === i : !reveal && index === i, correct: reveal ? correct : undefined,
          photo: photos[i] ?? (example || undefined) };
      }));
      picks.forEach(({ prop, print }, i) => {
        const p = grips[i], rect = frames[i];
        pin(prop, { x: p.x, y: p.y + .022 * innerHeight }, (grips[1].x - grips[0].x) * .99);
        pin(print, rect, rect.width, rect.height);
        prop.disabled = print.disabled = s.exposed || trial && assist;
        print.setAttribute('aria-label', (i + 1) + ' · ' + word(s.wanted[i]) + ' · ' + word(s.picks[i] ?? 'blank'));
        print.dataset.pick = s.picks[i] ?? '';
        print.dataset.result = reveal ? String(requests[i].correct) : '';
        prop.classList.toggle('chosen', materials[i] === raised);
      });
      pin(hint, { x: Math.min(grips[1].x, .748 * innerWidth), y: .747 * innerHeight });
      setHTML(hint, word(s.exposed ? 'explain' : assist && !ready ? 'help' : full ? 'focus' : 'how'));
      if (reveal) return word(complete ? 'bravo' : 'oops');
      if (s.exposed) return word('take', { n: index + 1 });
      if (trial) return word(assist ? materials[index] : 'watch');
      return ready ? word('ready') : full ? word('try') : word('choose', { n: s.slot + 1 });
    },
  };
}
