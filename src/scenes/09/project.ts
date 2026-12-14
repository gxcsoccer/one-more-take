import { $, closeCard } from '../../kit/hud';
import { bloopers, joke, say, type Blooper } from './copy';
import { smooth } from './model';
import type { Clip } from './roll';
import type { build } from './set';

// Project the motion around each captured frame. The ten-second strip
// contains only takes this crew actually shot. No example clips.
export function project(
  set: Awaited<ReturnType<typeof build>>,
  reel: ReadonlyMap<Blooper, Clip>,
  sound: (id: string, pitch?: number) => void,
  back: () => void
) {
  const strip = bloopers.map(k => reel.get(k)!);
  const duration = 10;
  let age = 0,
    index = -1;
  closeCard();
  document.body.classList.add('press-mode');
  const shell = document.createElement('section');
  shell.id = 'film-show';
  shell.innerHTML = `<header>${say('花絮集锦', 'Outtakes')}　<b></b></header>
    <button id="film-back">${say('回相册', 'Photos')}</button>
    <div class="autograph" hidden><span>${say('好吧，就签这一次！', 'Fine. Just this once!')}</span>
      <svg viewBox="0 0 300 82"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-width="5" d="M22 57Q63 -2 106 10Q120 27 47 46Q136 23 93 58Q112 52 133 21L116 63Q155 14 159 37Q144 64 171 50Q201 21 197 43Q164 64 212 44L251 21L270 62L220 36L282 31L240 63L256 9Q232 54 21 72"/><g class="nib"><path d="M0,0 L-6,-17 H6 Z" fill="#d29929" stroke="#562317" stroke-width="2"/><rect x="-6" y="-74" width="12" height="60" rx="3" fill="#104448" stroke="#562317" stroke-width="1.5"/><path d="M-6,-19 H6 M-6,-66 H6" stroke="#ffcb4e" stroke-width="4"/></g></svg>
    </div><footer><button id="film-again" hidden>${say('再放一次', 'Play again')}</button><span></span></footer>`;
  $('hud').append(shell);
  const title = shell.querySelector('header b')!,
    caption = shell.querySelector('footer span')!,
    pen = shell.querySelector<SVGPathElement>('path')!;
  const certificate = shell.querySelector<HTMLElement>('.autograph')!;
  const nib = shell.querySelector<SVGGElement>('.nib')!;
  const length = pen.getTotalLength();
  const again = $('film-again');
  $('film-back').onclick = () => {
    shell.remove();
    document.body.classList.remove('press-mode');
    back();
  };
  again.onclick = () => {
    age = 0;
    index = -1;
    sound('clap');
    again.hidden = true;
    tick(0);
  };
  sound('clap');
  function tick(dt: number) {
    age = Math.min(duration + 2.6, age + dt);
    const signing = age >= duration;
    const next = signing ? strip.length : Math.floor((age / duration) * strip.length);
    const clip = strip[Math.min(next, strip.length - 1)];
    if (next !== index) {
      title.textContent = signing ? '★' : String(next + 1) + ' / ' + strip.length;
      caption.textContent = signing ? '' : joke(clip.key);
      certificate.hidden = !signing;
      index = next;
      if (signing) sound('wrap');
      else if (next % 3 === 2) sound('quack', 1.03 + (next % 5) * 0.07);
    }
    if (signing) {
      const u = smooth(age, duration + 0.16, duration + 2.16);
      pen.style.strokeDasharray = '1';
      pen.style.strokeDashoffset = String(1 - u);
      const at = pen.getPointAtLength(length * u);
      nib.setAttribute('transform', 'translate(' + at.x + ' ' + at.y + ') rotate(' + (41 + 11 * Math.cos(u * 39)) + ')');
      nib.style.opacity = String(1 - smooth(u, 0.88, 1));
      again.hidden = u < 1;
      set.sign(age, u);
      return;
    }
    const phase = (age / duration) * strip.length - next;
    const t = Math.min(clip.shot.end, Math.max(0, clip.at - 0.81 + phase * 1.37));
    set.draw(clip.board, t, clip.shot.frame(t));
  }
  return {
    tick,
    get status() {
      return { age, index, done: age >= duration + 2.6 };
    },
  };
}
