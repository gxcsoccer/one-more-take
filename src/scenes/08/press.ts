import * as T from 'three';
import { bilingual, lang, t } from '../../i18n';
import { answerMarks, firstAnswers, wrap as newspaper } from '../../kit/cards';
import { labels, goods, isBay, letter } from './tickets';
import { Album } from '../../kit/album';
import { $, closeCard } from '../../kit/hud';
import { reporters } from '../../kit/props/reporters';
import { pressRound, type interview } from '../../kit/quiz';
import type { Stage } from '../../kit/stage';
import { book, id, type Shoot } from './progress';
import { Wind } from '../../sim/van/packing';
import { smooth, type Loading } from './load';
import { world, v } from './props';
import type { Lorry } from './van';
import { bank, rounds } from './questions';

export function closing(
  stage: Stage,
  game: {
    save: () => Shoot;
    begin: () => void;
    enter: (state: 'wrap' | 'quiz') => void;
    loader: () => Loading;
    van: () => Lorry;
  }
) {
  const reporterFeet = new T.Vector3();
  const cast = reporters({ scene: stage.scene, art: stage.art, reporterFeet }, 14.8);
  let page: ReturnType<typeof interview> | undefined;
  let prints = new Album(id, game.save().run);
  let round = 0,
    choice = -1;
  // The interview can wait for real falling drops. The reaction hold
  // starts once the comparison is on screen, on the kit's active clock.
  let action: { start: number; shown?: number; resolve: () => void } | undefined;
  const active = (c: Loading) => c.guide?.time ?? c.time;
  function reset() {
    const c = game.loader();
    c.demo = round;
    c.zero = true;
    c.boot = undefined;
    c.onPan = undefined;
    c.turns.red = c.turns.copper = 0;
    c.other = round === 2;
    c.pouring = undefined;
    c.read = undefined;
    c.air = round === 0 ? 'out' : 'table';
    c.wind = new Wind();
    c.locked = false;
    c.gate = 0;
    c.shut = false;
    c.weightAt = c.time;
  }
  function intro() {
    const s = game.save();
    if (s.stats.asked === 3) return wrap();
    game.enter('quiz');
    closeCard();
    round = s.stats.asked;
    reset();
    const c = game.loader();
    page = pressRound(id, round, rounds, bank, prints, s.run, s.stats, book, {
      begin(_, last) {
        choice = last;
        if (last >= 0) {
          if (round === 0) {
            c.wind.press(1);
            c.locked = true;
          }
          if (round === 1) {
            c.read = 250;
            c.pour(1);
            while (!c.pouring!.finished) c.pouring!.tick();
            c.landed = c.time - 2;
          }
          if (round === 2) c.onPan = 'copper';
        }
      },
      observe: () => (round === 0 ? bilingual('van.press.wind.observe') : undefined),
      pose(mood) {
        cast.pose(round, mood);
      },
      play(chosen) {
        reset();
        choice = chosen;
        c.sound('grip');
        if (round === 1) {
          c.read = 250;
          c.pour(1);
        }
        return new Promise<void>((resolve) => {
          action = { start: active(c), resolve };
        });
      },
      photo() {
        const l = game.van();
        const centre =
          round === 0
            ? world(l.tray, 'Bag').add(v(-1, -5, 0))
            : round === 1
              ? world(l.tanks[1].tank, 'Base').add(v(-1.8, 1.08, 0))
              : world(l.balancePan.foot).add(v(5.87, 7.17, 0));
        const p = stage.toClient(centre.x, centre.y, centre.z);
        const top = stage.toClient(centre.x, centre.y + (round === 2 ? 13.4 : 12), centre.z);
        return stage.nextFrame((canvas) => {
          const clip = document.createElement('canvas');
          clip.width = 448;
          clip.height = 336;
          const d = canvas.width / canvas.clientWidth,
            h = (p.y - top.y) * 2 * d,
            w = (h * 4) / 3;
          clip
            .getContext('2d')!
            .drawImage(canvas, Math.max(0, p.x * d - w / 2), Math.max(0, p.y * d - h / 2), w, h, 0, 0, 448, 336);
          return clip.toDataURL('image/jpeg', 0.83);
        });
      },
      reveal(right) {
        c.sound(right ? 'clap' : 'quack');
      },
      checkpoint() {
        book.write(s);
      },
      next: intro,
      leave: wrap,
    });
  }
  function wrap() {
    const expanded = document.querySelector<HTMLDetailsElement>('#notebook')?.open ?? false;
    game.enter('wrap');
    page = undefined;
    cast.hide();
    const s = game.save();
    const entries = book.forRun(s.run);
    const answers = firstAnswers(entries, rounds, bank);
    const first = entries.find((e) => e.shot === 'van-order')?.data;
    const read = entries.find((e) => e.shot === 'van-cross-1')?.data?.reading;
    // Only format known ticket letters and options from this scene.
    const plan = goods
      .filter((key) => first?.[key])
      .map((key) => {
        const value = first?.[key];
        const address = typeof value === 'string' && isBay(value) ? letter(value) : '–';
        return (
          '<tr><td>' +
          t(labels[key].name) +
          '</td><td>' +
          labels[key].ml +
          ' mL</td><td>' +
          labels[key].g +
          ' g</td><td>' +
          address +
          '</td></tr>'
        );
      })
      .join('');
    const choices = bank
      .map((q) => {
        const picked = entries.find((e) => e.kind === 'quiz' && e.data?.question === q.id)?.data?.chose;
        const option = q.options.find((o) => o.en === picked);
        return '<li>' + q.caption[lang] + ' · ' + (option?.[lang] ?? '–') + '</li>';
      })
      .join('');
    const rows = s.notes.map(({ ml, grams }) => '<tr><td>' + ml + ' mL</td><td>' + grams + ' g</td></tr>').join('');
    const result = s.stats.first ? t('van.wrap.first') : t('van.wrap.takes') + ' ' + s.stats.shots;
    const body = `<div class="wrap-lead"><div><h1>${t('van.headline')}</h1>
      <p>${t('van.wrap.report')}</p>
      <p>${result}</p></div></div>
      <details id="notebook"><summary>${t('van.wrap.parents')}</summary>
      <p>${t('van.wrap.reading')} · ${typeof read === 'number' ? read + ' mL' : '–'}</p>
      <p>${t('van.wrap.model')}</p>
      <table><caption>${t('van.wrap.squeeze')}</caption><thead><tr><th>${t('van.wrap.volume')}</th><th>${t('van.wrap.scale')}</th></tr></thead><tbody>${rows}</tbody></table>
      <table><caption>${t('van.wrap.plan')}</caption><thead><tr><th>${t('van.prop')}</th><th>mL</th><th>g</th><th>${t('van.wrap.bay')}</th></tr></thead><tbody>${plan}</tbody></table>
      <p>${t('van.wrap.answers')}</p><ol>${choices}</ol>${answerMarks(answers)}</details>`;
    newspaper(id, s.stats.asked === 3, prints, answers, body, game.begin, intro, expanded);
  }
  function update() {
    if (!page) return;
    const c = game.loader();
    const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
    reporterFeet.copy(stage.frontPoint(w * 0.727, h * 0.74, 49));
    cast.update(c.time);
    if (!action) return;
    const now = active(c);
    const age = now - action.start;
    if (round === 0) {
      c.wind.press(smooth((age - 0.63) / 1.1));
      if (age > 1.78 && !c.locked) {
        c.locked = true;
        c.sound('clap', 1.24);
      }
    } else if (round === 2 && age > 0.28 && c.onPan !== 'copper' && (!c.onPan || age > 3.91)) {
      c.onPan = c.onPan ? 'copper' : 'red';
      c.weightAt = c.time;
      c.sound('hit', 0.84);
    }
    const shown = round === 0 ? c.locked : round === 1 ? c.wet : c.onPan === 'copper';
    if (shown) action.shown ??= now;
    if (action.shown !== undefined && now - action.shown >= 3.2) {
      action.resolve();
      action = undefined;
    }
  }
  return {
    intro,
    wrap,
    update,
    redraw() {
      if (page) page.redraw();
      else wrap();
    },
    close() {
      cast.hide();
      closeCard();
      $('modal').replaceChildren();
      page = undefined;
      action = undefined;
      prints = new Album(id, game.save().run);
    },
    get status() {
      return page && { ...page.status, round, choice, photos: prints.prints.filter(Boolean).length };
    },
    get answer() {
      return page?.answer ?? -1;
    },
    get photos() {
      return prints.prints.filter(Boolean).length;
    },
  };
}
