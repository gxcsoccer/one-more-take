import { t } from '../../i18n';
import { $, setHTML } from '../../kit/hud';
import { replay, reveal } from './direction';
import type { Save } from './progress';
import { final, linking, long, openStation, race, ready, relay, route, short } from './rules';
import type { Frame, buildSet } from './set';

export const word = (key: string) => t('ice.' + key);
export function message(s: Save, f: Frame | undefined, age: number, finished: boolean) {
  const won = s.result === 'right';
  if (s.done === race) {
    if (!s.result) return !s.tips[0] ? 'pickFirst' : !s.tips[1] ? 'pickLast' : 'raceReady';
    return !finished ? 'runRace' : won ? 'raceEnd' : 'raceMiss';
  }
  if (linking(s.done)) {
    if (s.result) return finished ? won ? 'equal' : 'relayMiss' : 'contact';
    return ready(s) ? 'connect' : s.done === relay ? 'leftHot' : 'leftCold';
  }
  if (!f) return '';
  if (s.done === final) {
    if (!s.result) return !s.liners.every(Boolean) ? 'bothDesks' : ready(s) ? 'ready' : 'pickStop';
    if (finished) {
      if (won) return 'lastWin';
      // Replay runs in travel order. A missed stop can spoil the trip
      // before the child even gets to the other station.
      for (const { station, liner, stop } of route(s)) {
        if (station === 38) {
          if (stop) return 'hotStop';
          if (liner === 'steel') return 'hotMetal';
        } else {
          if (!stop) return 'coldPass';
          if (liner === 'wood') return 'coldWood';
        }
      }
    }
    if (age < reveal) return 'closed';
    if (age >= replay) return 'replay';
    return f.fallen ? 'bill' : 'camera';
  }
  if (finished) {
    if (won) return s.done === short ? 'survive' : 'coolWin';
    if (s.result === 'stamp') return 'missedStamp';
    if (s.result === 'late') return 'missedTime';
    if (s.done === short) return 'bill';
    return s.liners[0] !== 'steel' ? 'missedCold' : 'missedHot';
  }
  if (f.fallen) return 'bill';
  if (f.carpet) return 'camera';
  if (f.contact === 4) return f.stamp === 0 && f.tray < 11 ? 'stamped' : 'cool';
  if (f.contact === 38) return 'hot';
  if (s.done === short) return f.cue ? 'wood' : 'riding';
  if (openStation(s) === 0) return s.stops[0] ? 'booked' : 'wantStop';
  return s.stops[0] ? s.stops[1] ? 'both' : 'hotNext' : s.stops[1] ? 'stampHot' : 'wantStop';
}

function advance(s: Save) {
  if (s.result === 'right') return ['toRace', 'toTrays', 'toSwap', 'toLong', 'toFinal', 'finish'][s.done];
  if (s.done === short && !s.attempt) return 'retryFree';
  return s.done === race ? 'raceAgain' : linking(s.done) ? 'relayAgain' : s.done === final ? 'retake' : 'retry';
}

export function booth(set: Awaited<ReturnType<typeof buildSet>>, next: () => void, launch: () => void) {
  const root = document.createElement('div');
  root.id = 'dispatch';
  root.hidden = true;
  $('hud').appendChild(root);
  root.innerHTML = `<svg id="ice-cue" viewBox="0 0 52 75" stroke="currentColor" stroke-width="4"
    fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M45 68Q3 46 18 8M3 19L19 6L29 23"/></svg>
    <button id="ice-clap"></button><button id="ice-next"></button>`;
  const cue = $('ice-cue'), more = $('ice-next'), clap = $<HTMLButtonElement>('ice-clap');
  more.onclick = next;
  clap.onclick = launch;
  const put = (o: HTMLElement, p: { x: number; y: number }) => {
    o.style.left = p.x + 'px'; o.style.top = p.y + 'px';
  };
  function render(s: Save, f: Frame | undefined, age: number, finished: boolean) {
    root.hidden = false;
    root.classList.toggle('racing', s.done === race);
    const stop = s.done === long && openStation(s) === 0 && !s.stops[0];
    const latch = linking(s.done) && ready(s);
    cue.toggleAttribute('hidden', !f?.cue && !stop && !latch);
    cue.classList.toggle('down', stop);
    const g = set.grips;
    if (f?.cue) put(cue, g.samples[1]);
    else if (stop || latch) put(cue, stop ? g.lever : g.bench.latch);
    clap.hidden = !!s.result || (s.done !== race && s.done !== final);
    if (!clap.hidden) {
      clap.disabled = !ready(s);
      clap.setAttribute('aria-label', word('go'));
      put(clap, g.board);
    }
    more.hidden = !finished;
    if (finished) setHTML(more, word(advance(s)) + '  ›');
    const text = word(message(s, f, age, finished));
    $('caption').classList.toggle('long', text.length > 33);
    return text;
  }
  return { render, hide() { root.hidden = true; } };
}
