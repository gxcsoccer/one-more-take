import { lang } from '../../i18n';
import { pressRound } from '../../kit/quiz';
import { photograph, type Album } from '../../kit/album';
import { group } from '../../kit/props/workshop';
import { reporters } from '../../kit/props/reporters';
import type { Stage } from '../../kit/stage';
import type { build } from './set';
import { front, scale, screen, view } from './layout';
import { observation, rounds, bank } from './questions';
import { beanDemo, shedDemo } from './demonstrations';
import { fairTest } from './comparison';
import type { Journal } from './journal';
import { say } from './copy';

type Models = Awaited<ReturnType<typeof build>>;
const lengths: Record<string, number> = {
  'plant-route': 4.71,
  'plant-support': 3.22,
  'plant-spotlight': 4.01,
  'plant-drink': 3.19,
  'plant-compare': 4.88,
};
const centreX = 18;
export function press(stage: Stage, set: Models, fx: (key: string, rate?: number) => void, read: (s: string) => void) {
  const groupRoot = group(stage.scene);
  const mics = reporters({ scene: stage.scene, art: stage.art, reporterFeet: front(932, 508, 12) }, 15.67);
  const bean = beanDemo(groupRoot, set.hist),
    shed = shedDemo(groupRoot, set.hist),
    fair = fairTest(groupRoot);
  groupRoot.visible = false;
  let elapsed = 0,
    n = 0,
    id = '',
    choice = -1,
    duration = 0,
    active = false;
  let making: (() => void) | undefined, detail: unknown;
  let interview: ReturnType<typeof pressRound> | undefined;
  function leave() {
    mics.hide();
    groupRoot.visible = active = false;
    document.body.classList.remove('press-mode');
    stage.reframe(view);
    interview = undefined;
    read('');
  }
  function start(journal: Journal, album: Album, wrap: (finished: boolean) => void) {
    document.body.classList.add('press-mode');
    stage.reframe(aspect => ({ ...view(aspect), centreX }));
    groupRoot.visible = active = true;
    n = journal.stats.asked;
    interview = pressRound('plant', n, rounds, bank, album, journal.run, journal.stats, journal.book, {
      begin(q, last) {
        id = q;
        duration = lengths[id];
        choice = last;
        elapsed = last < 0 ? 0 : duration;
        bean.scene.visible = n === 0;
        shed.scene.visible = n === 1;
        fair.scene.visible = n === 2;
        tick(0, 0);
        stage.render(0);
      },
      pose: m => mics.pose(n, m),
      observe: () => observation(id, choice),
      play(index) {
        choice = index;
        elapsed = 0;
        fx('clap');
        read('');
        return new Promise<void>(resolve => {
          making = resolve;
        });
      },
      reveal(correct) {
        fx(correct ? 'wake' : 'miss');
        read(correct ? bank.find(q => q.id === id)!.why[lang] : (observation(id, choice)?.[lang] ?? ''));
      },
      checkpoint() {
        /* This rehearsal stays in this tab. */
      },
      async photo() {
        const c = stage.renderer.domElement;
        // The same left-hand shot on 4:3 and wide displays.
        const centre = screen({ x: 512 - centreX * 10, y: n === 2 ? 323 : 315 });
        stage.render(0);
        return photograph(
          c,
          centre.x / innerWidth,
          centre.y / innerHeight,
          ((n === 2 ? 505 : 453) * scale()) / innerHeight
        );
      },
      next() {
        if (journal.stats.asked === rounds.length) {
          leave();
          fx('wrap');
          wrap(true);
        } else start(journal, album, wrap);
      },
      leave() {
        leave();
        wrap(false);
      },
    });
    const q = bank.find(q => q.id === id)!;
    const speaker = document.createElement('button');
    speaker.type = 'button';
    speaker.className = 'press-read';
    speaker.textContent = '◖))';
    const label = () => speaker.setAttribute('aria-label', say('读题', 'Read the question'));
    label();
    speaker.onclick = () =>
      read(
        q.ask[lang] +
          ' ' +
          Array.from(document.querySelectorAll('#interview .opts button span'), e => e.textContent).join(
            lang === 'zh' ? '。 ' : '. '
          )
      );
    document.querySelector('#interview .speech')!.append(speaker);
    read(q.ask[lang]);
  }
  function tick(dt: number, time: number) {
    if (!active) return;
    set.clear(time);
    mics.update(time);
    const was = elapsed;
    elapsed = Math.min(duration, elapsed + dt);
    if (making) {
      if (was < 0.34 && elapsed >= 0.34)
        fx(n === 0 ? 'grip' : id === 'plant-spotlight' && choice !== 3 ? 'wake' : 'stir', 1.19);
      if (n === 0) for (const t of [1.49, 2.95]) if (was < t && elapsed >= t) fx('grip', 1.18);
    }
    detail =
      n === 0 ? bean.pose(id, choice, elapsed) : n === 1 ? shed.pose(id, choice, elapsed) : fair.pose(choice, elapsed);
    if (making && elapsed >= duration) {
      const done = making;
      making = undefined;
      done();
    }
  }
  return {
    start,
    tick,
    redraw: () => {
      interview?.redraw();
      document.querySelector('.press-read')?.setAttribute('aria-label', say('读题', 'Read the question'));
    },
    get snapshot() {
      return interview ? { ...interview.status, answer: interview.answer, n, elapsed, choice, detail } : undefined;
    },
  };
}
