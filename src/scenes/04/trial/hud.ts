import { lang } from '../../../i18n';
import { $, setHTML } from '../../../kit/hud';
import { flake, flame } from '../../../kit/guidance';
import { settle } from '../../../sim/heat';
import { challenge, demand, direction, siteName, say } from './copy';
import { scale } from './frame';
import { band, full, heatSpots, initial, isSource, seat, sockets, warmed,
  type Board, type Frame, type Point, type Prop, type Take } from './model';
import type { Drawn } from './set';

function put(node: HTMLElement, p: Point, dx = 0, dy = 0) {
  node.style.left = p.x + dx + 'px';
  node.style.top = p.y + dy + 'px';
}
const digit = (n: number) => Math.round(n) + '°C';
const meter = `<div class="scale" aria-hidden="true">
  <svg viewBox="0 0 64 64" style="background:${flake.colour}">${flake.icon}</svg>
  <i><b style="left:${(band.low - 20) * 4}%;width:${(band.high - band.low) * 4}%"></b></i>
  <svg viewBox="0 0 64 64" style="background:${flame.colour}">${flame.icon}</svg>
</div>`;
const speaker = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M4 18h8l13-10v32L12 30H4Z"/><path d="M31 17q7 7 0 14M36 11q13 13 0 26" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" stroke="currentColor" stroke-width="3.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const clap = '<svg viewBox="0 0 56 30"><path d="M3 6h50v18H3Z" fill="#f7e4bd"/><path stroke="#203340" stroke-width="8" d="m16 5-7 20M34 5l-7 20M52 5l-7 20"/></svg>';

export interface Show {
  tries: number; selected?: Prop; hover?: string; missed: boolean;
  take?: Take; f?: Frame; paused: boolean; stamped: boolean; ghost?: number;
  demo?: number; rewind?: boolean; pulse: boolean;
}
export function mount() {
  document.body.classList.add('bath-trial');
  $('hud').insertAdjacentHTML('beforeend', `
    <div id="frame" hidden>
      <div id="lineup"><b id="level"></b><span id="challenge"></span><span id="stars"></span></div>
      <div id="slots">${sockets.map(site => '<div class="rest" id="rest-'+site+'"><i>+</i><b></b></div>').join('')}</div>
      <div id="docks">${heatSpots.map(site => '<div id="spot-' + site + '" class="spot"><span></span></div>').join('')}</div>
      <div id="tags">${['plain','red','cup','probe','gold','sea','short'].map(id => '<div class="tag" id="tag-'+id+'"></div>').join('')}</div>
      <div id="aim"></div>
      <div id="order"><span></span>${meter}</div>
      <div id="lapse"><i></i><span></span></div>
      <div id="reaction"></div>
      <div id="evidence"></div>
      <div id="previous"></div>
      <button id="skip">▶▏</button>
      <div id="rewind">◀◀</div>
      <div id="directions"><button id="line" aria-live="polite">${speaker}<span></span></button>
        <button id="replay" hidden><i>↻</i><span></span></button>
        <button id="again" hidden></button>
        <button id="action"><i></i><span></span></button>
      </div>
    </div>`);
  $('top-right').insertAdjacentHTML('beforeend','<button id="pause" class="chip">Ⅱ</button>');
  const frame = $('frame');
  const resize = () => frame.style.setProperty('--fit', String(scale()));
  resize();
  window.addEventListener('resize', resize);
  const action = $<HTMLButtonElement>('action'), replay = $('replay'), line = $<HTMLButtonElement>('line');
  const order = $('order'), aim = $('aim'), shot = $('reaction'), skip = $('skip');
  const docks = $('docks'), clock = $('lapse'), evidence = $('evidence'), previous = $('previous');
  const badges = Array.from(document.querySelectorAll<HTMLElement>('#tags div'));
  const seats = Array.from(document.querySelectorAll<HTMLElement>('#slots .rest'));
  let lastWords = '';
  function show(b: Board, d: Drawn, read: (s: string) => void, o: Show, stamps: number[]) {
    frame.hidden = false;
    const { tries, selected, hover, take: t, f, paused, ghost } = o;
    const intro = o.demo != null;
    const result = !intro && f?.phase === 'result', rolling = !intro && !!f && !result;
    const win = t?.mood === 'right', kitchen = b.level === 4;
    const ready = full(b) && !(b.probe && b.probe.age < settle);
    document.body.classList.toggle('bath-intro', intro);
    frame.dataset.phase = intro ? 'demo' : f?.phase ?? 'edit';
    frame.classList.toggle('en', lang === 'en');
    skip.hidden = !intro;
    skip.setAttribute('aria-label', say('跳过开场', 'Skip opening'));
    $('rewind').hidden = !o.rewind;
    const text = intro ? '' : direction(b, tries, o.missed, t, f);
    if (lastWords !== text) {
      setHTML(line.querySelector('span')!, text);
      if (!paused && text) read(text);
      lastWords = text;
    }
    line.hidden = !text;
    $('pause').setAttribute('aria-label', say('暂停', 'Pause'));
    setHTML($('level'), b.level + '<em> / 4</em>');
    setHTML($('stars'), '★'.repeat(stamps.length));
    setHTML($('challenge'), challenge(b));
    replay.hidden = !result;
    setHTML(replay.querySelector('span')!, say('回放', 'Replay'));
    $('again').hidden = !result || !t?.evidence.guessed || !win;
    setHTML($('again'), say('再量一次', 'Measure'));
    action.hidden = intro && (o.demo! < 1.7 || o.demo! > 3.57);
    action.classList.toggle('pale', !intro && !ready && !result);
    action.classList.toggle('next', result);
    action.classList.toggle('rolling', rolling);
    action.classList.toggle('demo-press', intro && o.demo! > 3.06);
    const word = intro ? clap : result ? !win ? say('重拍', 'Try again') : b.level < 4 ? say('下一关', 'Next')
      : say('再玩一遍', 'Play again') : rolling ? say('跳过 ▶', 'Skip ▶') : say('开拍', 'Action!');
    setHTML(action.querySelector('span')!, word);

    for (const badge of seats) badge.hidden = true;
    const busy = selected === 'probe' || !!b.probe;
    for (const { at, site, foot } of d.slots) {
      const rest = $('rest-' + site);
      const filled = d.grips.some(g => g.prop !== 'probe' && seat(b, g.prop) === site && !isSource(b.at[g.prop]));
      rest.hidden = intro || kitchen || !!t || busy;
      if (rest.hidden) continue;
      put(rest, foot, 0, 24);
      rest.classList.toggle('lit', hover === site);
      rest.classList.toggle('pulse', o.pulse && !filled);
      rest.style.setProperty('--rise', at.y - foot.y + 39 + 'px');
      rest.querySelector('i')!.hidden = filled;
      setHTML(rest.querySelector('b')!, say('倒水架', 'Rack') + (b.level === 3 ? site === 'middle' ? ' Ⅰ' : ' Ⅱ' : ''));
    }
    docks.hidden = !kitchen;
    for (const { at, site } of d.spots) {
      const mark = $('spot-' + site);
      mark.classList.toggle('lit', hover === site);
      put(mark, { x: at.x, y: 630 });
      setHTML(mark.querySelector('span')!, siteName(site));
    }
    for (const badge of badges) badge.hidden = true;
    aim.hidden = true;
    if (!intro) for (const g of d.grips) {
      const badge = $('tag-' + g.prop);
      if (selected === g.prop && !f) {
        aim.hidden = false;
        put(aim, g.at);
        aim.style.width = (g.prop === 'probe' ? 83 : g.w * .88) + 'px';
        aim.style.height = (g.prop === 'probe' ? 210 : g.h * .97) + 'px';
        continue;
      }
      if (g.prop === 'probe') {
        if (f) continue;
        badge.hidden = false;
        badge.className = 'tag instrument';
        const p = b.probe;
        if (!p) {
          put(badge, { x: 82, y: 633 });
          setHTML(badge, say('温度计', 'Thermometer'));
        } else {
          put(badge, g.at, 83, 6);
          const still = p.age >= settle;
          setHTML(badge, digit(b.column) + (still ? check : '…'));
          badge.classList.toggle('steady', still);
        }
        continue;
      }
      if (selected === 'probe' && hover === g.prop) {
        badge.hidden = false;
        put(badge, g.top);
        badge.className = 'tag dip lit';
        setHTML(badge, '');
        continue;
      }
      const site = b.at[g.prop];
      if (site && f && !result && f.phase !== 'warm') continue;
      const value = b.level === 1 ? b.reads[g.prop] : initial(b, g.prop);
      if (value == null) continue;
      badge.hidden = false;
      badge.className = 'tag reading';
      const now = value + (warmed(b, g.prop) - value) * (f?.heat ?? 0);
      setHTML(badge, digit(now));
      if (!site || b.probe?.item === g.prop) put(badge, g.foot, 0, 32);
      else if (g.prop === 'cup') put(badge, g.top, 0, -40);
      else if (f?.phase === 'warm' && (site === 'fire' || site === 'stove')) put(badge, g.top, 0, 38);
      else put(badge, g.at, 0, 14);
    }

    order.hidden = !!f || !!selected;
    if (!order.hidden) {
      put(order, { x: 594, y: 159 });
      setHTML(order.querySelector('span')!, intro ? '' : demand(b, tries));
    }
    clock.hidden = f?.phase !== 'warm';
    if (f && !clock.hidden) {
      setHTML(clock.querySelector('span')!, Math.floor(8 * f.heat) + say(' 分钟', ' min'));
      clock.style.setProperty('--angle', f.heat * 720 + 'deg');
    }
    shot.hidden = intro || !f?.mood || f.reaction < .84;
    if (!shot.hidden) {
      put(shot, { x: 566, y: 134 });
      setHTML(shot, win ? say('呼噜噜…', 'Bliss…') : t?.mood === 'hot' ? say('烫烫烫！', 'YOW!') : say('阿、阿嚏！', 'Brrrr!'));
      shot.dataset.mood = t?.mood;
    }
    previous.hidden = ghost == null || intro || (!!f && f.phase === 'warm');
    if (!previous.hidden) {
      put(previous, d.bath.before, -65, 0);
      setHTML(previous, say('上次', 'Last'));
    }
    evidence.hidden = !result || !win;
    if (!evidence.hidden) {
      put(evidence, { x: 719, y: 459 });
      setHTML(evidence, o.stamped ? say('★ 一条过', '★ First take') : t?.evidence.guessed ? say('未测量', 'No probe') : say('好镜头！', 'Print it!'));
      evidence.classList.toggle('earned', o.stamped);
    }
  }
  return { show, frame, line, action, replay, skip };
}
