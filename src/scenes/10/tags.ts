import { t } from '../../i18n';
import { ease } from '../../sim/body';
import type { Film } from './film';
import type { Places } from './set';

// Preferred positions around the rim. The other ends of the ties follow
// the actual meshes, even when a drop is already crossing the wall.
const homes: Record<string, [number, number]> = {
  saliva: [59, -84],
  lump: [-57, 86],
  muscle: [-77, -78],
  dropper: [-67, -119],
  juice: [42, 74],
  blood: [-112, 68],
  water: [106, -82],
  remains: [-49, -129],
  digested: [0, 112],
};

// Paper luggage tags stay outside the negative. They name a material
// the first time it can actually be seen in this glass.
export function tags(ink: CanvasRenderingContext2D) {
  let meal: Film['food'] | undefined;
  const seen = new Map<string, { time: number; action: number }>();
  return (f: Film, q: Places) => {
    if (meal !== f.food) {
      seen.clear();
      meal = f.food;
    }
    if (!f.play || f.borrowed) return;
    const r = q.radius;
    const u = r / 160;
    const label = (name: string) => {
      const [dx, dy] = homes[name];
      if (!seen.has(name)) seen.set(name, { time: f.time, action: f.actionId });
      const first = seen.get(name)!;
      const age = f.time - first.time;
      const held = name === 'saliva';
      if (held ? first.action !== f.actionId : age > 3.21) return;
      const { x: a, y: b } = q.labels[name];
      const s = Math.max(0.77, u);
      const text = t('cookie.' + name);
      ink.save();
      ink.globalAlpha = ease(age / 0.16) * (held ? 1 : 1 - ease((age - 2.73) / 0.48));
      ink.translate(a, b);
      const w = q.glass.x + dx * u - a,
        h = q.glass.y + dy * u - b;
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
    for (const name of Object.keys(q.labels)) label(name);
  };
}
