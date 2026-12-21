import * as T from 'three';
import { box, brass, group, spool } from '../../kit/props/workshop';
import { print } from '../../kit/props/tabletop';
import { v } from './props';

// Hand-painted enamel tabs, all in the same plane as the fitting they name.
export function plate(parent: T.Object3D, at: T.Vector3, w: number, h: number, paper = '#ffebba', ink = '#372014') {
  const frame = group(parent, ...at.toArray());
  box(frame, brass, 0, 0, 0, w + 0.26, h + 0.27, 0.3, 0.12);
  const face = new T.Mesh(new T.PlaneGeometry(w, h));
  face.position.z = 0.17;
  frame.add(face);
  const canvas = document.createElement('canvas');
  const width = (canvas.width = Math.round((124 * w) / h));
  canvas.height = 124;
  const pen = canvas.getContext('2d')!;
  const map = print(face, canvas);
  let was = '';
  function write(line: string) {
    if (line === was) return;
    was = line;
    pen.fillStyle = paper;
    pen.fillRect(0, 0, width, 124);
    pen.fillStyle = ink;
    pen.font = '900 97px "Arial Rounded MT Bold", Arial, "PingFang SC", system-ui, sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(line, width / 2, 68, width - 23);
    map.needsUpdate = true;
  }
  return { frame, write };
}

export function balance(root: T.Object3D) {
  const foot = group(root, -33.54, 0, 16.12);
  spool(foot, 0x114748, 0, 0.62, 0, 5.28, 1.13);
  spool(foot, brass, 0, 1.28, 0, 5.35, 0.32);
  spool(foot, 0x752617, 0, 1.9, 0, 2.1, 1.6);
  const dish = group(foot, 0, 2.4, 0);
  spool(dish, brass, 0, 0, 0, 4.79, 0.84, 1.17);
  spool(dish, 0xf5c880, 0, 0.43, 0, 5.16, 0.09);
  const target = group(dish, 0, 1.3, 0);
  const window = plate(foot, v(0, 1.51, 5.46), 8.35, 3.09, '#122727', '#fff0c9');
  window.frame.rotation.x = -0.31;
  return { foot, dish, target, write: window.write };
}
