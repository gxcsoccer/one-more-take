import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { hook, type Stock } from './bathroom';
import { box, brass, group, plaque } from './workshop';

/** A second copy of the recorder from the back of the thermometer,
 * mounted horizontally so the crew can see the time axis together. */
export function recorder(stock: Stock, world: THREE.Group) {
  const root = group(world), housing = stock('probe');
  const bare = !housing.children.length;
  const board = hook(housing, 'Recorder');
  const glass = hook(board, 'Graph', 0, 0, .18);
  if (bare) box(board, brass, 0, 0, 0, 2.18, 9.7, .2, .09);
  root.add(board);
  board.position.set(0, 0, 0);
  board.rotation.set(0, 0, -Math.PI / 2);
  const map = canvasTexture(1120, 242, () => {});
  const ctx = map.image.getContext('2d')!;
  plaque(glass, 0, 0, .014, 9.52, 2.05, map).rotation.z = Math.PI / 2;
  let last = '';
  function paint(samples: number[], selected: number, elapsed: number) {
    const stamp = [samples, selected, Math.floor(elapsed)].join('/');
    if (last === stamp) return;
    last = stamp;
    ctx.fillStyle = '#103537';
    ctx.fillRect(0, 0, 1120, 242);
    ctx.strokeStyle = '#507878';
    ctx.lineWidth = 3;
    const x = (i: number) => 149 + 220 * i;
    const y = (t: number) => 173 - (t - 20) * 4;
    ctx.font = 'bold 44px system-ui,sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x(i), 12);
      ctx.lineTo(x(i), 189);
      ctx.stroke();
      ctx.fillStyle = '#daead5';
      ctx.fillText(i + ' s', x(i), 230);
    }
    for (const n of [20, 35, 50]) {
      ctx.beginPath();
      ctx.moveTo(108, y(n));
      ctx.lineTo(1090, y(n));
      ctx.stroke();
      ctx.fillText(String(n) + '°', 53, y(n) + 13);
    }
    ctx.beginPath();
    samples.forEach((n, i) => ctx.lineTo(x(i), y(n)));
    ctx.strokeStyle = '#ffdd80';
    ctx.lineWidth = 8;
    ctx.stroke();
    samples.forEach((n, i) => {
      const mark = n === selected && samples.indexOf(n) === i;
      ctx.beginPath();
      ctx.arc(x(i), y(n), mark ? 18 : 9, 0, Math.PI * 2);
      ctx.fillStyle = mark ? '#ff6748' : i <= elapsed ? '#fff7d5' : '#ffcf47';
      ctx.fill();
      if (i <= elapsed) {
        ctx.fillStyle = '#fffce3';
        ctx.fillText(String(n), x(i), y(n) - 17);
      }
    });
    map.needsUpdate = true;
  }
  return { root, paint };
}
