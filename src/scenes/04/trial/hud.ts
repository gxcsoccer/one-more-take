import { lang } from '../../../i18n';
import { $, setHTML } from '../../../kit/hud';
import { flake, flame } from '../../../kit/guidance';
import { challenge, demand, direction, siteName, say, remark } from './copy';
import { stripChart } from './logger';
import { scale } from './frame';
import { assigned, band, dwell, full, heatSpots, initial, isSource, seat, sockets, warmed,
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
  demo?: number; rewind?: boolean; reshooting?: boolean; pulse: boolean;
}
export function mount() {
  document.body.classList.add('bath-trial');
  $('hud').insertAdjacentHTML('beforeend', `
    <div id="frame" hidden>
      <div id="lineup"><b id="level"></b><span id="challenge"></span><span id="stars"></span></div>
      <div id="contract"></div>
      <div id="wish"></div>
      <div id="ownership">${['gold','short','cup'].map(id => '<div id="owner-'+id+'"></div>').join('')}</div>
      <button id="strip"><canvas width="590" height="426"></canvas></button>
      <div id="duo"><div></div><div></div></div>
      <div id="slots">${sockets.map(site => '<div class="rest" id="rest-'+site+'"><i>+</i><b></b></div>').join('')}</div>
      <div id="docks">${heatSpots.map(site => '<div id="spot-' + site + '" class="spot"><span></span></div>').join('')}</div>
      <div id="tags">${['plain','red','mint','deep','cup','probe','gold','sea','short','stone'].map(id => '<div class="tag" id="tag-'+id+'"></div>').join('')}</div>
      <div id="spent"></div>
      <div id="pair"><span></span><i></i><span></span></div>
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
        <button id="action"><i></i><span></span></button>
      </div>
    </div>`);
  $('top-right').insertAdjacentHTML('beforeend','<button id="pause" class="chip">Ⅱ</button>');
  const frame = $('frame');
  const strip = $<HTMLButtonElement>('strip'), chart = stripChart(strip);
  const bill = $('contract'), duo = $('duo');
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
    const win = t?.passed, kitchen = b.level === 4, twins = b.level === 7;
    const wave = (f?.wave ?? 0) > 0 && !result;
    const ready = full(b);
    $('lineup').hidden = wave;
    document.body.classList.toggle('in-wave', wave);
    document.body.classList.toggle('bath-intro', intro);
    frame.dataset.phase = intro ? 'demo' : f?.phase ?? 'edit';
    frame.dataset.level = String(b.level);
    frame.classList.toggle('en', lang === 'en');
    skip.hidden = !intro;
    skip.setAttribute('aria-label', say('跳过开场', 'Skip opening'));
    $('rewind').hidden = !o.rewind;
    const wish = $('wish');
    wish.hidden = !intro || !f?.mood || f.mood === 'right' || o.rewind === true;
    if (!wish.hidden) put(wish, d.bath.goal, 19);
    const text = intro ? '' : direction(b, tries, o.missed, t, f);
    const note = result && !win && !stamps.includes(b.level)
      ? say('相册里重拍还能拿签名', 'Reshoot from the album for a signature.') : '';
    const words = [text, note].filter(Boolean).join(' ');
    if (lastWords !== words) {
      setHTML(line.querySelector('span')!, text + (note ? '<small>' + note + '</small>' : ''));
      if (!paused && words) read(words);
      lastWords = words;
    }
    line.hidden = !text;
    $('pause').setAttribute('aria-label', say('暂停', 'Pause'));
    setHTML($('level'), b.level + '<em> / 7</em>');
    const clean = stamps.includes(b.level);
    $('stars').classList.toggle('inked', clean);
    $('stars').classList.toggle('missed', !clean && (tries > 1 || tries === 1 && !b.first && !f || result && !win));
    setHTML($('stars'), (clean ? '★ ' : '☆ ') + stamps.length);
    $('stars').setAttribute('aria-label', say('签名 ', 'Autographs ') + stamps.length);
    bill.hidden = intro || b.level !== 1 || !!b.probe || !!selected || !!f;
    if (!bill.hidden) setHTML(bill, !tries ? say('一条过，大明星才给签名', 'First take wins my autograph!') : say('相册里重拍还能拿签名', 'Reshoot from the album for a signature.'));
    chart.show(b, f, t);
    duo.hidden = !twins || wave;
    if (!duo.hidden) {
      for (const i of [0, 1]) {
        const mood = i ? f?.half?.ready && f.half.mood : f?.mood;
        const mark = duo.children[i] as HTMLElement;
        const label = i ? say('小怪兽', 'Little star') : say('大明星', 'Big star');
        mark.dataset.mood = mood || '';
        const value = i
          ? mood === 'hot' ? say('热晕了！', 'I’m melting!') : mood === 'cold' ? say('冻到角啦！', 'My poor horns!')
            : mood ? say('再泡一会！', 'One more dip!') : say('可别烫我！', 'I hate heat!')
          : mood === 'hot' ? say('太烫！', 'Hot!') : mood === 'cold' ? say('好凉！', 'Cold!')
            : mood ? say('刚好！', 'Perfect!') : say('要暖些！', 'Warmer!');
        setHTML(mark, label + ' · ' + value);
      }
    }
    setHTML($('challenge'), challenge(b));
    replay.hidden = !result;
    setHTML(replay.querySelector('span')!, say('回放', 'Replay'));
    action.hidden = intro && (o.demo! < 1.7 || o.demo! > 3.57);
    action.classList.toggle('pale', !intro && !ready && !result);
    action.classList.toggle('next', result);
    action.classList.toggle('rolling', rolling);
    action.classList.toggle('demo-press', intro && o.demo! > 3.06);
    const word = intro ? clap : result ? !win ? say('重拍', 'Try again') : b.level < 7 && !o.reshooting ? say('下一关', 'Next')
      : say('看相册', 'Album') : rolling ? say('跳过 ▶', 'Skip ▶') : say('开拍', 'Action!');
    setHTML(action.querySelector('span')!, word);

    for (const badge of seats) badge.hidden = true;
    const busy = selected === 'probe' || !!b.probe && !selected;
    for (const { at, site, foot } of d.slots) {
      const rest = $('rest-' + site);
      const filled = d.grips.some(g => g.prop !== 'probe' && seat(b, g.prop) === site && !isSource(b.at[g.prop]));
      rest.hidden = intro || kitchen || !!t || (busy && !o.pulse);
      if (rest.hidden) continue;
      put(rest, foot, busy ? -94 : 0, 24);
      rest.classList.toggle('lit', hover === site);
      rest.classList.toggle('pulse', o.pulse && !filled);
      rest.style.setProperty('--rise', at.y - foot.y + 39 + 'px');
      const plan = twins ? assigned(b, site) : undefined;
      rest.querySelector('i')!.hidden = filled || busy || !!plan;
      const actor = site === 'left' ? say('大明星', 'Big star') : say('小怪兽', 'Little star');
      setHTML(rest.querySelector('b')!, twins ? actor + (plan ? ' ✓' : '') : say('倒水架', 'Rack'));
    }
    docks.hidden = !d.spots.length || wave;
    for (const key of heatSpots) $('spot-' + key).hidden = !d.spots.some(p => p.site === key);
    const spent = $('spent');
    spent.hidden = !d.empty;
    if (d.empty) {
      put(spent, d.empty, 0, 31);
      setHTML(spent, say('已倒空', 'Empty'));
    }
    const pair = $('pair');
    pair.hidden = b.level !== 5;
    if (!pair.hidden) {
      const same = f?.stone?.elapsed === 1;
      pair.classList.toggle('equal', same);
      // Until the pointers meet, show the last tenth passed by each moving
      // column. The next tick is still ahead even when nearest rounding agrees.
      const temp = (n: number, dir: number) => {
        const v = dir === 0 ? n : (dir > 0 ? Math.floor(10 * n) : Math.ceil(10 * n)) / 10;
        return v.toFixed(1) + '°C';
      };
      const dir = f?.stone?.direction ?? 0;
      setHTML(pair.children[0] as HTMLElement, say('水', 'Bath') + '<b>' + temp(d.bath.water, -dir) + '</b>');
      setHTML(pair.children[1] as HTMLElement, same ? '=' : '');
      setHTML(pair.children[2] as HTMLElement, say('石头鸭', 'Stone') + '<b>' + temp(d.bath.duck, dir) + '</b>');
    }
    for (const { at, site } of d.spots) {
      const mark = $('spot-' + site);
      mark.classList.toggle('lit', hover === site);
      put(mark, { x: at.x, y: 630 });
      setHTML(mark.querySelector('span')!, siteName(site));
    }
    const ownership = $('ownership');
    ownership.hidden = !twins || wave || !!f && !result && f.phase !== 'warm';
    if (!ownership.hidden) {
      for (const g of d.grips) {
        if (g.prop === 'probe') continue;
        const badge = $('owner-' + g.prop);
        const route = b.routes[g.prop];
        badge.hidden = !b.at[g.prop];
        if (badge.hidden) continue;
        badge.dataset.to = route ?? 'none';
        put(badge, g.top, 0, -23);
        const actor = route === 'left' ? say('大明星', 'Big star') : say('小怪兽', 'Little star');
        setHTML(badge, route ? (route === 'left' ? '★ ' : '◆ ') + actor : say('还没选缸', 'No bath yet'));
      }
    }
    for (const badge of badges) badge.hidden = true;
    aim.hidden = true;
    if (!intro && !wave) for (const g of d.grips) {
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
          const high = !!b.at[p.item];
          put(badge, g.at, high ? -101 : 83, high ? 23 : 6);
          const still = p.age >= dwell;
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
      if (g.prop === 'stone') {
        if (f && f.phase !== 'warm') continue;
        badge.hidden = false;
        badge.className = 'tag rock';
        put(badge, g.foot, 0, site ? -18 : 49);
        setHTML(badge, say('石头鸭 ', 'Stone duck ') + d.bath.duck.toFixed(1) + '°C');
        continue;
      }
      if (site && f && !result && f.phase !== 'warm') continue;
      const value = b.level === 1 ? b.reads[g.prop] ?? b.partial[g.prop] : initial(b, g.prop);
      if (value == null || b.probe?.item === g.prop) continue;
      badge.hidden = false;
      badge.className = 'tag reading';
      const now = value + (warmed(b, g.prop) - value) * (f?.heat ?? 0);
      setHTML(badge, b.level === 6 && g.prop === 'gold' ? '? °C' : digit(now) + (b.partial[g.prop] != null ? '…' : ''));
      if (!site || twins && result) put(badge, g.foot, 0, 32);
      else if (g.prop === 'cup' && twins) put(badge, g.at, 78, 6);
      else if (g.prop === 'cup') put(badge, g.top, 0, -40);
      else if (f?.phase === 'warm' && (site === 'fire' || site === 'stove')) put(badge, g.top, 0, 38);
      else put(badge, g.at, 0, 14);
    }

    order.hidden = twins || !!f || !!selected || !!b.probe;
    if (!order.hidden) {
      put(order, { x: 594, y: 159 });
      setHTML(order.querySelector('span')!, intro ? '' : demand(b, tries));
    }
    clock.hidden = f?.phase !== 'warm';
    if (f && !clock.hidden) {
      setHTML(clock.querySelector('span')!, Math.floor(8 * f.heat) + say(' 分钟', ' min'));
      clock.style.setProperty('--angle', f.heat * 720 + 'deg');
    }
    shot.hidden = twins || intro || !f?.mood || f.reaction < (f.toe ? .42 : .76);
    if (!shot.hidden) {
      put(shot, { x: 590, y: 137 });
      setHTML(shot, remark(f!));
      shot.dataset.mood = f!.mood;
    }
    previous.hidden = b.level === 6 || twins || ghost == null || intro || (!!f && f.phase === 'warm');
    if (!previous.hidden) {
      put(previous, d.bath.before, -65, 0);
      setHTML(previous, say('上次', 'Last'));
    }
    evidence.hidden = !result || !win;
    if (!evidence.hidden) {
      put(evidence, twins ? { x: 512, y: 401 } : b.level === 5 ? { x: 405, y: 357 } : { x: 719, y: 459 });
      setHTML(evidence, o.stamped ? say('★ 一条过 · 签名到手', '★ Signed first take!') : say('好镜头！', 'Print it!'));
      evidence.classList.toggle('earned', o.stamped);
    }
  }
  return { show, frame, line, action, replay, skip, strip };
}
