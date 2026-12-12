import { lang, t } from '../../i18n';
import { $, setHTML } from '../../kit/hud';
import type { Stage } from '../../kit/stage';
import type { Point } from '../../sim/beam';
import { guided, type Save } from './progress';
import { exit, mirror, plane, result, type Pick } from './rules';

export const word = (label: string, vars?: Record<string, number>) => t('blackout.' + label, vars);
export const answer = (p: Pick) => word(p ? 'on' : 'dark');

export function consoleOnSet(stage: Stage, actions: {
  power(): void; turn(): void; collect(): void;
  pick(i: number, stays: boolean): void; cut(): void; next(): void;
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
  return {
    label() {
      for (const b of [power, turn, collect]) b.setAttribute('aria-label', word(b.id));
    },
    hide() { hold.hidden = bench.hidden = power.hidden = turn.hidden = collect.hidden = true; },
    live(s: Save, button: Point, progress: number, guide: boolean) {
      const { rig, stats } = s;
      power.hidden = false;
      power.setAttribute('aria-pressed', String(rig.on));
      power.classList.toggle('hint', guide || !rig.on && stats.found !== 2);
      pin(power, button);
      turn.hidden = stats.found !== 3;
      pin(turn, stage.toClient(mirror.x, mirror.y - 5.8, mirror.z));
      collect.hidden = stats.found !== 2 || rig.on;
      pin(collect, stage.toClient(exit.x, exit.y, exit.z));
      hold.hidden = progress === 0 || stats.found === 2;
      if (!hold.hidden) {
        pin(hold, stage.toClient(rig.aim.x, rig.aim.y + 4.84, plane));
        hold.style.setProperty('--progress', progress * 100 + '%');
      }
    },
    predict(s: Save, finished: boolean) {
      bench.hidden = false;
      const help = guided(s);
      const key = [lang, help, s.lineup.join(','), finished, s.run].join('/');
      if (drawn !== key) {
        drawn = key;
        const html = s.lineup.map((item, i) => {
          const heading = '<b>' + word(item) + '</b>' + (help && !finished ? '<em>' + word('clue') + ' · ' + answer(s.observed[item]!) + '</em>' : '');
          const prop = '<section role="group" aria-label="' + word(item) + '">' + heading;
          if (finished) {
            const r = result(s.lineup, s.picks)[i];
            return prop + '<small>' + word('pred') + ' · ' + answer(r.choice) + '</small><strong class="' +
              (r.correct ? 'match">✓ ' : 'correction">× ') + word('actual') + ' · ' + answer(r.lit) + '</strong></section>';
          }
          return prop + [true, false].map(p => '<button class="choice" data-item="' + i + '" data-pick="' + p + '">' +
            '<i></i>' + answer(p) + '</button>').join('') + '</section>';
        }).join('');
        setHTML(bench, '<p>' + word(finished ? 'explain' : help ? 'guided' : 'guide') + '</p><div class="boxes">' + html +
          '</div><button class="big" id="' + (finished ? 'bring' : 'cut') + '"></button>');
        bench.querySelectorAll<HTMLButtonElement>('.choice').forEach(b => {
          b.onclick = () => actions.pick(Number(b.dataset.item), b.dataset.pick === 'true');
        });
        const main = bench.querySelector<HTMLButtonElement>('.big')!;
        main.onclick = finished ? actions.next : actions.cut;
        main.textContent = word(finished ? result(s.lineup, s.picks).every(r => r.correct) ? 'last' : 'retry' : 'cut');
      }
      if (!finished) {
        bench.querySelectorAll<HTMLButtonElement>('.choice').forEach(b => {
          b.disabled = s.exposed || help && s.observed[s.lineup[Number(b.dataset.item)]] !== (b.dataset.pick === 'true');
          b.setAttribute('aria-pressed', String(s.picks[Number(b.dataset.item)] === (b.dataset.pick === 'true')));
        });
        const n = s.picks.filter(p => p !== null).length;
        const cut = $<HTMLButtonElement>('cut');
        cut.disabled = s.exposed || n < 5;
        setHTML(cut, word('cut') + (n < 5 ? ' · ' + word('select', { n }) : ''));
      }
    },
  };
}
