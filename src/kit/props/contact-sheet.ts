import * as THREE from 'three';
import { canvasTexture } from '../assets';
import type { Stage } from '../stage';
import { box, group, oval, plaque } from './workshop';

export interface Print {
  title: string; note: string; photo?: HTMLCanvasElement;
  active?: boolean; correct?: boolean;
}

/** Call sheets clip to the same cord as the developed pictures. All
 * pictures come from the stage canvas, before the next pose is cued. */
export function contactSheet(stage: Stage) {
  const holder = group(stage.scene);
  const gold = new THREE.MeshBasicMaterial({ color: 0xbd8648 });
  const slots = [1, 2, 3].map(n => {
    const board = group(holder);
    const map = canvasTexture(660, 242, () => {});
    plaque(board, 0, 0, 0, 660, 242, map);
    box(board, gold, 0, 167, -.15, 4, 117, 4);
    box(board, gold, 0, 114, .06, 64, 22, 5, 2);
    oval(board, gold, 0, 104, .12, 12, 13, 3);
    let key = '', image: HTMLCanvasElement | undefined;
    const ctx = (map.image as HTMLCanvasElement).getContext('2d')!;
    const label = (text: string, x: number, y: number, size: number, max: number) => {
      ctx.font = '800 ' + size + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y, max);
    };
    function paint(p: Print) {
      const id = [p.title, p.note, p.active, p.correct].join('/');
      if (key === id && image === p.photo) return;
      key = id;
      image = p.photo;
      const edge = p.active ? '#ffce64' : p.correct === false ? '#f48058' : p.correct ? '#74e1b9' : '#af8b55';
      ctx.clearRect(0, 0, 660, 242);
      ctx.fillStyle = p.active ? '#fff1c2' : '#f5e0b4';
      ctx.strokeStyle = edge;
      ctx.lineWidth = p.active ? 16 : 10;
      ctx.beginPath(); ctx.roundRect(8, 9, 644, 224, 17); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#173337';
      if (image) {
        ctx.fillRect(25, 22, 198, 198);
        ctx.drawImage(image, 31, 28, 186, 186);
      } else {
        ctx.beginPath(); ctx.arc(111, 120, 74, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = edge;
        label(String(n), 111, 123, 101, 122);
      }
      const x = image ? 431 : 413;
      ctx.fillStyle = '#322016';
      label(p.title, x, 81, 57, image ? 380 : 419);
      ctx.fillStyle = p.correct === false ? '#a32b17' : '#17605c';
      label((p.correct === undefined ? '' : p.correct ? '✓ ' : '× ') + p.note, x, 160, 52, image ? 383 : 418);
      map.needsUpdate = true;
    }
    return { board, paint };
  });
  return {
    hide() { holder.visible = false; },
    show(prints: Print[]) {
      holder.visible = true;
      const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
      const span = Math.min(w * .296, h * .365), y = .158 * h;
      const width = span * .965, height = width * 242 / 660;
      const z = 46;
      const scale = (stage.frontPoint(width, 0, z).x - stage.frontPoint(0, 0, z).x) / 660;
      return slots.map(({ board, paint }, i) => {
        board.visible = i < prints.length;
        const x = w * .5 + span * (i - (prints.length - 1) / 2);
        if (board.visible) {
          board.position.copy(stage.frontPoint(x, y, z));
          board.scale.setScalar(scale);
          paint(prints[i]);
        }
        return { x, y, width, height };
      });
    },
  };
}
