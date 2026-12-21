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

// When the crew needs both wings for the refill, leave the result on
// the bench with the other measurements until the child pours again.
export function rainCard(parent: T.Object3D) {
  const stand = group(parent, -17.6, 5.8, 44.1);
  stand.rotation.set(-0.26, 0.11, 0.047);
  box(stand, 0x613620, 0, 0, 0, 21.2, 9.7, 0.71, 0.33);
  const face = new T.Mesh(new T.PlaneGeometry(20.7, 9.17));
  face.position.z = 0.4;
  stand.add(face);
  const paper = document.createElement('canvas');
  paper.width = 610;
  paper.height = 270;
  const map = print(face, paper);
  const p = paper.getContext('2d')!;
  let last = '';
  // Anchor the fingertip to the illustrated brim on the same moving
  // plane as the card, including its tilt and perspective.
  const brim = group(face, (449 / 610 - 0.5) * 20.7, (0.5 - 69 / 270) * 9.17, 0);
  function draw(catchment?: { tank: number; hat: number }) {
    stand.visible = !!catchment;
    if (!catchment) return;
    const { tank, hat } = catchment;
    const key = tank + '/' + hat;
    if (key === last) return;
    last = key;
    p.fillStyle = '#ffebbd';
    p.fillRect(0, 0, 610, 270);
    // Blue rain in the tall square tank and in the upturned navy cap.
    p.fillStyle = '#195a6b';
    p.fillRect(102, 23, 100, 133);
    p.fillStyle = '#5ddaff';
    p.fillRect(111, 31, 82, 116);
    p.fillStyle = '#1a5465';
    for (let i = 0; i < 3; i++) p.fillRect(167, 56 + 32 * i, 28, 6);
    p.fillStyle = '#142e4b';
    p.beginPath();
    p.arc(449, 73, 82, 0, Math.PI);
    p.fill();
    p.fillRect(366, 66, 211, 18);
    p.beginPath();
    p.ellipse(449, 69, 83, 29, 0, 0, 2 * Math.PI);
    p.fill();
    p.fillStyle = '#5ddaff';
    p.beginPath();
    p.ellipse(449, 68, 72, 20, 0, 0, 2 * Math.PI);
    p.fill();
    p.fillStyle = '#c93c22';
    p.fillRect(377, 99, 144, 13);
    p.fillStyle = '#311c13';
    p.font = '900 60px "Arial Rounded MT Bold", Arial, sans-serif';
    p.textAlign = 'center';
    p.fillText(tank + ' mL', 151, 234, 246);
    p.fillText(hat + ' mL', 455, 234, 246);
    p.fillRect(278, 130, 54, 12);
    p.fillRect(299, 109, 12, 54);
    map.needsUpdate = true;
  }
  return { brim, draw };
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
