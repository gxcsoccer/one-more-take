import { challenge } from '../../kit/challenge';
import { questions, picture } from './challenge';
import { worldBook } from '../../kit/world';
import type { Lab, Stars } from '../../sim/elements/lab';
import { arc, tau, type Brush, type Art } from './art';
import { ease, type View } from './bench';

interface Run {
  seconds: number;
  used: number[];
  runs: number[][];
  stars: Stars;
}
export function parseRun(raw: unknown): Run | null {
  const r = raw as Run;
  if (
    !r ||
    !Number.isFinite(r.seconds) ||
    r.seconds <= 0 ||
    !Array.isArray(r.used) ||
    !r.used.every(Number.isInteger)
  )
    return null;
  if (
    !Array.isArray(r.runs) ||
    r.runs.length !== 2 ||
    r.runs.some((a) => !Array.isArray(a) || a.length > 180 || !a.every(Number.isFinite))
  )
    return null;
  if (!Array.isArray(r.stars) || r.stars.length !== 3 || !r.stars[0] || r.stars.some((s) => typeof s !== 'boolean'))
    return null;
  return r;
}

function symbols(c: Brush, art: Art, i: number, p: Lab) {
  c.save();
  c.strokeStyle = '#fff1c1';
  c.lineWidth = 2;
  c.lineCap = 'round';
  const id = i === 0 ? p.level.goalIcon : p.level.bonusIcon;
  if (i < 2 && id !== 'both') {
    const a = art.assets[id];
    const scale = 31 / Math.max(a.w, a.h);
    if (id === 'key') c.rotate(-0.53);
    if (id === 'probe') c.rotate(0.55);
    art.draw(c, id, (a.ax - a.w / 2) * scale, (a.ay - a.h / 2) * scale, scale);
  } else if (i === 1) {
    c.rotate(-0.27);
    for (let j = 0; j < 2; j++) {
      c.beginPath();
      c.roundRect(-12, j * 8 - 6, 24, 5, 2);
      c.lineWidth = 1.4;
      c.strokeStyle = p.tried.has(j) ? (j ? '#75edff' : '#ffe490') : '#c2d5de';
      if (p.tried.has(j)) {
        c.fillStyle = j ? '#6ee5fb' : '#ffdc80';
        c.fill();
      }
      c.stroke();
    }
  } else {
    arc(c, 0, 0, 10, '#fff1c1', 2);
    c.beginPath();
    c.moveTo(0, -6);
    c.lineTo(0, 0);
    c.lineTo(5, 2);
    c.stroke();
  }
  c.restore();
}

export function controls(art: Art, world: 'heat' | 'matter', count: number, choose: (id: number) => void) {
  const book = worldBook<Run>(world, count, parseRun);
  const ask = challenge(world, questions[world], picture);
  let current = 0;
  const nav = document.createElement('nav');
  const tabs = Array.from({ length: count }, (_, i) => {
    const el = document.createElement('button');
    el.textContent = String(i + 1);
    el.onclick = () => choose(i + 1);
    nav.append(el);
    return el;
  });
  const next = document.createElement('button');
  next.id = 'next';
  next.hidden = true;
  next.setAttribute('aria-label', 'Next');
  next.innerHTML =
    '<svg viewBox="0 0 76 76"><circle cx="38" cy="39" r="31" fill="#224b47"/><circle cx="38" cy="36" r="31" fill="#ffdb70"/><path stroke="#235755" stroke-width="6" stroke-linecap="round" fill="none" d="M22 36H53M40 23L53 36L40 49"/></svg>';
  next.onclick = () => (current === count ? ask() : choose(current + 1));
  function select(id: number) {
    current = id;
    tabs.forEach((b, i) => {
      if (i + 1 === id) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
      const stars = document.createElement('span');
      for (let n = 0; n < (book.get(i + 1)?.best ?? 0); n++) stars.append(art.images['star-full'].cloneNode());
      b.querySelector('span')?.remove();
      b.append(stars);
    });
  }
  const replay = document.createElement('button');
  replay.id = 'again';
  replay.setAttribute('aria-label', 'Replay');
  replay.append(art.images.replay.cloneNode());
  replay.onclick = () => choose(current);
  document.body.append(nav, replay, next);
  function remember(p: Lab) {
    const stars = p.won!.stars;
    book.save(p.level.id, stars.filter(Boolean).length, {
      stars,
      seconds: p.elapsed,
      used: [...p.tried],
      runs: p.runs.map((v) => v.slice()),
    });
    select(p.level.id);
  }
  function draw(c: Brush, p: Lab, v: View) {
    const t = p.won ? p.age - p.won.at : 0;
    const end = t > 0.65;
    const stars = p.won?.stars ?? p.stars();
    c.save();
    const x = 1024 + v.left / v.scale - 144;
    const resultY = p.level.resultY ?? 557;
    c.translate(end ? x : 139 - v.left / v.scale, end ? resultY : 43);
    const size = end ? 1.035 : 1;
    c.scale(size, size);
    if (end) {
      c.beginPath();
      c.roundRect(-121, -42, 242, 157, 28);
      c.fillStyle = '#0e2638e0';
      c.fill();
      c.strokeStyle = '#ffdc9444';
      c.lineWidth = 1;
      c.stroke();
    }
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(76 * (i - 1), 0);
      c.translate(-20, 0);
      c.globalAlpha = i !== 2 || stars[i] ? 1 : 0.32;
      symbols(c, art, i, p);
      c.globalAlpha = 1;
      const time = end ? ease((t - 0.76 - 0.22 * i) / 0.25) : 1;
      const on = end && stars[i];
      art.draw(c, 'star-empty', 33, 0, 0.75);
      if (on) art.draw(c, 'star-full', 33, 0, 0.86 * (time + 0.31 * Math.sin((tau * time) / 2)));
      c.restore();
    }
    c.restore();
    replay.classList.toggle('end', end);
    next.hidden = !end;
    next.setAttribute('aria-label', current === count ? 'Challenge' : 'Next');
    if (end) {
      const offset = 42;
      replay.style.left = ((v.left + (x - offset) * v.scale) / v.width) * 100 + '%';
      next.style.left = ((v.left + (x + offset) * v.scale) / v.width) * 100 + '%';
      next.style.top = replay.style.top = ((v.top + (resultY + 71) * v.scale) / v.height) * 100 + '%';
    } else if (replay.style.top) {
      replay.style.top = '';
      replay.style.left = '';
    }
  }
  return { remember, draw, select };
}
