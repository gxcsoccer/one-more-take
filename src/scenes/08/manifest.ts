import { t } from '../../i18n';
import { plate } from './signs';
import * as T from 'three';
import { box, brass, group, oval } from '../../kit/props/workshop';
import { canvasTexture } from '../../kit/assets';
import type { Stage } from '../../kit/stage';
import type { Loading, Sample } from './load';
import type { Lorry } from './van';
import { lettering, pos, v, world, type Hang } from './props';
import { smooth } from './load';
import { limit, rainML } from '../../sim/van/units';
import { bays, labels, letter, type Ticket } from './tickets';

function logbook(root: T.Object3D, hang: Hang, notes: Sample[]) {
  const tab = hang(root, 'slip', 'Pin', v(29.32, 4.09, 32.07));
  tab.scale.setScalar(1.46);
  tab.rotation.set(-0.52, -0.19, 0);
  lettering(tab, 'Print', 'mL | g');
  const leaf = group(root, 3.8, 18.9, 57);
  leaf.rotation.x = -0.27;
  box(leaf, 0x80341a, 0, 0, 0, 31.08, 18, 0.83, 0.78);
  box(leaf, brass, 0, 8.83, 0, 13, 1.87, 1.42, 0.42);
  const map = canvasTexture(1180, 680, (k) => {
    k.fillStyle = '#fff0cf';
    k.fillRect(0, 0, 1180, 680);
    k.textBaseline = 'middle';
    k.textAlign = 'center';
    k.lineWidth = 8;
    k.strokeStyle = '#c89959';
    k.strokeRect(32, 36, 1116, 609);
    k.fillStyle = '#89331e';
    k.font = '900 103px Arial';
    k.fillText('mL', 400, 147);
    k.fillText('g', 900, 147);
    k.beginPath();
    k.moveTo(655, 36);
    k.lineTo(655, 645);
    k.moveTo(32, 234);
    k.lineTo(1148, 234);
    k.stroke();
    notes.forEach(({ ml, grams }, i) => {
      const y = 342 + 186 * i;
      k.fillStyle = '#337467';
      k.strokeStyle = '#174943';
      k.lineWidth = 6;
      k.fillRect(88, y + 58 - ml * 0.3, 128, ml * 0.3);
      k.strokeRect(88, y + 58 - ml * 0.3, 128, ml * 0.3);
      k.fillStyle = '#35201c';
      k.font = '900 120px Arial';
      k.fillText(String(ml), 400, y);
      k.fillText(String(grams), 900, y);
    });
  });
  const sheet = new T.Mesh(new T.PlaneGeometry(30.2, 17.1), new T.MeshBasicMaterial({ map, toneMapped: false }));
  sheet.position.z = 0.48;
  leaf.add(sheet);
  return { tab, leaf };
}

// The silhouette and the stencil stay with the ticket when it is
// carried. Two equal-size boot stamps can hide different masses.
function stencil(paper: T.Group, key: Ticket) {
  const { ink, state, name } = labels[key];
  const type = plate(paper, v(1.74, -5.35, 0.74), 9.94, 2.24, ink, '#fff0cf');
  const title = plate(paper, v(0, -7.57, 0.75), 13.36, 2.08, ink, '#fff0cf');
  const stamp = group(paper, -5.05, -5.38, 0.75);
  box(stamp, 0xffeac3, 0, 0, 0, 3.12, 2.27, 0.27, 0.12);
  if (key === 'heel' || key === 'copperBoot') {
    const paint = key === 'heel' ? 0xa51e18 : 0x80411a;
    box(stamp, paint, -0.57, 0, 0.24, 1.09, 1.88, 0.19, 0.1);
    box(stamp, paint, 0, -0.56, 0.24, 2.24, 0.77, 0.2, 0.17);
  } else if (key === 'rain') {
    oval(stamp, 0x085180, 0, -0.23, 0.22, 0.75, 0.63, 0.16);
    const tip = new T.Mesh(new T.ConeGeometry(0.7, 1.13, 16), new T.MeshStandardMaterial({ color: 0x085180 }));
    tip.position.set(0, 0.43, 0.24);
    stamp.add(tip);
  } else {
    box(stamp, 0x17675e, 0, 0, 0.25, 2.22, 1.54, 0.22, 0.11);
    oval(stamp, 0xd12d21, 0.85, 0.47, 0.39, 0.41, 0.4, 0.18);
  }
  return () => {
    type.write(t(state));
    title.write(t(name));
  };
}

export function manifest(root: T.Object3D, stage: Stage, hang: Hang, l: Lorry, c: Loading, notes: Sample[]) {
  if (!c.planning) return;
  const board = group(root);
  const log = logbook(board, hang, notes);
  const call = plate(board, v(-8.65, 32.54, 0), 27.32, 3.72, '#133d39', '#fff1cf');
  const fault = plate(root, v(0, 32.54, 0), 33.58, 4.24, '#891f17', '#fff1cf');
  const signs = bays.map((bay, i) => {
    const fitting = [l.tanks[0].tank, l.tanks[1].tank, l.slot][i];
    const tile = hang(fitting, 'letter', 'Pin', pos(fitting, 'Letter'));
    if (i === 2) tile.rotation.z = Math.PI;
    lettering(tile, 'Print', letter(bay));
    return tile;
  });
  function slip(key: Ticket) {
    const i = c.booking.order.indexOf(key);
    const x = [-14.14, -3.08, 7.98, 19.04][i];
    const rest = v(x, 3.59, 42.83);
    const paper = hang(board, 'ticket', 'Centre', rest);
    const badge = hang(board, 'letter', 'Pin', v(x, 7.691, 39.18));
    badge.scale.setScalar(0.878);
    badge.rotation.x = -0.391;
    const print = lettering(badge, 'Print', '');
    const { g, ml } = labels[key];
    lettering(paper, 'Mass', g + ' g');
    lettering(paper, 'Volume', ml + ' mL');
    const tag = stencil(paper, key);
    return {
      paper,
      update() {
        tag();
        const to = c.booking.slips[key],
          g = c.grip;
        const held = g?.role === key && g.displaced;
        const up = held || c.booking.picked === key;
        badge.visible = !!to && !held;
        if (to) print(letter(to));
        const fault = c.booking.fault === key && !up;
        const age = c.clock - c.booking.returned;
        const shake = fault ? Math.sin(age * 26) * (1 - smooth((age - 1.48) / 1.2)) : 0;
        paper.position.copy(rest);
        paper.rotation.z = fault ? -0.18 + shake * 0.08 : 0;
        badge.rotation.z = fault ? 0.17 + shake * 0.39 : 0;
        badge.position.x = x + shake * 0.68;
        if (fault) paper.position.y += 0.67;
        paper.rotation.x = up ? -0.31 : -0.895;
        if (held) {
          paper.position.copy(stage.frontPoint(g.from.x + g.at.x - g.start.x, g.from.y + g.at.y - g.start.y, 52));
        } else if (up) paper.position.y += 1.01;
        paper.scale.set(0.74, 0.804, 0.97).multiplyScalar(up ? 1.045 : 1);
      },
    };
  }
  const wind = slip('wind'),
    heel = slip('heel'),
    copperBoot = slip('copperBoot'),
    rain = slip('rain');
  return {
    wind: wind.paper,
    heel: heel.paper,
    copperBoot: copperBoot.paper,
    rain: rain.paper,
    notes: log.tab,
    signs,
    draw() {
      const bad = c.run?.fault;
      const bay = bad && c.booking.slips[bad];
      fault.frame.visible = !!bay && !!c.run?.holding && !c.shooting && c.gate < 0.25;
      if (fault.frame.visible && bay) {
        const i = bays.indexOf(bay);
        const result =
          bad === 'rain'
            ? rainML + ' mL > ' + c.tanks[bay === 'tall' ? 0 : 1].capacity + ' mL'
            : bay === 'slot'
              ? c.payload + ' g > ' + limit + ' g'
              : t('van.plan.jam');
        fault.write(t(labels[bad!].name) + '  ·  ' + result);
        fault.frame.position.x = Math.min(-2.4, Math.max(-24.39, world(signs[i]).x));
        fault.frame.rotation.z = 0.034 * Math.sin(c.time * 12);
      }
      const shown = !c.run && !c.shooting;
      board.visible = shown;
      for (const sign of signs) sign.visible = shown;
      if (!shown) return;
      log.leaf.visible = c.booking.notes;
      call.write(t('van.plan.what') + '   ' + Object.keys(c.booking.slips).length + ' / 3');
      for (const item of [wind, heel, rain, copperBoot]) item.update();
    },
  };
}
