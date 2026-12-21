import * as T from 'three';
import { block, brass, cast, attach } from './brass';
import { v } from './props';
import { t, lang } from '../../i18n';
import { readings } from './trial';

// Printed on the stand so the table survives a photograph or a resize.
export function plaque(parent: T.Group, at: T.Vector3, width: number, height: number) {
  const panel = attach(parent, new T.Group(), at.x, at.y, at.z);
  panel.rotation.x = -0.24;
  const trim = brass(0xf8cd72, 0x6d390b);
  const surround = brass(0x3e2630, 0x201218);
  block(panel, surround, v(), width + 1.13, height + 1.03, 0.77, 0.38);
  block(panel, trim, v(0, 0, 0.42), width + 0.66, height + 0.52, 0.18, 0.08);
  const canvas = document.createElement('canvas');
  const w = (canvas.width = 1024),
    h = (canvas.height = Math.round((1024 * height) / width));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const ctx = canvas.getContext('2d')!;
  const page = cast(
    panel,
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
    0,
    0,
    0.55
  );
  page.castShadow = false;
  const paint = () => {
    ctx.fillStyle = '#102b34';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe8ba';
  };
  let seen = '';
  return {
    panel,
    label(value: string, ink = '#ffe8ba') {
      if (value + ink === seen) return;
      seen = value + ink;
      paint();
      ctx.fillStyle = ink;
      ctx.font = '850 ' + Math.round(h * 0.74) + 'px ui-rounded,system-ui,sans-serif';
      ctx.fillText(value, w / 2, h * 0.54, w * 0.94);
      map.needsUpdate = true;
    },
    table(row: number) {
      if (seen === lang + row) return;
      seen = lang + row;
      paint();
      const data = [['time', 'degrees', 'water'].map((key) => t('hat.press.' + key)), ...readings()];
      for (const [i, values] of data.entries()) {
        if (i === row) {
          ctx.fillStyle = '#205763';
          ctx.fillRect(0, (i * h) / 3, w, h / 3);
        }
        ctx.fillStyle = i ? '#ffefd3' : '#ffca73';
        ctx.font = '800 ' + Math.floor(h * (i ? 0.186 : 0.15)) + 'px ui-rounded,system-ui,sans-serif';
        values.forEach((v, j) => ctx.fillText(v, ((j + 0.5) * w) / 3, ((i + 0.53) * h) / 3, w * 0.302));
      }
      for (const i of [1, 2]) {
        ctx.fillStyle = '#829b88';
        ctx.fillRect((w * i) / 3, 0, 3, h);
        ctx.fillRect(0, (h * i) / 3, w, 3);
      }
      map.needsUpdate = true;
    },
  };
}
