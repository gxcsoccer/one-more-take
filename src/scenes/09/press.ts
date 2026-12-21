import * as T from 'three';
import { lang, t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, opening, wrap as newspaper } from '../../kit/cards';
import { closeCard, confirmRestart } from '../../kit/hud';
import { still, capturePrint } from './still';
import { bank, organs, rounds } from './questions';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import type { Stage } from '../../kit/stage';
import { id, book, status, type Shoot } from './progress';

export function openShoot(start: (saved?: Shoot) => void) {
  opening(id, book.checkpoint, status()?.done ?? 0, 4, start);
}

// Reuse the kit's dialog, keyboard handling and language switch. A
// clapper retake keeps the earlier photographs, unlike a full restart.
export function confirmTake(answer: (yes: boolean) => void) {
  let accepted = false;
  confirmRestart(() => {
    accepted = true;
  });
  const dialog = document.querySelector<HTMLDialogElement>('.restart-confirm')!;
  function label() {
    dialog.querySelector('h2')!.textContent = t('plant.retake.ask');
    dialog.querySelector('#restart-accept')!.textContent = t('plant.retake');
  }
  label();
  dialog.querySelector('.restart-lang')!.addEventListener('click', label);
  dialog.addEventListener('close', () => answer(accepted), { once: true });
}

// The choice directs a real detail shot. Even a wrong choice points
// the lens at the part the child picked before the reporter responds.
export function closing(
  stage: Stage,
  game: {
    save: () => Shoot;
    reel: () => Album;
    begin: () => void;
    enter: (state: 'wrap' | 'quiz') => void;
    target: (part: number) => T.Vector3;
    sound: (name: string) => void;
  }
) {
  // Put the reporter in front of the tripod and under the speech tail,
  // with the same projected footing on a phone and a tablet.
  const reporterFeet = new T.Vector3();
  const cast = reporters({ scene: stage.scene, art: stage.art, reporterFeet }, 20.7);
  let page: ReturnType<typeof interview> | undefined;
  let subject = -1,
    round = 0;
  let animation: { age: number; resolve: () => void } | undefined;
  function intro() {
    const s = game.save();
    if (s.stats.asked === 3) return wrap();
    game.enter('quiz');
    closeCard();
    round = s.stats.asked;
    subject = -1;
    page = pressRound(id, round, rounds, bank, game.reel(), s.run, s.stats, book, {
      begin(_, last) {
        if (last >= 0) subject = organs.indexOf(bank[round].options[last]);
      },
      pose(mood) {
        cast.pose(round, mood);
      },
      play(i) {
        subject = organs.indexOf(bank[round].options[i]);
        game.sound('grip');
        return new Promise<void>((resolve) => {
          animation = { age: 0, resolve };
        });
      },
      async photo() {
        const target = game.target(subject);
        const photo = await capturePrint(() => still(stage, target, subject === 0 ? 13 : 16));
        return photo.src;
      },
      reveal(right) {
        game.sound(right ? 'clap' : 'quack');
      },
      checkpoint() {
        book.write(s);
      },
      next: intro,
      leave: () => wrap(),
    });
  }
  function wrap() {
    const expanded = document.querySelector<HTMLDetailsElement>('#notebook')?.open ?? false;
    game.enter('wrap');
    page = undefined;
    subject = -1;
    cast.hide();
    const s = game.save();
    const entries = book.forRun(s.run);
    const answers = firstAnswers(entries, rounds, bank);
    const choice = entries.find((e) => e.shot === 'plant-match')?.data;
    const route = choice ? t(choice.chosenWet ? 'plant.wetRoot' : 'plant.dryRoot') : '–';
    const days = [1, 2, 3].map((n) => t('plant.day' + n));
    const takes = days
      .map((name, i) => {
        const n = entries.filter((e) => e.shot === 'plant-day-' + (i + 1)).length;
        return '<li>' + name + ' · ' + n + '</li>';
      })
      .join('');
    const picks = bank
      .flatMap((q) => {
        const first = entries.find((e) => e.kind === 'quiz' && e.data?.question === q.id);
        if (!first) return [];
        const option = q.options.find((o) => o.en === first.data?.chose);
        return ['<li>' + q.caption[lang] + ' · ' + (option?.[lang] ?? '–') + '</li>'];
      })
      .join('');
    const body = `<div class="wrap-lead"><div><h1>${t('plant.wrap')}</h1></div></div>
      <details id="notebook"><summary>${t('plant.book')}</summary>
      <p>${t('plant.press.roots.why')}</p>
      <p class="root-answer">${t('plant.choose')} ${t('plant.prediction', { route })}</p>
      <p class="rolled-leaf">${t('plant.pores')}</p>
      <p>${t('plant.tries')} · ${s.stats.shots}</p>
      <p>${t('plant.time')} · ${clock(s.stats.time)} · ${t('plant.retakes')} · ${s.retakes}</p>
      <p>${t('plant.takes')}</p><ol>${takes}</ol>
      ${picks ? '<p>' + t('plant.answers', { right: s.stats.right, asked: answers.filter((a) => a.caption).length }) + '</p><ol>' + picks + '</ol>' : ''}
      ${answerMarks(answers)}</details>`;
    // The newspaper has a single short line below each photograph.
    // Its pictures show the roots, stem and leaves in interview order.
    // Keep the questions in the notebook and name the subjects here.
    const subjects = answers.map((answer, i) => ({ ...answer, caption: organs[i][lang] }));
    newspaper(id, s.stats.asked === 3, game.reel(), subjects, body, game.begin, intro, expanded, days);
  }
  return {
    intro,
    wrap,
    close() {
      cast.hide();
      subject = -1;
      page = undefined;
      animation = undefined;
      closeCard();
    },
    redraw() {
      if (page) page.redraw();
      else wrap();
    },
    update(dt: number, time: number) {
      if (!page) return;
      const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
      reporterFeet.copy(stage.frontPoint(w * 0.72, h * 0.746, 42));
      cast.update(time);
      if (animation) {
        animation.age += dt;
        if (animation.age > 1.74) {
          animation.resolve();
          animation = undefined;
        }
      }
      return subject < 0 ? undefined : game.target(subject);
    },
    get status() {
      return page && { ...page.status, subject, photos: game.reel().prints.filter(Boolean).length };
    },
    get answer() {
      return page?.answer ?? -1;
    },
  };
}
