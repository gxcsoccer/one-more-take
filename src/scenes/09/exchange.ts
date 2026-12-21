import * as T from 'three';
import { canvasTexture } from '../../kit/assets';
import { group, hoop, oval, plaque } from '../../kit/props/workshop';
import { bilingual, lang } from '../../i18n';
import type { Leaf } from '../../sim/grow';
import type { CloseUp } from './take';

export function paperTag(parent: T.Object3D, key: string, width: number, left = false) {
  const { zh, en } = bilingual(key);
  const height = Math.min(3.24, (width * 164) / 450);
  const pixels = Math.round((164 * width) / height);
  const label = (word: string) =>
    canvasTexture(pixels, 164, (k) => {
      k.save();
      if (left) {
        k.translate(pixels, 0);
        k.scale(-1, 1);
      }
      k.fillStyle = '#fff3c5';
      k.strokeStyle = '#975527';
      k.lineWidth = 8;
      k.beginPath();
      k.roundRect(77, 9, pixels - 86, 142, 37);
      k.fill();
      k.stroke();
      k.beginPath();
      k.moveTo(77, 85);
      k.lineTo(14, 125);
      k.stroke();
      k.restore();
      k.fillStyle = '#773807';
      k.font = 'bold 91px system-ui';
      k.textBaseline = 'middle';
      k.textAlign = 'center';
      k.fillText(word, pixels / 2 + (left ? -33 : 33), 82, pixels - 123);
    });

  const labels = { zh: label(zh), en: label(en) };
  const tag = plaque(parent, 0, 0, 0, width, height, labels.zh);
  tag.visible = false;
  return (v: T.Vector3, show: boolean) => {
    tag.visible = show;
    if (!show) return;
    tag.material.map = labels[lang];
    tag.position.copy(v);
    tag.position.x += width * (left ? -0.48 : 0.45);
    tag.position.y += height / 4;
    tag.position.z += 1.36;
  };
}

// The minerals travel on the same sample of the route as their water
// droplet. They are sand-coloured angular grains, distinct from round gold or water.
export function minerals(parent: T.Group) {
  const flecks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xe27b31, toneMapped: false }),
    54
  );
  flecks.frustumCulled = false;
  parent.add(flecks);
  const m = new T.Matrix4();
  return {
    reset() {
      flecks.count = 0;
    },
    carry(v: T.Vector3, index: number, phase: number) {
      for (let j = 0; j < 2 && flecks.count < 54; j++) {
        const a = phase * 0.021 + j * Math.PI + index;
        const size = 0.634 + 0.044 * j;
        m.makeScale(size, 1.14 * size, size).setPosition(
          v.x + Math.cos(a) * 1.51,
          v.y + Math.sin(a) * 1.51,
          v.z + 0.55
        );
        flecks.setMatrixAt(flecks.count++, m);
      }
      flecks.instanceMatrix.needsUpdate = true;
    },
  };
}
export function exchange(parent: T.Group, vein: (l: Leaf, f: number) => T.Vector3) {
  const label = paperTag(parent, 'plant.air', 7.44, true);
  const carbon = paperTag(parent, 'plant.carbon', 14.6, true);
  const air = new T.MeshBasicMaterial({ color: 0xcbf8ff, transparent: true, opacity: 0.97, depthWrite: false });
  const vapour = canvasTexture(128, 256, (k) => {
    const g = k.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#e7fbff00');
    g.addColorStop(0.35, '#f5ffffec');
    g.addColorStop(0.92, '#aeedff');
    g.addColorStop(1, '#aeedff00');
    k.strokeStyle = g;
    k.lineCap = 'round';
    k.shadowColor = '#9fe5ff';
    k.shadowBlur = 15;
    k.beginPath();
    k.moveTo(64, 248);
    k.bezierCurveTo(132, 171, 0, 164, 64, 74);
    k.quadraticCurveTo(88, 39, 66, 4);
    k.lineWidth = 22;
    k.stroke();
  });
  const clusters = Array.from({ length: 3 }, () =>
    Array.from({ length: 3 }, () => {
      const bubble = group(parent);
      hoop(bubble, air, 0, 0, 0, 0.617, 0.083);
      oval(bubble, 0xffffff, -0.137, 0.165, 0.05, 0.105, 0.081, 0.066);
      const mist = plaque(parent, 0, 0, 0, 3.21, 6.25, vapour);
      mist.material.depthWrite = false;
      return { bubble, mist };
    })
  );
  return (c: CloseUp) => {
    const heat = c.heat;
    const first = c.plant.leaves.find((l) => l.lit && l.wet && l.open === 1);
    const mark = vein(first ?? c.plant.leaves[0], 0.93);
    // The label stays in the air beside the leaf, even when a thirsty
    // blade is pointing down over the rim of the pot.
    mark.y = Math.max(20.8, mark.y + 1.6);
    mark.x -= 3.65;
    mark.z += 6;
    const since = c.time - c.firstAir;
    const show = !!first && c.day === 1 && c.firstAir >= 0 && c.photo === undefined;
    label(mark, show && since < 3.5);
    // The air label belongs beside a visible leaf. Keep it outside
    // the opening close-up and start its time when the rail moves.
    const wide = !c.night || c.night.rig > 0;
    const dawn =
      !!c.night &&
      wide &&
      !c.night.afterDark &&
      c.photo === undefined &&
      (c.firstTouch === undefined || c.night.rig < 3.8);
    carbon(mark, dawn || (show && since > 4.2 && since < 9.4));
    for (const [i, leaves] of clusters.entries())
      for (const [j, { bubble, mist }] of leaves.entries()) {
        const l = c.plant.leaves[i];
        const active = wide && !!l && !c.testing && l.open >= 1;
        const loss = heat?.loss(i) ?? 0;
        bubble.visible = active && !c.night?.afterDark && l.lit && l.wet && j < 2 && !heat?.shaded;
        mist.visible = active && loss > 0 && c.photo === undefined;
        if (!bubble.visible && !mist.visible) continue;
        const f = (c.time * (0.31 + 0.37 * loss) + j * 0.37 + i * 0.177) % 1;
        const at = vein(l, 0.63 + j * 0.18);
        if (mist.visible) {
          mist.position.copy(at);
          mist.position.y += 1.88 + f * (3.6 + loss * 2.63);
          mist.position.z += 1.87;
          mist.position.x += -l.side * (1.3 * f + 0.48 * Math.sin(6 * f));
          mist.rotation.z = -l.side * (0.064 + 0.17 * Math.cos(f * 5));
          mist.material.opacity = loss * Math.pow(Math.sin(f * Math.PI), 0.6);
          mist.scale.setScalar(0.83 + f * 0.32);
        }
        if (bubble.visible) {
          const k = 1 - ((c.time * 0.54 + j * 0.47 + i * 0.27) % 1);
          bubble.position.copy(vein(l, 0.82 + 0.1 * j));
          bubble.position.x -= l.side * (7.2 * k + 0.68 * Math.sin(k * Math.PI));
          bubble.position.y += (5.62 + 1.56 * j) * k + 0.17;
          bubble.position.z += 2.91 + 1.33 * k;
          bubble.scale.setScalar((0.88 + 0.21 * j) * Math.min(1, k * 8, (1 - k) * 9));
        }
      }
  };
}
