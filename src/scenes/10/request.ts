import type { Stage } from '../../kit/stage';
import type { Film } from './film';
import { bit } from './food';
import { type Load, pivot, print, v, node, project } from './props';

// The editor sends a picture, never the address of the organ.
export function request(stage: Stage, load: Load) {
  const brief = pivot(stage.scene, load('brief'), 'Back', v(23.53, 31.75, 20.3));
  const target = node(brief, 'Icon');
  const grains = Array.from({ length: 3 }, () => bit(target, load, 'grain'));
  const paper = document.createElement('canvas');
  paper.width = 690;
  paper.height = 291;
  const ink = paper.getContext('2d')!;
  const map = print(node(brief, 'Caption'), paper);
  function paint() {
    ink.fillStyle = '#fae8ba';
    ink.fillRect(0, 0, 690, 291);
    ink.fillStyle = '#17323a';
    ink.beginPath();
    ink.roundRect(6, 6, 678, 279, 32);
    ink.fill();
    ink.fillStyle = '#6e1528';
    ink.beginPath();
    ink.roundRect(28, 159, 634, 104, 34);
    ink.fill();
    ink.fillStyle = '#c72b29';
    ink.beginPath();
    ink.roundRect(28, 154, 634, 92, 34);
    ink.fill();
    ink.fillStyle = '#fb7564';
    ink.beginPath();
    ink.roundRect(37, 157, 613, 13, 5);
    ink.fill();
    for (let i = 0; i < 4; i++) {
      ink.beginPath();
      ink.ellipse([87, 179, 456, 589][i], 205, 33, 20, ((i % 2) - 0.5) * 1.19, 0, Math.PI * 2);
      ink.fillStyle = '#6f0920';
      ink.fill();
      ink.strokeStyle = '#fa7955';
      ink.lineWidth = 8;
      ink.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = [124, 214, 326, 326, 326, 388][i],
        y = [88, 52, 54, 119, 202, 202][i];
      ink.beginPath();
      ink.arc(x, y, i === 3 ? 17 : 24, 0, Math.PI * 2);
      ink.fillStyle = '#ffca33';
      ink.fill();
      ink.lineWidth = 5;
      ink.strokeStyle = '#fff386';
      ink.stroke();
      ink.beginPath();
      ink.arc(x - 6, y - 6, 8, 0, Math.PI * 2);
      ink.fillStyle = '#fffdec';
      ink.fill();
    }
    ink.strokeStyle = '#fff4ce';
    ink.lineWidth = 14;
    ink.lineCap = 'round';
    ink.lineJoin = 'round';
    ink.beginPath();
    ink.moveTo(385, 52);
    ink.quadraticCurveTo(463, 73, 438, 148);
    ink.lineTo(408, 102);
    ink.moveTo(438, 148);
    ink.lineTo(485, 116);
    ink.stroke();
    map.needsUpdate = true;
  }
  paint();
  function draw(f: Film) {
    brief.visible = f.requested;
    if (!brief.visible) return;
    const t = f.time;
    brief.position.y = 31.8 + 6 * (1 - f.request) + 0.28 * f.wobble('paper') + 0.09 * Math.sin(2.3 * t);
    brief.scale.setScalar(0.94 * f.request);
    brief.rotation.set(-0.08, -0.116, 0.036 + 0.044 * f.wobble('paper'));
    grains.forEach((b, i) => {
      const a = (i * Math.PI * 2) / 3 + 0.22 * t;
      b.position.set(1.22 * Math.cos(a), 1.17 * Math.sin(a), 0.27);
      b.scale.setScalar(0.69 + 0.06 * Math.sin(i + t * 3));
    });
  }
  return { draw, centre: () => project(stage, brief) };
}
