import type { Brush, Sprites } from './sprites';
import { returnHome } from './world';
import { worldFinds, type WorldFind } from './world-finds';
import type { Choose, View } from './world-scene';

interface Navigation {
  count: number;
  choose: Choose;
  best(id: number): number;
  challenge(): void;
  review?(id: number): boolean;
  edge?: boolean;
}
interface Goals {
  // Show the pictures, but withhold previews until the player has answered.
  locked?: boolean;
  finds?: readonly WorldFind[];
  icon(c: Brush, i: number): void;
  result?: {
    time: number;
    stars: readonly boolean[];
    shortfall(i: number): string;
    detail?(c: Brush): void;
    // The second star can compare a protected item to a threshold.
    margin?: { drawItem(c: Brush): void; value: number; target: number; max?: number };
  };
}
function ease(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

// Some touch devices omit the click after a drag on canvas. Commit
// a single tap only on the button where it began, including its icon.
function button(label: string) {
  const b = document.createElement('button');
  b.setAttribute('aria-label', label);
  b.addEventListener(
    'touchend',
    (e) => {
      if (!e.cancelable) return;
      e.preventDefault();
      // Only the contact ending on this button matters. A resting
      // thumb can stay on the canvas for the whole level.
      for (const q of e.changedTouches) {
        if (b.contains(q.target as Node) && b.contains(document.elementFromPoint(q.clientX, q.clientY))) {
          b.click();
          break;
        }
      }
    },
    { passive: false }
  );
  return b;
}

export function worldHud(art: Pick<Sprites, 'images' | 'draw'>, nav: Navigation) {
  const row = document.createElement('nav'),
    buttons = document.createElement('div');
  const home = button('Home'),
    replay = button('Replay'),
    next = button('Next');
  const strip = worldFinds();
  let selected = 0,
    space = 336,
    maxZoom = 1,
    offset = 0,
    interactive = false;
  home.id = 'home';
  home.innerHTML =
    '<svg viewBox="0 0 52 52" fill="none"><circle cx="26" cy="27" r="21" fill="#1b5654"/><circle cx="26" cy="25" r="21" fill="#fff7d6"/><path d="M13 24L26 13L39 24M16 22V36H23V28H29V36H36V22" stroke="#23726a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  home.onclick = returnHome;
  replay.id = 'again';
  next.id = 'next';
  replay.append(art.images.replay.cloneNode());
  next.innerHTML =
    '<svg viewBox="0 0 76 76"><circle cx="38" cy="39" r="31" fill="#224b47"/><circle cx="38" cy="36" r="31" fill="#ffdb70"/><path stroke="#235755" stroke-width="6" stroke-linecap="round" fill="none" d="M22 36H53M40 23L53 36L40 49"/></svg>';
  home.className = replay.className = next.className = 'action';
  buttons.className = 'finish';
  if (nav.edge) row.className = 'edge';
  buttons.hidden = true;
  replay.onclick = () => nav.choose(selected);
  next.onclick = () => (selected === nav.count ? nav.challenge() : nav.choose(selected + 1));
  document.body.append(row, home, replay, buttons);
  const tabs = Array.from({ length: nav.count }, (_, i) => {
    const id = i + 1;
    const el = button(String(id));
    el.textContent = String(id);
    el.onclick = () => {
      if (id === selected && buttons.hidden && !document.body.hasAttribute('aria-busy') && nav.review?.(id)) return;
      nav.choose(id, true);
    };
    row.append(el);
    return el;
  });
  function refresh() {
    tabs.forEach((el, i) => {
      if (i + 1 === selected) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
      // Keep already decoded stars on screen when a new level loads.
      const stars = el.querySelector('span') ?? el.appendChild(document.createElement('span'));
      const n = nav.best(i + 1);
      while (stars.childElementCount > n) stars.lastElementChild!.remove();
      while (stars.childElementCount < n) stars.append(art.images['star-full'].cloneNode());
    });
  }
  function reset(id: number) {
    strip.reset();
    selected = id;
    buttons.hidden = true;
    document.body.append(home, replay);
    next.setAttribute('aria-label', id === nav.count ? 'Challenge' : 'Next');
    refresh();
  }
  function draw(c: Brush, v: View, goals: Goals) {
    // All three stars stay empty in play. Only the adjacent icon changes.
    const list = goals.finds ?? [];
    const r = goals.result;
    const t = r?.time ?? 0;
    const size = Math.min(1.35, Math.max(0.93, 1 / v.unit));
    const left = -v.left / v.scale,
      top = -v.top / v.scale;
    function badge(i: number, x: number, y: number, end = false) {
      c.save();
      c.translate(x, y);
      if (end) c.scale(1.1, 1.1);
      c.save();
      c.translate(-11, 0);
      goals.icon(c, i);
      c.restore();
      const on = end && r?.stars[i];
      if (on) {
        const k = ease((t - 0.49 - i * 0.14) / 0.24);
        art.draw(c, 'star-full', 14, 0, 0.73 * (k + 0.24 * Math.sin(k * Math.PI)));
      } else {
        art.draw(c, 'star-empty', 14, 0, 0.64);
        if (end && r && !(i === 2 && list.length) && !(i === 1 && r.margin)) {
          c.fillStyle = '#ffe99a';
          c.font = '700 13px system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(r.shortfall(i), 0, 25, 59);
        }
      }
      c.restore();
    }
    // Match the board on large windows. The same transform positions the
    // artwork and hit boxes, with a floor of one CSS pixel per unit.
    const unit = 1 / v.unit;
    const zoom = Math.max(1, Math.min(maxZoom, v.unit));
    const stripUnit = zoom * unit;
    const pitch = Math.min(53, Math.max(44, (space - 168) / 3));
    const badgeWidth = Math.min(55, (space - 12 - list.length * pitch) / 3);
    const start = 14 + 3 * badgeWidth + pitch / 2;
    strip.update(
      list,
      !!r,
      left + start * stripUnit,
      top + offset * unit + 34 * stripUnit,
      pitch * stripUnit,
      goals.locked
    );
    strip.effects(c);
    if (t < 0.85) {
      c.save();
      c.translate(left, top);
      c.globalAlpha *= 1 - ease((t - 0.63) / 0.22);
      if (list.length) {
        c.translate(0, offset * unit);
        c.scale(stripUnit, stripUnit);
        c.translate(0, 34);
        c.fillStyle = '#102f41ec';
        c.beginPath();
        c.roundRect(7, -25, 12 + 3 * badgeWidth + pitch * list.length, 50, 25);
        c.fill();
        for (let i = 0; i < 3; i++) {
          c.save();
          c.translate(13 + badgeWidth * (i + 0.5), 0);
          const k = badgeWidth / 56;
          c.scale(k, k);
          badge(i, 0, 0);
          c.restore();
        }
        strip.draw(c, list, start, 0, pitch);
      } else {
        c.scale(size, size);
        c.fillStyle = '#11354168';
        c.beginPath();
        c.roundRect(12, 13, 175, 44, 22);
        c.fill();
        for (let i = 0; i < 3; i++) badge(i, 40 + i * 57, 35);
      }
      c.restore();
    }
    if (!r || t < 0.52) return;
    // Bottom right, measured from the visible play area on every level.
    // The button row stays at the same height with or without evidence.
    const k = Math.min(unit * 1.1, v.width / v.scale / 276, v.playBottom / v.scale / 264);
    const x = left + v.width / v.scale - 138 * k;
    const y = top + v.playBottom / v.scale - 140 * k;
    const rowY = r.detail || list.length || r.margin ? -76 : 0;
    // Move the play controls before the panel starts fading in. On
    // short boards its top edge can be inside the Home button's row.
    const panelTop = (v.playBottom / v.scale + (rowY - 34 - 140) * k) * v.unit;
    if (replay.parentElement !== buttons) buttons.append(replay, next);
    if (panelTop < 72) {
      if (home.parentElement !== buttons) buttons.prepend(home);
    } else if (home.parentElement === buttons) document.body.insertBefore(home, buttons);
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.globalAlpha *= ease((t - 0.52) / 0.24);
    c.fillStyle = '#102c3bf5';
    c.beginPath();
    c.roundRect(-124, rowY - 34, 248, 167 - rowY, 28);
    c.fill();
    for (let i = 0; i < 3; i++) badge(i, 73 * (i - 1), rowY, true);
    if (r.margin) {
      const m = r.margin;
      const n = Math.max(1e-8, m.max ?? 0, m.value, m.target);
      const tick = -58 + (Math.max(0, m.target) * 140) / n;
      c.save();
      c.translate(-86, -18);
      m.drawItem(c);
      c.restore();
      c.fillStyle = '#486674';
      c.fillRect(-58, -23, 140, 10);
      c.fillStyle = r.stars[1] ? '#8fffe3' : '#ffb58f';
      c.fillRect(-58, -23, (140 * Math.max(0, m.value)) / n, 10);
      c.fillStyle = '#ffed99';
      c.fillRect(tick - 1.5, -29, 3, 22);
    }
    if (list.length) {
      c.save();
      c.translate(-89, 24);
      goals.icon(c, 2);
      c.restore();
      strip.draw(c, list, 22 - 27 * (list.length - 1), 24, 54, 'result');
    }
    if (!r.margin && !list.length) r.detail?.(c);
    c.restore();
    if (t >= 1.17) {
      buttons.hidden = false;
      buttons.style.left = ((x * v.scale + v.left) / v.width) * 100 + '%';
      buttons.style.top = (((y + 86 * k) * v.scale + v.top) / v.height) * 100 + '%';
    }
  }
  // Include the gap at the occupied edge. Read during frame(), when
  // the tabs may have moved from top to bottom or wrapped to two rows.
  function height() {
    const r = row.getBoundingClientRect();
    const h = document.body.clientHeight;
    const onTop = r.top < h - r.bottom;
    let top = onTop ? r.bottom : 0;
    if (interactive) {
      const w = document.body.clientWidth;
      const free = onTop ? r.left - 14 : w - 136;
      offset = free < 234 ? top || 62 : 0;
      const available = offset ? w - 14 : free;
      // Keep the strip clear of the tabs. Boards that use this inset reserve
      // their share of the height before we know the final world transform.
      maxZoom = Math.max(1, Math.min(1.5, available / 336));
      space = Math.min(336, available);
      const reserve = Math.max(1, Math.min(maxZoom, h / (768 + 62)));
      top = Math.max(top, offset + Math.ceil(62 * reserve));
    }
    return { top, bottom: onTop ? 0 : Math.max(0, h - r.top) };
  }
  function input(game: Parameters<typeof strip.input>[0]) {
    interactive = true;
    return strip.input(game);
  }
  return { reset, refresh, draw, height, input, step: strip.step };
}
