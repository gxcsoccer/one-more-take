import { t } from '../../i18n';
import { ease } from '../../sim/body';
import type { Film } from './film';
import type { Places } from './set';

// Paper luggage tags stay outside the negative. They name a material
// the first time it can actually be seen in this glass.
export function tags(ink: CanvasRenderingContext2D) {
  let run: Film | undefined;
  const seen = new Map<string, number>();
  return (f: Film, q: Places) => {
    if (run !== f) {
      seen.clear();
      run = f;
    }
    if (!f.play || f.mode === 'plan') return;
    const m = f.food;
    const r = q.radius;
    const u = r / 160;
    const label = (name: string, x: number, y: number, dx: number, dy: number) => {
      if (!seen.has(name)) seen.set(name, f.time);
      const age = f.time - seen.get(name)!;
      if (age > 3.21) return;
      const a = q.glass.x + (x * r) / 9.9;
      const b = q.glass.y - (y * r) / 9.9;
      const s = Math.max(0.77, u);
      const text = t('cookie.' + name);
      ink.save();
      ink.globalAlpha = ease(age / 0.16) * (1 - ease((age - 2.73) / 0.48));
      ink.translate(a, b);
      const w = dx * u,
        h = dy * u;
      ink.beginPath();
      ink.moveTo(0, 0);
      ink.lineTo(w, h);
      ink.strokeStyle = '#50361c';
      ink.lineWidth = 4 * s;
      ink.stroke();
      ink.strokeStyle = '#f9df9a';
      ink.lineWidth = 1.7 * s;
      ink.stroke();
      ink.beginPath();
      ink.arc(0, 0, 3.7 * s, 0, 2 * Math.PI);
      ink.fillStyle = '#ffe1a3';
      ink.fill();
      ink.translate(w, h);
      ink.rotate(-0.074 + 0.21 * Math.sin(age * 6.3) * Math.exp(-age * 2.7));
      ink.scale(s, s);
      ink.font = 'bold 21px system-ui, sans-serif';
      const half = ink.measureText(text).width * 0.5 + 15;
      ink.shadowOffsetY = 3;
      ink.shadowBlur = 4;
      ink.shadowColor = '#100b08ad';
      ink.fillStyle = '#ffefc6';
      ink.strokeStyle = '#854922';
      ink.lineWidth = 1.4;
      ink.beginPath();
      ink.roundRect(-half, -18, half * 2, 36, 5);
      ink.fill();
      ink.stroke();
      ink.shadowColor = 'transparent';
      ink.textAlign = 'center';
      ink.textBaseline = 'middle';
      ink.fillStyle = '#412820';
      ink.fillText(text, 0, 0);
      ink.restore();
    };
    if (f.lens === 'mouth' && m.part === 'mouth' && m.mouth.wet > 0.18 && !m.swallowingNow) {
      label('saliva', 1.61, 0.57, 44, -75);
      if (m.ready) label('lump', -0.74, -0.24, -48, 80);
    }
    if (f.lens === 'gullet' && m.part === 'gullet') label('lump', 0, 4.267 - 8.424 * m.inGlass, 74, -37);
    if (f.lens === 'stomach' && m.part === 'stomach') label('juice', 4.33, 3.56, -53, -40);
    if (f.lens === 'small' || f.lens === 'large') label('blood', 1.51, -3.92, -31, 56);
    if (f.lens === 'small' && m.part === 'small' && m.split > 0.74) {
      const d = m.transit(m.small.particles[0]);
      label('water', -2.34 - 0.73 * d, 5.19 - 8.79 * ease(d), -35, -40);
    }
    if (f.lens === 'large' && m.part === 'large' && !m.ended) {
      label('water', -4.74 + 7.71 * m.fraction, 3.1, 41, -54);
      if (f.wave === 2 && !m.movingDrop && m.left && m.back < 0.01) {
        ink.save();
        ink.textAlign = 'center';
        ink.fillStyle = '#fff3bf';
        ink.strokeStyle = '#46221a';
        ink.lineWidth = Math.max(2, 4 * u);
        for (let i = 0; i < 3; i++) {
          const d = (f.time * 0.45 + i / 3) % 1;
          ink.globalAlpha = Math.sin(d * Math.PI);
          ink.font = 'bold ' + Math.max(15, (18 + 14 * d) * u) + 'px Georgia, serif';
          const x = q.glass.x + (82 + 19 * Math.sin(4 * d)) * u;
          const y = q.glass.y - (8 + 81 * d) * u;
          ink.strokeText('Z', x, y);
          ink.fillText('Z', x, y);
        }
        ink.restore();
      }
    }
  };
}
