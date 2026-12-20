import type { Brush, Sprites } from './sprites';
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
  icon(c: Brush, i: number): void;
  result?: {
    time: number;
    stars: readonly boolean[];
    shortfall(i: number): string;
    detail?(c: Brush): void;
    x?: number;
    y?: number;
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
  const replay = button('Replay'),
    next = button('Next');
  let selected = 0;
  replay.id = 'again';
  next.id = 'next';
  replay.append(art.images.replay.cloneNode());
  next.innerHTML =
    '<svg viewBox="0 0 76 76"><circle cx="38" cy="39" r="31" fill="#224b47"/><circle cx="38" cy="36" r="31" fill="#ffdb70"/><path stroke="#235755" stroke-width="6" stroke-linecap="round" fill="none" d="M22 36H53M40 23L53 36L40 49"/></svg>';
  replay.className = next.className = 'action';
  buttons.className = 'finish';
  if (nav.edge) row.className = 'edge';
  buttons.hidden = true;
  replay.onclick = () => nav.choose(selected);
  next.onclick = () => (selected === nav.count ? nav.challenge() : nav.choose(selected + 1));
  document.body.append(row, replay, buttons);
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
      const stars = document.createElement('span');
      const n = nav.best(i + 1);
      for (let j = 0; j < n; j++) stars.append(art.images['star-full'].cloneNode());
      el.querySelector('span')?.remove();
      el.append(stars);
    });
  }
  function reset(id: number) {
    selected = id;
    buttons.hidden = true;
    document.body.append(replay);
    next.setAttribute('aria-label', id === nav.count ? 'Challenge' : 'Next');
    refresh();
  }
  function draw(c: Brush, v: View, goals: Goals) {
    // All three stars stay empty in play. Only the adjacent icon changes.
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
        if (end && r) {
          c.fillStyle = '#ffe99a';
          c.font = '700 13px system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(r.shortfall(i), 0, 25, 59);
        }
      }
      c.restore();
    }
    if (t < 0.85) {
      c.save();
      c.translate(left, top);
      c.scale(size, size);
      c.globalAlpha *= 1 - ease((t - 0.63) / 0.22);
      c.fillStyle = '#11354168';
      c.beginPath();
      c.roundRect(12, 13, 175, 44, 22);
      c.fill();
      for (let i = 0; i < 3; i++) badge(i, 40 + i * 57, 35);
      c.restore();
    }
    if (!r || t < 0.52) return;
    const x = r.x ?? left + v.width / v.scale - 142 * size;
    // The extra row is reserved only when the world has a visible trace.
    const y = r.y ?? top + v.playBottom / v.scale - 214 * size;
    const rowY = r.detail ? -73 : 0;
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.globalAlpha *= ease((t - 0.52) / 0.24);
    c.fillStyle = '#102c3bdf';
    c.beginPath();
    c.roundRect(-124, rowY - 34, 248, 167 - rowY, 28);
    c.fill();
    for (let i = 0; i < 3; i++) badge(i, 68 * (i - 1), rowY, true);
    r.detail?.(c);
    c.restore();
    if (t >= 1.17) {
      if (buttons.hidden) {
        buttons.append(replay, next);
        buttons.hidden = false;
      }
      buttons.style.left = ((x * v.scale + v.left) / v.width) * 100 + '%';
      buttons.style.top = (((y + 86 * size) * v.scale + v.top) / v.height) * 100 + '%';
    }
  }
  // Include the gap at the occupied edge. Read during frame(), when
  // the tabs may have moved from top to bottom or wrapped to two rows.
  function height() {
    const r = row.getBoundingClientRect();
    const h = document.body.clientHeight;
    return r.top < h - r.bottom ? { top: r.bottom, bottom: 0 } : { top: 0, bottom: Math.max(0, h - r.top) };
  }
  return { reset, refresh, draw, height };
}
