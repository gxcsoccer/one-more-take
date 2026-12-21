import { lang, t } from '../../i18n';
import { $, setHTML } from '../../kit/hud';
import type { Stage } from '../../kit/stage';
import type { Point } from '../../sim/beam';
import { canCut } from './evidence';
import type { bench as propRoom } from './bench';
import { guided, type Save } from './progress';
import { exit, mirror, plane, result, type Pick } from './rules';

export const word = (label: string, vars?: Record<string, number>) => t('blackout.' + label, vars);
export const answer = (p: Pick) => word(p ? 'on' : 'dark');

export function consoleOnSet(stage: Stage, actions: {
  power(): void; turn(): void; collect(): void;
  pick(i: number): void; cut(): void; next(): void;
}) {
  const hud = $('hud');
  const btn = (id: string, fn: () => void) => {
    const el = document.createElement('button');
    el.id = id;
    el.className = 'prop-btn';
    el.hidden = true;
    el.onclick = fn;
    hud.appendChild(el);
    return el;
  };
  const power = btn('power', actions.power), turn = btn('rotate', actions.turn), collect = btn('tap', actions.collect);
  turn.textContent = '↻';
  const hold = document.createElement('div');
  hold.id = 'steady';
  hold.hidden = true;
  const bench = document.createElement('section');
  bench.id = 'prediction';
  bench.hidden = true;
  hud.append(hold, bench);
  const pin = (el: HTMLElement, p: Point) => {
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
  };
  let drawn = '';
  const cases = document.createElement('div');
  const guide = document.createElement('p'), lever = document.createElement('button');
  const levers = Array.from({ length: 5 }, (_, i) => {
    const b = document.createElement('button');
    b.className = 'prop-box';
    b.dataset.item = String(i);
    b.onclick = () => actions.pick(i);
    cases.appendChild(b);
    return b;
  });
  const feedback = document.createElement('div');
  feedback.className = 'spoken';
  feedback.setAttribute('aria-live', 'polite');
  lever.className = 'shutter';
  bench.append(guide, cases, feedback, lever);
  return {
    label() {
      for (const b of [power, turn, collect]) b.setAttribute('aria-label', word(b.id));
    },
    hide() { hold.hidden = bench.hidden = power.hidden = turn.hidden = collect.hidden = true; },
    live(s: Save, button: Point, progress: number, guide: boolean, hintDoor: boolean) {
      const { rig, stats } = s;
      power.hidden = false;
      power.setAttribute('aria-pressed', String(rig.on));
      power.classList.toggle('hint', guide || !rig.on && stats.found !== 2);
      pin(power, button);
      turn.hidden = stats.found !== 3;
      pin(turn, stage.toClient(mirror.x, mirror.y - 5.8, mirror.z));
      collect.hidden = stats.found !== 2;
      collect.classList.toggle('hint', hintDoor);
      pin(collect, stage.toClient(exit.x, exit.y, exit.z));
      hold.hidden = progress === 0 || stats.found === 2;
      if (!hold.hidden) {
        pin(hold, stage.toClient(rig.aim.x, rig.aim.y + 4.84, plane));
        hold.style.setProperty('--progress', progress * 100 + '%');
      }
    },
    predict(s: Save, finished: boolean, room: ReturnType<typeof propRoom>) {
      bench.hidden = false;
      const help = guided(s);
      const key = [lang, s.run, stage.fitted, s.lineup.join(','), s.picks.join(','), s.exposed, finished, help].join('/');
      if (drawn === key) return;
      drawn = key;
      const results = result(s.lineup, s.picks), won = results.every(r => r.correct);
      guide.textContent = word(finished ? won ? 'out' : 'hidden' : help ? 'guided' : 'guide');
      const areas = room.areas();
      levers.forEach((b, i) => {
        const { item, choice, lit, correct } = results[i];
        const { a, b: end } = areas[i];
        b.style.left = a.x + 'px';
        b.style.top = a.y + 'px';
        b.style.width = end.x - a.x + 'px';
        b.style.height = end.y - a.y + 'px';
        const picked = choice === null ? word('empty') : answer(choice);
        const observed = finished ? word('actual') + ' · ' + answer(lit) : help ? word('clue') + ' · ' + answer(s.observed[item]!) : '';
        b.disabled = s.exposed;
        b.dataset.tag = choice === null ? 'empty' : choice ? 'lantern' : 'cover';
        b.dataset.result = finished ? correct ? 'match' : 'correction' : '';
        b.dataset.clue = help ? observed : '';
        b.setAttribute('aria-label', [word(item), picked, observed].filter(Boolean).join(' · '));
      });
      feedback.textContent = finished ? levers.map(b => b.getAttribute('aria-label')).join('. ') : '';
      lever.id = finished ? 'bring' : 'cut';
      lever.onclick = finished ? actions.next : actions.cut;
      lever.disabled = !finished && !canCut(s);
      const n = results.filter(r => help ? r.correct : r.choice !== null).length;
      const count = word(help ? 'matches' : 'select', { n });
      setHTML(lever, '<i></i><span>' + word(finished ? won ? 'last' : 'retry' : 'cut') +
        (!finished ? '<small>' + count + '</small>' : '') + '</span>');
    },
  };
}
