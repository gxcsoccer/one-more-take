import { t } from '../../i18n';
import type { guidance, Need } from '../../kit/guidance';
import { p, type Board, type Move, type Point } from './model';
import { limbOf, type Pose } from './performance';

const icons: Record<Move, Need> = {
  high: {
    name: 'stunt.high', colour: '#b73337',
    icon: '<path fill="#ffb42d" d="M9 35h46l-8 15H17Z"/><path fill="#fff4df" d="M8 36Q6 25 17 26q1-7 11-6h8q11-2 13 7 10 2 7 9Z"/><path d="m36 15 4-9" stroke="#89ec86" stroke-width="4"/><circle cx="33" cy="17" r="7" fill="#ff6165" stroke="#fff7d9" stroke-width="2"/>',
  },
  low: {
    name: 'stunt.low', colour: '#167b85',
    icon: '<path fill="#ffdf40" d="M8 33q4 4 14 4l4-7 24 1c13 16-9 27-24 23Q7 51 8 33Z"/><circle cx="37" cy="24" r="16" fill="#ffe15c"/><path fill="#ff802f" d="M43 22l18 4-16 7-5-6Z"/><circle cx="41" cy="20" r="3.1" fill="#143742"/><path d="M16 40l17-3q7 15-17 3" fill="#ff9d2e"/>',
  },
  kick: {
    name: 'stunt.kick', colour: '#2263a2',
    icon: '<circle cx="32" cy="32" r="24" fill="#fff7d3"/><g fill="#18354c" stroke="#18354c" stroke-width="1.8"><path d="M23 28l9-7 10 7-4 10H26ZM27 10l5 5 6-5M10 29l7-5-3-5M54 29l-7-5 3-5M15 47l6-3 1 7M49 47l-6-3-1 7"/><path d="M32 12v10m-8 7-10-5m26 5 10-5M27 36l-7 10m17-10 7 10"/></g>',
  },
  back: {
    name: 'stunt.back', colour: '#713884',
    icon: '<circle cx="32" cy="49" r="7" fill="#ffae38"/><circle cx="32" cy="13" r="6" fill="#fff6ae"/><path fill="#ffd335" d="M10 47c0-5 8-3 8-21a14 14 0 0 1 28 0c0 18 8 16 8 21Z"/><path d="M24 29q-1-8 6-10M15 12l-4-4M11 21H5M49 12l4-4m0 13h6" stroke="#fff7c2" stroke-width="4" stroke-linecap="round" fill="none"/>',
  },
};

function motion(move: Move) {
  const arrow = document.createElement('i');
  arrow.className = 'stunt-motion ' + move;
  arrow.setAttribute('aria-hidden', 'true');
  const arm = limbOf(move) === 'arm';
  const flip = move === 'low' ? 'translate(0 46) scale(1 -1)' :
    move === 'back' ? 'translate(50 0) scale(-1 1)' : '';
  const limb = arm ? 'M6 35h16l11-15 7 1' : 'M11 6v14l10 16h10';
  const bend = arm ? 'M9 19Q18 7 37 9m-7-6 9 6-9 7' : 'M25 9q14 2 17 17m3-9-3 11-9-6';
  arrow.innerHTML = `<svg viewBox="0 0 50 46" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g transform="${flip}">
    <path d="${limb}" stroke="#183d4b" stroke-width="9"/>
    <circle cx="${arm ? 22 : 11}" cy="${arm ? 35 : 20}" r="3.2" fill="#ffd35a"/>
    <path d="${bend}" stroke="#c43526" stroke-width="5"/>
    </g></svg>`;
  return arrow;
}

/** The pictures on the filmstrip and the cuffs are the same kit badges.
 * When two moves share a frame they also share a beat of the stunt. */
export function storyboard(strip: HTMLElement, cues: ReturnType<typeof guidance>, screen: (p: Point) => Point) {
  let layout = '';
  let order: Move[] = [];
  function show(b: Board, frame: Pose, playing: boolean, done: boolean) {
    const index = playing ? frame.index : -1;
    strip.classList.toggle('finale', b.take === 7);
    strip.classList.toggle('holding', done && frame.caught);
    const key = [document.documentElement.lang, b.take, index, done].join('/');
    if (layout !== key) {
      layout = key;
      strip.replaceChildren();
      b.beats.forEach((moves, n) => {
        const tile = document.createElement('div');
        tile.className = 'beat';
        const digit = document.createElement('b');
        const passed = n < index || (done && n === index && !frame.beat.miss);
        digit.textContent = passed ? '✓' : String(n + 1);
        tile.classList.toggle('passed', passed);
        tile.classList.toggle('current', n === index);
        tile.classList.toggle('missed', n === index && done && !!frame.beat.miss);
        tile.appendChild(digit);
        for (const move of moves) {
          const item = document.createElement('span');
          const label = document.createElement('strong');
          const icon = icons[move];
          label.textContent = t(move === 'low' && b.take === 5 ? 'stunt.pat' : icon.name);
          const mark = cues.badge(icon);
          if (b.take !== 7) mark.setAttribute('aria-hidden', 'true');
          item.append(motion(move), mark, label);
          tile.appendChild(item);
        }
        strip.appendChild(tile);
      });
      order = playing ? frame.beat.moves : [...new Set(b.beats.flat())];
      cues.cast(order.map(move => move === 'low' && b.take === 5 ?
        { ...icons.low, name: 'stunt.pat' } : icons[move]));
    }
    for (const [i, move] of order.entries()) {
      const limb = limbOf(move);
      const centre = limb === 'arm' ? frame.armBadge : frame.legBadge;
      const same = order.filter(m => limbOf(m) === limb);
      const foot = limb === 'leg';
      // Leave both the boot and the drag handles on the knee clear.
      const showBoot = foot && !playing;
      const shift = showBoot ? (move === 'back' ? -85 : b.take === 3 ? 124 : 96) :
        (same.indexOf(move) - (same.length - 1) * 0.5) * 51;
      const lift = showBoot ? 16 : 0;
      cues.anchor(i, screen(p(centre.x + shift, centre.y + lift)));
    }
  }
  return { show, sample: () => cues.badge(icons.high) };
}
