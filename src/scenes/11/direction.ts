import { perform } from '../../sim/action';
import { climb, interpolate, race, signal } from '../../sim/stride';
import { clamp, flight, ready, sit, smooth, windup, type Part } from '../../sim/stunt';
import type { Point } from '../../kit/props/plugs';
import type { Save } from './progress';
import { final, lessons, need, rehearsal, rolling, test } from './rules';
import type { Frame } from './set';

export const insert = 2.87, impact = flight + windup, repair = 6.29;
export const backToDouble = 3.16;
export const missAge = (s: Save, age: number) => age - (s.result === 'wrong' ? insert : 0);
export const lastAction = (s: Save) => s.actions[s.actions.length - 1];
export function finished(s: Save, age: number) {
  if (!s.result) return false;
  if (s.done === final) return age >= 9.12;
  if (s.result === 'right') return age >= impact + 1.86;
  if (s.result === 'wrong') return missAge(s, age) >= backToDouble + 1;
  return age >= (rehearsal(s.done) ? 6.75 : 4.69);
}

function secret(s: Save, age: number, t: number): Frame {
  const { fault, prints } = test(s.roll);
  const chosen = prints[s.choice], sealed = !!s.result;
  const fixed = sealed && age >= repair, lift = sealed && age >= 2.61;
  const u = !sealed ? t % 2.56 / 2.56 : fixed ? clamp((age - repair) / 2.76)
    : lift ? clamp((age - 3.12) / 2.37) : clamp((age - .23) / 2.13);
  const effort = Math.sin(Math.PI * u) ** 2;
  const linked = fixed || fault !== 'reel' && fault !== 'frame';
  const show = !sealed ? undefined : lift ? fault : chosen === 'shoe' ? undefined : chosen;
  const close = lift ? 'body' : chosen;
  const lock = smooth((age - 5.59) / .7);
  return {
    clock: sealed ? u * 2.56 : t, speed: 1, prediction: true, images: { choice: s.choice, prints },
    cover: sealed ? 1 - smooth((age - 2.61) / .69) : 1, fault: fixed ? null : fault,
    lead: lift && age >= 5.59 && !fixed ? { part: fault, lock } : undefined,
    stance: ready(linked ? effort : 0), effort, action: u, show,
    mark: !sealed ? s.suspect : age >= 3.35 && !fixed ? fault : undefined,
    tendon: lift && (fault === 'frame' || fault === 'reel') ? fault === 'reel' && !fixed ? 0 : effort : undefined,
    close, focus: !sealed ? 0 : lift ? smooth((age - 2.61) / .72) * (1 - smooth((age - 8.58) / .48))
      : smooth((age - .186) / .432) - smooth((age - 2.13) / .48),
    canClap: sealed ? age < .26 : !!s.suspect && s.choice >= 0,
  };
}

function running(s: Save, age: number, t: number, held?: Part): Frame {
  const time = s.elapsed, step = s.done === lessons.length + 1;
  const moving = race(time, step);
  const call = need(s.done)[s.actions.length - Number(s.result === 'wrong')];
  const base: Frame = { clock: t, speed: 1, cover: 0, fault: null, race: time, climb: step,
    carry: s.done === lessons.length ? 'food' : 'air',
    effort: .5 - .5 * Math.cos(time * Math.PI * 2), stance: moving };
  if (s.showing || s.result === 'wrong' && age < insert) {
    const show = lastAction(s), action = clamp(age / insert);
    const effort = Math.sin(Math.PI * action);
    const close = s.showing && show === 'frame' ? 'stance' : show;
    return { ...base, show, action, close, focus: smooth(action / .174) - smooth((action - .839) / .161),
      stance: perform(moving, show, action, t, s.showing ? time : undefined), effort, tendon: show === 'reel' ? effort : undefined };
  }
  if (!s.result) return {
    ...base, mark: held, cue: call, stance: signal(moving, call, t, time),
    pant: call === 'air' ? .57 + .43 * Math.cos(8 * t) : 0,
    tendon: call === 'reel' ? 0 : undefined,
  };
  const fall = missAge(s, age);
  if (fall >= backToDouble) return {
    ...base, race: undefined, climb: false, cue: call,
    close: call === 'frame' || call === 'reel' ? 'stance' : 'cue', focus: s.result === 'wrong' ? 1 : 0,
    stance: signal(ready(), call, t), pant: call === 'air' ? .62 + .35 * Math.cos(t * 8) : 0,
    tendon: call === 'reel' ? 0 : undefined,
  };
  const retreat = sit(fall);
  if (step && climb(time).box > 0) {
    retreat.feet[1][1] += 6.397 * (1 - smooth((fall - .328) / .336));
  }
  return { ...base, miss: fall, press: s.result === 'early' || s.result === 'late' ? fall : 1,
    race: step && climb(time).box > 0 ? Math.max(time, 10.52 + fall * 1.33) : time,
    stance: interpolate(moving, retreat, smooth(fall / .49)) };
}

export function direct(s: Save, age: number, clock: number, lock = 1, drag?: Point, held?: Part): Frame {
  if (s.done === final) return secret(s, age, clock);
  const base: Frame = { clock, speed: 1, cover: 0, fault: null, effort: 0 };
  if (s.done > final) return { ...base, jump: impact + 2 };
  if (s.result === 'right') return { ...base, jump: age, press: age, effort: smooth((age - windup) / .3),
    race: rolling(s.done) ? s.elapsed : undefined };
  if (rolling(s.done)) return running(s, age, clock, held);
  const part = lessons[s.done], replay = !!s.result && age >= backToDouble;
  if (replay) {
    const repaired = age >= 5.1;
    const effort = smooth((age - backToDouble) / .94) - smooth((age - 4.29) / .62) + smooth((age - 5.13) / 1.11);
    return { ...base, fault: repaired ? null : part, effort, stance: ready(repaired ? effort : 0),
      close: 'body', focus: smooth((age - backToDouble) / .53),
      lead: age >= 4.49 && !repaired ? { part, lock: smooth((age - 4.49) / .61) } : undefined };
  }
  const fault = s.connected && lock >= 1 ? null : part;
  return { ...base, fault, effort: s.connected ? clamp(lock) * .14 : .86,
    lead: fault && (!s.result || age < .16) ? { part, drag, lock: s.connected ? lock : 0 } : undefined,
    miss: s.result ? age : 0, press: s.result ? age : 1 };
}
