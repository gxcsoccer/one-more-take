import { worldBook } from '../../kit/world';
import { type Bridge, type Stars } from '../../sim/elements/bridge';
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

function symbols(c: Brush, art: Art, i: number, p: Bridge) {
  c.save();
  c.strokeStyle = '#fff1c1';
  c.lineWidth = 2;
  c.lineCap = 'round';
  if (i === 0) {
    c.rotate(-0.53);
    art.draw(c, 'key', 0, 0, 0.218);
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

export function controls(art: Art, reset: () => void) {
  const book = worldBook<Run>('heat', 8, parseRun);
  const replay = document.createElement('button');
  replay.id = 'again';
  replay.setAttribute('aria-label', 'Replay');
  replay.append(art.images.replay.cloneNode());
  replay.onclick = reset;
  document.body.append(replay);
  function remember(p: Bridge) {
    const stars = p.won!.stars;
    book.save(p.level.id, stars.filter(Boolean).length, {
      stars,
      seconds: p.elapsed,
      used: [...p.tried],
      runs: p.runs.map((v) => v.slice()),
    });
  }
  function draw(c: Brush, p: Bridge, v: View) {
    const t = p.won ? p.age - p.won.at : 0;
    const end = t > 0.65;
    const stars = p.won?.stars ?? p.stars();
    c.save();
    const x = 1024 + v.left / v.scale - 144;
    c.translate(end ? x : 139 - v.left / v.scale, end ? 557 : 43);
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
      const on = (end || i === 1) && stars[i];
      art.draw(c, 'star-empty', 33, 0, 0.75);
      if (on) art.draw(c, 'star-full', 33, 0, 0.86 * (time + 0.31 * Math.sin((tau * time) / 2)));
      c.restore();
    }
    c.restore();
    replay.classList.toggle('end', end);
    if (end) {
      replay.style.left = ((v.left + x * v.scale) / v.width) * 100 + '%';
      replay.style.top = ((v.top + 628 * v.scale) / v.height) * 100 + '%';
    } else if (replay.style.top) {
      replay.style.top = '';
      replay.style.left = '';
    }
  }
  return { remember, draw };
}
