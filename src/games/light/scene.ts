import './style.css';
import { audioBus } from '../../kit/audio';
import { settings } from '../../kit/save';
import { worldBook } from '../../kit/world';
import { badges as drawBadges } from './badges';
import { dt, Trial, type Outcome } from '../../sim/light/trial';
import { levels as shadowLevels } from './levels';
import { sightLevels } from './sight-levels';
import { Sight } from '../../sim/light/sight';
import { SightControl } from './seeing';
import { challenge } from '../../kit/challenge';
import { questions } from './challenge';
import { atlas, room, type View } from './art';
import { Control } from './control';
import { projector } from './projector';

const levels = [...shadowLevels, ...sightLevels];
document.title = 'Light';
document.body.className = 'light';
const canvas = document.createElement('canvas');
const c = canvas.getContext('2d', { alpha: false })!;
const nav = document.createElement('nav'),
  again = document.createElement('button'),
  finish = document.createElement('div');
again.id = 'again';
again.setAttribute('aria-label', 'Replay');
finish.className = 'finish';
finish.hidden = true;
document.body.replaceChildren(canvas, nav, again, finish);

function readResult(value: unknown): Outcome | null {
  const data = value as Outcome;
  return Array.isArray(data?.stars) &&
    data.stars.length === 3 &&
    data.stars.every((v) => typeof v === 'boolean') &&
    Number.isFinite(data.seconds) &&
    Number.isFinite(data.accuracy) &&
    Number.isInteger(data.moves)
    ? data
    : null;
}
const book = worldBook('light', levels.length, readResult);
const bus = audioBus();
bus.mute(!settings().sound);
const cue = (name: string, rate = 1) => void bus.play(name, rate);

async function run() {
  const art = await atlas(),
    backdrop = room(art);
  const tab = levels.map(({ id }) => {
    const b = document.createElement('button');
    b.textContent = String(id);
    b.setAttribute('aria-label', 'Level ' + id);
    b.onclick = () => void start(id);
    nav.append(b);
    return b;
  });
  let game: Trial | Sight, control: Control | SightControl, view: View;
  let last = 0,
    carry = 0,
    raf = 0,
    request = 0,
    badgeScale = 1,
    finger: number | undefined;
  function queue() {
    if (!document.hidden && !raf) raf = requestAnimationFrame(loop);
  }
  function drop(tapped = false) {
    if (finger === undefined) return;
    const id = finger;
    finger = undefined;
    control.up(tapped);
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.style.cursor = 'grab';
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    drop();
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3300000 / (w * h)));
    const width = (canvas.width = Math.round(w * dpr)),
      height = (canvas.height = Math.round(h * dpr));
    // Leave room for the actual tabs on short screens. The playable
    // subjects occupy y=54..744. Keep input and drawing in the same view.
    const bar = nav.getBoundingClientRect();
    const top = (bar.bottom + 5) * dpr;
    const scale = Math.min(width / 1024, height / 768, Math.max(1, height - top) / (744 - 54));
    const y = Math.max((height - 768 * scale) / 2, top - 54 * scale);
    view = { width, height, scale, x: (width - 1024 * scale) / 2, y };
    badgeScale = Math.min(1, (bar.top >= 55 ? w - 66 : bar.left - 14) / 240);
    c.setTransform(scale, 0, 0, scale, view.x, view.y);
    last = 0;
    queue();
  }
  function pos(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (((e.clientX - r.x) * view.width) / r.width - view.x) / view.scale,
      y: (((e.clientY - r.y) * view.height) / r.height - view.y) / view.scale,
    };
  }
  function badges() {
    tab.forEach((b, i) => {
      b.querySelector('span')?.remove();
      if (i + 1 === game.level.id) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
      const s = document.createElement('span');
      for (let j = 0; j < (book.get(i + 1)?.best ?? 0); j++) s.append(art.images['star-full'].cloneNode());
      b.append(s);
    });
  }
  async function start(id: number) {
    const r = ++request;
    drop();
    document.body.setAttribute('aria-busy', 'true');
    finish.hidden = again.hidden = true;
    try {
      if (!(await art.select(id)) || r !== request) return;
    } catch {
      // A failed decode keeps the previous atlas. Only the last request
      // may restore the canvas and offer to retry the missing level.
      if (r !== request) return;
      document.body.removeAttribute('aria-busy');
      finish.hidden = !game?.result;
      retry(id, () => void start(id));
      cue('miss');
      last = 0;
      queue();
      return;
    }
    const level = levels[id - 1];
    if ('sight' in level) {
      game = new Sight(level);
      control = new SightControl(game, cue);
    } else {
      game = new Trial(level);
      control = new Control(game, cue);
    }
    badges();
    again.classList.remove('retry');
    again.setAttribute('aria-label', 'Replay');
    again.replaceChildren(art.images.replay.cloneNode());
    again.hidden = false;
    again.onclick = () => void start(id);
    const url = new URL(location.href);
    url.searchParams.set('level', String(id));
    history.replaceState(null, '', url);
    last = carry = 0;
    document.body.removeAttribute('aria-busy');
    queue();
  }
  const ask = challenge(
    'light',
    questions,
    () => undefined,
    () => void start(1)
  );
  // Keep one hit target across levels, even when its icon changes.
  const row = document.createElement('img');
  const replay = document.createElement('button');
  const next = document.createElement('button');
  replay.setAttribute('aria-label', 'Play again');
  replay.onclick = () => void start(game.level.id);
  next.onclick = () => {
    if (game.level.id === levels.length) ask();
    else void start(game.level.id + 1);
  };
  finish.append(row, replay, next);
  // Chromium can deliver a complete touch on a newly shown result bar
  // without synthesising a click. Activate one in-bounds release, suppressing
  // the compatibility click. Keyboard, pen and mouse use native activation.
  finish.addEventListener(
    'touchend',
    (e) => {
      const button = e.target;
      if (!(button instanceof HTMLButtonElement) || !e.cancelable) return;
      e.preventDefault();
      if (e.touches.length || e.changedTouches.length !== 1) return;
      const touch = e.changedTouches[0];
      if (document.elementFromPoint(touch.clientX, touch.clientY) === button) button.click();
    },
    { passive: false }
  );
  function completed(result: Outcome) {
    drop();
    book.save(game.level.id, result.stars.filter(Boolean).length, result);
    badges();
    const slip = document.createElement('canvas');
    slip.width = 480;
    slip.height = 136;
    const ctx = slip.getContext('2d')!;
    ctx.scale(2, 2);
    drawBadges(ctx, art, game);
    row.src = slip.toDataURL();
    row.alt =
      'Completed ' +
      game.level.stages.length +
      ' stages, accuracy ' +
      Math.floor(result.accuracy * 100) +
      '%, observations ' +
      game.observed.filter(Boolean).length +
      ' of 2';
    replay.replaceChildren(art.images.replay.cloneNode());
    const lastLevel = game.level.id === levels.length;
    next.setAttribute('aria-label', lastLevel ? 'Challenge' : 'Next');
    next.innerHTML = lastLevel
      ? '<svg aria-hidden="true" viewBox="0 0 40 40" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="9" y="4" width="25" height="31" rx="4"/><path d="M4 10v22Q4 39 12 39M16 14a5 5 0 1 1 8 4c-2 1-3 2-3 4M21 27v.7"/></svg>'
      : '<svg aria-hidden="true" viewBox="0 0 40 40" width="36" height="36"><path d="M7 20H33M21 8L33 20L21 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    again.hidden = true;
    finish.hidden = false;
    cue('wrap');
  }
  function loop(t: number) {
    raf = 0;
    if (!game || document.hidden || document.body.hasAttribute('aria-busy')) return;
    carry += last ? Math.max(0, Math.min(0.1, (t - last) / 1000)) : 0;
    last = t;
    while (carry >= dt) {
      const held = game.held,
        done = game.result;
      control.tick();
      game.tick(finger !== undefined);
      carry -= dt;
      if (!held && game.held) cue('wake', 1.32);
      if (game.held >= 1 && held < 1) cue('hop', 1.25);
      if (!done && game.result) completed(game.result);
    }
    backdrop(c, view);
    if (control instanceof Control) projector(c, art, control.game, control);
    control.draw(c, art);
    if (!game.result) {
      c.save();
      c.resetTransform();
      const w = canvas.clientWidth;
      const dpr = view.width / w;
      c.translate(10 * dpr, (w <= 720 ? 3 : 8) * dpr);
      c.scale(badgeScale * dpr, badgeScale * dpr);
      drawBadges(c, art, game);
      c.restore();
    }
    if (!game.result) queue();
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || finger !== undefined || !game || document.body.hasAttribute('aria-busy'))
      return;
    control.down(pos(e));
    // Even a tray tap can solve the current stage. Keep the gesture alive
    // until the actual release rather than synthesising one on success.
    finger = e.pointerId;
    canvas.setPointerCapture(finger);
    if (control.drag) canvas.style.cursor = 'grabbing';
  };
  canvas.onpointermove = (e) => {
    if (finger === e.pointerId) control.move(pos(e));
  };
  canvas.onpointerup = (e) => {
    if (finger === e.pointerId) {
      control.move(pos(e));
      drop(true);
    }
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (finger === e.pointerId) drop();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener('blur', () => drop());
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', resize);
  canvas.addEventListener('contextrestored', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      drop();
      cancelAnimationFrame(raf);
      raf = 0;
    } else resize();
  });
  const level = Number(new URL(location.href).searchParams.get('level'));
  resize();
  await start(levels.some((x) => x.id === level) ? level : 1);
}
function retry(id: number | null, againClick: () => void) {
  again.hidden = false;
  again.classList.add('retry');
  again.setAttribute('aria-label', id ? 'Retry level ' + id : 'Retry loading');
  again.textContent = '↻' + (id ?? '');
  again.onclick = againClick;
}
void run().catch((e) => {
  console.error(e);
  retry(null, () => location.reload());
});
