import { lang } from '../../../i18n';
import { $, setHTML } from '../../../kit/hud';
import { settle } from '../../../sim/heat';
import { challenge, direction, name, say } from './copy';
import { scale } from './frame';
import { heatSpots, initial, type Board, type Frame, type Point, type Prop, type Take } from './model';
import type { Drawn } from './set';

function put(node: HTMLElement, p: Point, dx = 0, dy = 0) {
  node.style.left = p.x + dx + 'px';
  node.style.top = p.y + dy + 'px';
}
const digit = (n: number) => Math.round(n) + '°C';
const probeIcon = '<svg viewBox="0 0 36 52" aria-hidden="true"><rect x="1" y="14" width="34" height="12" rx="2" fill="#3ab57c"/><path d="M14 36V7a4 4 0 0 1 8 0v29a7 7 0 1 1-8 0" fill="#fff4d6" stroke="#25454b" stroke-width="2"/><path d="M18 21v21" stroke="#cf241c" stroke-width="4"/><circle cx="18" cy="42" r="4" fill="#cf241c"/></svg>';
const arrow = '<svg viewBox="0 0 80 68" aria-hidden="true"><path d="M27 6h26v24h20L40 61 7 30h20Z" fill="#ffe779" stroke="#71431d" stroke-width="4" stroke-linejoin="round"/></svg>';
const speaker = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M4 18h8l13-10v32L12 30H4Z"/><path d="M31 17q7 7 0 14M36 11q13 13 0 26" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" stroke="currentColor" stroke-width="3.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function mount() {
  document.body.classList.add('bath-trial');
  $('hud').insertAdjacentHTML('beforeend', `
    <div id="frame">
      <div id="lineup"><b id="level"></b><span id="challenge"></span></div>
      <div id="target" class="where">${arrow}<span></span></div>
      <div id="docks">${heatSpots.map(site => '<div id="spot-' + site + '" class="spot"><i></i><span></span></div>').join('')}</div>
      <div id="tags">${['plain', 'red', 'cup', 'probe'].map(id => '<div class="tag" id="tag-'+id+'"></div>').join('')}</div>
      <div id="aim"></div>
      <div id="order"><b>${probeIcon}</b><span></span></div>
      <div id="lapse"><b></b><span></span></div>
      <div id="reaction"></div>
      <div id="evidence"></div>
      <div id="directions"><button id="line" aria-live="polite">${speaker}<span></span></button>
        <button id="replay" hidden><i>↻</i><span></span></button>
        <button id="action" disabled><i></i><span></span></button>
      </div>
    </div>`);
  $('top-right').insertAdjacentHTML('beforeend','<button id="pause" class="chip">Ⅱ</button>');
  const frame = $('frame');
  const resize = () => frame.style.setProperty('--fit', String(scale()));
  resize();
  window.addEventListener('resize', resize);
  const action = $<HTMLButtonElement>('action'), replay = $('replay'), line = $<HTMLButtonElement>('line');
  const goal = $('order'), aim = $('aim'), shot = $('reaction');
  const target = $('target'), docks = $('docks'), clock = $('lapse'), evidence = $('evidence');
  const badges = Array.from(document.querySelectorAll<HTMLElement>('#tags div'));
  let previous = '';
  function show(b: Board, d: Drawn, read: (s: string) => void, selected?: Prop, hover?: string,
    missed = false, t?: Take, f?: Frame, paused = false) {
    const result = f?.phase === 'result', playing = !!f && !result;
    const win = t?.mood === 'right', station = b.level === 2;
    frame.dataset.phase = f?.phase ?? 'edit';
    const text = direction(b, selected, missed, t, f);
    if (previous !== text) {
      setHTML(line.querySelector('span')!, text);
      if (!paused) read(text);
      previous = text;
    }
    $('pause').setAttribute('aria-label', say('暂停', 'Pause'));
    setHTML($('level'), b.level + '<em> / 3</em>');
    setHTML($('challenge'), challenge(b));
    replay.hidden = !result;
    setHTML(replay.querySelector('span')!, say('回放', 'Replay'));
    action.disabled = playing || (!result && (!b.picked || !!selected || (!!b.probe && b.probe.age < settle)));
    action.classList.toggle('next', result);
    const word = result ? !win ? say('再拍一次', 'Try again') : b.level < 3 ? say('下一关', 'Next')
      : say('再玩一遍', 'Play again') : playing ? say('拍摄中', 'Rolling') : say('开拍', 'Action!');
    setHTML(action.querySelector('span')!, word);
    const held = selected === 'probe';
    target.hidden = station || !!t || (!!b.picked && !selected) || held || !!b.probe;
    if (!target.hidden) {
      put(target, d.stand, 0, -19);
      target.classList.toggle('chosen', hover === 'cradle');
      setHTML(target.querySelector('span')!, name('cradle'));
    }
    docks.hidden = !station;
    if (station) {
      for (const { at, site } of d.targets) {
        const mark = $('spot-' + site);
        const chosen = site === hover || (!selected && b.picked?.site === site);
        mark.classList.toggle('lit', chosen);
        mark.classList.toggle('possible', !!selected);
        put(mark, { x: at.x, y: 629 });
        mark.style.setProperty('--height', 629 - at.y + 'px');
        setHTML(mark.querySelector('span')!, name(site));
      }
    }
    for (const badge of badges) badge.hidden = true;
    aim.hidden = true;
    for (const g of d.grips) {
      const badge = $('tag-' + g.prop), loaded = b.picked?.item === g.prop;
      if (selected === g.prop && !f) {
        aim.hidden = false;
        put(aim, g.at);
        aim.style.width = (g.prop === 'probe' ? 83 : g.w * .88) + 'px';
        aim.style.height = (g.prop === 'probe' ? 210 : g.h * .97) + 'px';
        continue;
      }
      if (g.prop === 'probe') {
        if (f || station) continue;
        badge.hidden = false;
        badge.className = 'tag instrument';
        const p = b.probe;
        if (!p) {
          put(badge, { x: 83, y: 633 });
          setHTML(badge, name('probe'));
        } else {
          put(badge, g.at, 88, -12);
          const still = p.age >= settle;
          setHTML(badge, digit(b.column) + (still ? check : '…'));
          badge.classList.toggle('steady', still);
        }
        continue;
      }
      if (held) {
        badge.hidden = false;
        put(badge, g.top);
        badge.className = 'tag dip' + (hover === g.prop ? ' lit' : '');
        setHTML(badge, '');
        continue;
      }
      if (loaded && (playing || result)) continue;
      const val = b.level === 1 ? b.reads[g.prop] : initial(b.level, g.prop);
      if (val == null) continue;
      badge.hidden = false;
      badge.className = 'tag reading';
      setHTML(badge, digit(val));
      if (loaded && station) put(badge, g.top, b.picked?.site === 'sun' ? 90 : 0, -42);
      else if (loaded && b.probe?.item !== g.prop) put(badge, d.deck, 0, 43);
      else put(badge, g.foot, 0, station ? 12 : 29);
    }
    goal.hidden = station && !!f && f.phase === 'warm';
    put(goal, station ? { x: 544, y: 109 } : { x: 765, y: 586 });
    goal.classList.toggle('small', station);
    goal.classList.toggle('green', !!f?.mood && win);
    goal.classList.toggle('blue', !!f?.mood && !win);
    setHTML(goal.querySelector('span')!, f?.mood ? win ? say('刚好在绿格里！', 'In the green band!') :
      say('还在绿格下面', 'Below the band') : say('让红柱停在绿格里', 'Aim for the green band'));
    clock.hidden = !f || f.phase !== 'warm';
    if (f && !clock.hidden) {
      setHTML(clock.querySelector('b')!, digit(f.source));
      setHTML(clock.querySelector('span')!, f.minutes + say(' 分钟', ' min'));
      clock.style.setProperty('--angle', (f.warmed * 720) + 'deg');
    }
    shot.hidden = !f?.mood;
    if (!shot.hidden) {
      put(shot, d.bath.star, -128, -50);
      setHTML(shot, win ? say('呼……', 'Ahhh…') : say('啊嚏！', 'Brrr!'));
      shot.classList.toggle('cold', !win);
    }
    evidence.hidden = !result;
    if (result && t) {
      const ev = t.evidence;
      const source = station ? name(ev.site) : name(ev.item);
      const desc = [say('壶中水温', 'Water in jug'), say('放置前后', 'On the spot'), say('同样的水温', 'Same reading')][b.level - 1];
      const reading = station ? digit(ev.source) + ' → ' + digit(ev.supply)
        : b.level === 1 && ev.readings[ev.item] == null ? say('未测', 'Not measured') : digit(ev.source);
      const note = b.level === 1 ? ev.readings[ev.item] != null ? say('读数已稳定', 'Steady reading')
        : Object.keys(ev.readings).length ? say('只量过另一壶', 'Other jug tested') : say('没有用温度计', 'Probe unused')
        : b.level === 2 ? f.minutes + say(' 分钟', ' min') : say('大壶和小杯', 'Jug and cup');
      setHTML(evidence, '<small>' + desc + '</small><b>' + source + '</b><strong>' + reading + '</strong><i>' + note + '</i>');
    }
    frame.classList.toggle('en', lang === 'en');
  }
  return { show, frame, line, action, replay };
}
