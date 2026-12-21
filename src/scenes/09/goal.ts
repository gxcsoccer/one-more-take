import * as T from 'three';
import { canvasTexture } from '../../kit/assets';
import { smooth, tip } from '../../sim/grow';
import type { CloseUp } from './take';

// A chalk registration mark on the viewfinder. Keep the live flower the
// only coloured face. Its own petals wipe the mark as the head rises.
export function portraitMark(frame: T.Group) {
  const map = canvasTexture(320, 320, (k) => {
    k.translate(160, 160);
    k.lineCap = 'round';
    k.lineJoin = 'round';
    const shape = new Path2D();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        q = Math.PI / 12;
      const x = (r: number, t: number) => r * Math.sin(t);
      const y = (r: number, t: number) => -r * Math.cos(t);
      shape.moveTo(x(91, a - q + 0.05), y(91, a - q + 0.05));
      shape.quadraticCurveTo(x(130, a - q + 0.032), y(130, a - q + 0.032), x(144, a), y(144, a));
      shape.quadraticCurveTo(x(130, a + q - 0.032), y(130, a + q - 0.032), x(91, a + q - 0.05), y(91, a + q - 0.05));
    }
    shape.moveTo(75, 0);
    shape.arc(0, 0, 75, 0, Math.PI * 2);
    for (const x of [-29, 29]) {
      shape.moveTo(x, -19);
      shape.lineTo(x, -9);
    }
    shape.moveTo(-21, 19);
    shape.quadraticCurveTo(0, 43, 21, 19);
    k.lineWidth = 19;
    k.strokeStyle = '#321e1190';
    k.stroke(shape);
    k.lineWidth = 10;
    k.strokeStyle = '#fff0ba';
    k.stroke(shape);
  });
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    toneMapped: false,
    depthTest: false,
    depthWrite: false,
  });
  const mark = new T.Mesh(new T.PlaneGeometry(9.46, 9.46), material);
  frame.add(mark);
  return (c: CloseUp) => {
    const gap = tip(c.plant.shoots[0].path).y - c.frame.y;
    const show = smooth((gap - 102) / 30);
    const night = !!c.night?.moonUp && c.pointAt === 'frame';
    mark.visible = (c.day === 1 || night) && c.belowFrame && show > 0;
    mark.scale.set(1 / frame.scale.x, 1 / frame.scale.y, 1);
    mark.position.set(night ? 4.55 / frame.scale.x : 0, night ? 0 : 0.31, 0);
    material.opacity = (c.firstDrag === undefined || c.preview ? 0.98 : 0.75) * show;
    return mark.visible && frame.visible;
  };
}
