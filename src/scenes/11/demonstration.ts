import type * as T from 'three';
import { bilingual } from '../../i18n';
import { burger } from './body';
import { experiment, type Joke } from './experiment';
import { ease, mix, p, type Point } from './model';
import { project, type SetView } from './project';
import type { SceneQuestion } from './questions';
import { ball, cream, cyan, disc, gold, group, ink, lamp, panel, place, red, ring } from './toys';

/** The three reporters can propose impossible jobs. Act them out in
 * close-up, stopping short of a delivery or a useful pull. */
function jokes(parent: T.Group) {
  const root = group(parent, 0, 0, 127);
  const chew = group(root, 580, 293);
  const bun = burger(chew);
  const jaws = [-1, 1].map(sign => {
    const jaw = group(chew);
    ball(jaw, red, 0, 0, 0, 106, 21, 14);
    for (const i of [-2, -1, 0, 1, 2])
      panel(jaw, cream, i * 24, sign * 17, 22, 20, 16, 6);
    ball(jaw, 0xff988e, 0, 5 * sign, 14, 70, 4, 2);
    return jaw;
  });
  const crumbs = Array.from({ length: 13 }, (_, i) => ball(chew, i % 2 ? gold : cream, 0, 0, 20, 5));
  const dots = group(root);
  const beads = [cyan, gold, red].map(colour => {
    const bead = group(dots);
    disc(bead, ink, 0, 0, 0, 17);
    disc(bead, lamp(colour), 0, 0, 4, 14);
    ring(bead, cream, 0, 0, 7, 11, 2);
    return bead;
  });
  const rope = group(root);
  panel(rope, 0xffa759, 0, 0, 0, 282, 14, 6);
  ball(rope, cream, 138, 0, 2, 12);
  const fail = group(root);
  for (const sign of [1, -1]) panel(fail, 0xff6943, 0, 0, 1, 44, 12, 5).rotation.z = 0.79 * sign;
  function draw(joke: Joke | undefined, t: number) {
    root.visible = !!joke;
    if (!joke) return;
    const shake = Math.sin(t * 13);
    const pulse = (1 - Math.cos(4 * Math.PI * ease(t, 0.12, 1.9))) / 2;
    chew.visible = joke === 'chew';
    rope.visible = joke === 'tug';
    dots.visible = !chew.visible && !rope.visible && joke !== 'bite';
    const placeFail = (at: Point) => {
      fail.visible = t > 2.03;
      place(fail, at, 50);
      fail.rotation.z = 0.11 * shake;
    };
    if (chew.visible) {
      const crush = Math.max(pulse, ease(t, 1.76, 0.31));
      bun.scale.set(2.2 + 0.7 * crush, 2.3 - 1.93 * crush, 1.6);
      jaws.forEach((jaw, i) => { jaw.position.y = (i ? 1 : -1) * (81 - 48 * crush); });
      crumbs.forEach((crumb, i) => {
        const a = ease(t, 0.51 + i * 0.061, 0.94);
        crumb.visible = a > 0;
        place(crumb, p((i % 2 ? -1 : 1) * (43 + a * (66 + i * 5)), 130 * a * a - Math.sin(i) * 80 * a), 42);
      });
      placeFail(p(738, 244));
    } else if (rope.visible) {
      const reach = ease(t, 0.13, 0.53) * (1 - ease(t, 1.91, 0.4));
      rope.scale.x = reach;
      rope.rotation.z = 0.06 + 0.13 * pulse;
      place(rope, p(220 + 141 * reach, 368 - 14 * pulse), 8);
      placeFail(p(505, 311));
    } else if (joke === 'bite') placeFail(p(268, 411));
    else {
      const pass = joke === 'pass', pump = joke === 'pump';
      const from = pass ? p(304, 490) : p(224, 258);
      const to = pass ? p(321, 560) : pump ? p(332, 287) : p(271, 345);
      beads.forEach((bead, i) => {
        bead.visible = pump ? i === 2 : pass ? i < 2 : i === 0;
        const at = mix(from, to, 0.73 * ease(t, 0.23, 0.8) + 0.24 * pulse);
        at.x += shake * 7 + i * 28;
        place(bead, at, 30);
      });
      placeFail(p(to.x + (pump ? 95 : 50), to.y + 17));
    }
  }
  return draw;
}

export function demonstration(set: SetView) {
  const gag = jokes(set.set);
  let question: SceneQuestion = 'lower', choice = -1, age = 0;
  let showing = experiment(question, -1);
  let resolve: (() => void) | undefined;
  function reset(index: number, resume: boolean) {
    choice = index;
    showing = experiment(question, index);
    age = resume ? showing.supply + showing.action : 0;
  }
  function draw(dt: number, clock: number) {
    const { b, run, joke, supply, action } = showing;
    if (resolve) age = Math.min(supply + action, age + dt);
    const active = choice >= 0;
    const support = active && question === 'systems' && choice === 0;
    const tug = active && (joke === 'bite' || joke === 'tug');
    const breathe = active && (joke === 'pump' || joke === 'puff');
    const fuel = tug ? Math.min(2.23, age) : breathe ? Math.min(0.93, age) : Math.min(supply, age);
    const acting = active && !joke && !support && action > 0;
    const danger = support ? ease(age, 0.2, 0.68) * (1 - ease(age, 1.85, 0.95)) : 0;
    project(set, b, run, { at: acting ? age - supply : -1, supply: fuel, time: age, clock,
      breathOnly: breathe, removed: danger, flop: ease(danger, 0.4, 0.6), hideBall: !acting || question === 'lower' });
    gag(active ? joke : undefined, age);
    set.press.update(clock);
    if (resolve && age >= supply + action) {
      const finish = resolve;
      resolve = undefined;
      finish();
    }
  }
  return {
    begin(id: string, last: number) {
      question = id.slice('double-'.length) as SceneQuestion;
      set.interview(true);
      reset(last, last >= 0);
    },
    play(index: number) {
      reset(index, false);
      return new Promise<void>(done => { resolve = done; });
    },
    draw,
    hide() { set.interview(false); gag(undefined, 0); },
    observation: () => showing.note ? bilingual('stunt.' + showing.note) : undefined,
    photo: async () => question === 'sources' ? set.print(true, p(283, 336), 1.98)
      : question === 'journey' ? set.print(true, p(321, 413), 1.26)
      : set.print(true),
    get state() { return { question, choice, age, joke: showing.joke, pending: !!resolve }; },
  };
}
