import { challenge } from '../../kit/challenge';
import { diagram, questions } from './challenge';
import { capacity, clamp, mark, smooth, type Plant, type Sample, type Stars } from '../../sim/grow';
import { worldBook } from '../../kit/world';
import { dot, tau, type Art, type Brush } from './art';
import { levels } from './levels';
import type { View } from './land';

export interface Strip {
  stars: Stars;
  samples: Sample[];
  seconds: number;
}
export function decodeStrip(raw: unknown): Strip | null {
  const s = raw as Strip;
  if (
    !s ||
    !Array.isArray(s.stars) ||
    s.stars.length !== 3 ||
    !s.stars[0] ||
    s.stars.some((b) => typeof b !== 'boolean') ||
    !Number.isFinite(s.seconds) ||
    s.seconds <= 0 ||
    !Array.isArray(s.samples) ||
    !s.samples.length ||
    s.samples.length > 480
  )
    return null;
  if (
    !s.samples.every(
      (a) =>
        Array.isArray(a) &&
        a.length === 3 &&
        [0, 1].includes(a[0]) &&
        [0, 1].includes(a[1]) &&
        Number.isFinite(a[2]) &&
        a[2] >= 0 &&
        a[2] <= capacity
    )
  )
    return null;
  return s;
}

function shape(c: Brush, outline: string, fill: string, stroke?: string, width = 1.5) {
  const path = new Path2D(outline);
  c.fillStyle = fill;
  c.fill(path);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(path);
  }
}
function droplet(c: Brush, fill: string, edge: string, fraction = 1) {
  const d = 'M0 -12C-2 -7 -9 0 -8 5C-7 14 7 14 8 5C9 0 2 -7 0 -12Z';
  shape(c, d, '#173544cc', edge);
  c.save();
  c.beginPath();
  c.rect(-11, 13 - 26 * fraction, 22, 26);
  c.clip();
  shape(c, d, fill);
  c.restore();
}
function icon(c: Brush, art: Art, n: number, p: Plant) {
  if (!n) {
    art.draw(c, p.won ? 'flower-4' : 'flower-0', 0, 0, 0.25);
  } else if (n === 1) {
    c.rotate(-0.71);
    if (p.wilted) {
      shape(c, 'M-13 0Q-2 -16 14 -4Q8 12 -13 0Z', '#a65e36', '#ffc771');
      shape(c, 'M-13 0L4 -2L-3 0L4 4Z', '#5a3327');
    } else art.draw(c, 'leaf-oval-lit', -13, 0, 0.27, 0.35);
  } else {
    droplet(c, '#ffce2c', '#fff2ac', p.store / capacity);
    c.fillStyle = '#fff9d4';
    c.fillRect(-10, 11 - (22 * mark(p)) / capacity, 20, 1.8);
  }
}
function badge(c: Brush, art: Art, p: Plant, x: number, y: number, scale: number, i: number, at?: number) {
  const on = p.won?.stars[i] ?? false;
  const k = at === undefined ? 1 : smooth(at / 0.24);
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.save();
  c.translate(-11, 0);
  icon(c, art, i, p);
  c.restore();
  if (!on) art.draw(c, 'star-empty', 14, 0, 0.64);
  if (on) art.draw(c, 'star-full', 14, 0, 0.73 * (k + 0.24 * Math.sin(k * Math.PI)));
  c.restore();
}
function evidence(c: Brush, p: Pick<Strip, 'samples'>) {
  c.save();
  c.translate(-73, -21);
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(0, i * 26);
    c.scale(0.66, 0.66);
    if (!i) {
      dot(c, '#fff2ad', 0, 0, 7);
      for (let j = 0; j < 8; j++) {
        c.rotate(tau / 8);
        c.fillStyle = '#ffdd71';
        c.fillRect(-1, 9, 2, 4);
      }
    } else droplet(c, i === 1 ? '#33cffe' : '#ffc72d', '#fff6ba');
    c.restore();
    const y = i * 26;
    c.fillStyle = '#a1bab633';
    c.fillRect(17, y - 7, 140, 14);
    const values = p.samples;
    const width = 140 / values.length;
    if (i < 2) {
      c.fillStyle = i === 0 ? '#fff1a4' : '#4cdbfc';
      values.forEach((a, j) => {
        if (a[i]) c.fillRect(17 + j * width, y - 4, width + 0.25, 8);
      });
    } else {
      c.beginPath();
      c.lineWidth = 2.4;
      c.strokeStyle = '#ffca25';
      values.forEach((a, j) => c.lineTo(17 + j * width, y + 8 - (16 * a[2]) / capacity));
      c.stroke();
    }
  }
  c.restore();
}

export function display(art: Art, start: (n: number) => void) {
  const ask = challenge('grow', questions, (q) => (q.id === 'grow-P1' ? diagram(art) : undefined));
  const book = worldBook('grow', levels.length, decodeStrip);
  const row = document.createElement('nav'),
    buttons = document.createElement('div');
  const replay = document.createElement('button'),
    next = document.createElement('button');
  replay.id = 'again';
  replay.setAttribute('aria-label', 'Replay');
  replay.append(art.images.replay.cloneNode());
  next.innerHTML =
    '<svg viewBox="0 0 76 76"><circle cx="38" cy="39" r="31" fill="#224b47"/><circle cx="38" cy="36" r="31" fill="#ffdb70"/><path stroke="#235755" stroke-width="6" stroke-linecap="round" fill="none" d="M22 36H53M40 23L53 36L40 49"/></svg>';
  replay.className = next.className = 'action';
  buttons.className = 'finish';
  buttons.hidden = true;
  document.body.append(row, replay, buttons);
  let review: Strip | undefined,
    selected = 0,
    fromTab = 0;
  const tabs = levels.map(({ id }) => {
    const el = document.createElement('button');
    el.textContent = String(id);
    el.onclick = () => {
      const record = book.get(id);
      const best =
        record?.bestRun ?? (record?.last.stars.filter(Boolean).length === record?.best ? record?.last : undefined);
      if (id === selected && best && buttons.hidden) {
        review = review ? undefined : best;
        return;
      }
      fromTab = id;
      start(id);
    };
    row.append(el);
    return el;
  });
  function mark(n: number) {
    tabs.forEach((el, i) => {
      if (i === n - 1) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
      const stars = document.createElement('span');
      for (let j = 0; j < (book.get(i + 1)?.best ?? 0); j++) stars.append(art.images['star-full'].cloneNode());
      el.querySelector('span')?.remove();
      el.append(stars);
    });
  }
  function reset(n: number) {
    selected = n;
    review = fromTab === n ? book.get(n)?.bestRun : undefined;
    fromTab = 0;
    buttons.hidden = true;
    document.body.append(replay);
    next.setAttribute('aria-label', n === levels.length ? 'Challenge' : 'Next');
    replay.onclick = () => start(n);
    next.onclick = n === levels.length ? ask : () => start(n + 1);
    mark(n);
  }
  function remember(p: Plant) {
    const stars = p.won!.stars;
    book.save(p.level.id, stars.filter(Boolean).length, { stars, samples: p.samples, seconds: p.time });
    mark(p.level.id);
  }
  function draw(c: Brush, p: Plant, v: View) {
    const size = clamp(1 / v.unit, 0.93, 1.35);
    const y = v.top + 35 * size;
    if (!p.won) {
      if (p.drag) review = undefined;
      if (review) {
        c.save();
        c.translate(v.half - 134 * size, v.top + 143 * size);
        c.scale(size, size);
        c.fillStyle = '#102c3bed';
        c.beginPath();
        c.roundRect(-111, -68, 222, 133, 23);
        c.fill();
        for (let i = 0; i < 3; i++)
          art.draw(c, review.stars[i] ? 'star-full' : 'star-empty', 34 * (i - 1), -45, 0.64);
        c.translate(0, 13);
        c.scale(1.12, 1.12);
        evidence(c, review);
        c.restore();
      }
      c.save();
      c.fillStyle = '#11354168';
      c.beginPath();
      c.roundRect(-v.half + 12 * size, y - 22 * size, 175 * size, 44 * size, 22 * size);
      c.fill();
      for (let i = 0; i < 3; i++) badge(c, art, p, -v.half + (40 + i * 57) * size, y, size, i);
      c.restore();
      return;
    }
    const t = p.age - p.won.age;
    if (t < 0.52) return;
    const x = v.half - 142 * size,
      top = -244 * p.level.scale;
    c.save();
    c.translate(x, top);
    c.scale(size, size);
    c.globalAlpha = smooth((t - 0.52) / 0.24);
    c.fillStyle = '#102c3bcf';
    c.beginPath();
    c.roundRect(-124, -107, 248, 240, 28);
    c.fill();
    for (let i = 0; i < 3; i++) badge(c, art, p, 68 * (i - 1), -73, 1.1, i, t - 0.49 - i * 0.14);
    c.save();
    c.scale(1.25, 1.25);
    evidence(c, p);
    c.restore();
    c.restore();
    if (t >= 1.17) {
      if (buttons.hidden) {
        buttons.append(replay, next);
        buttons.hidden = false;
      }
      buttons.style.left = (x + v.half) * v.unit + 'px';
      buttons.style.top = (top + 86 * size - v.top) * v.unit + 'px';
    }
  }
  return { reset, remember, draw };
}
