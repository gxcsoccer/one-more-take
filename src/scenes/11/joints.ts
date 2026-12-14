import * as T from 'three';
import { atRest, choices, grip, halfTube, pins, pipes, socket, tether, vertical,
  type Board, type Pin, type Point, type Site } from './model';
import { ball, bolt, brass, cream, disc, group, ink, lamp, mint, navy, panel, place, red, ring } from './toys';

export type Drag = { index: number; at: Point; target: Site | null };
export function dressing(b: Board, edit: boolean, selected: number, drag: Drag | null, pulse: number) {
  const items = b.parts.map((part, i) => {
    const dragging = !!drag && drag.index === i;
    const site = dragging ? drag.target : part.site;
    const pos = site ? atRest(b, site) : dragging ? drag.at : grip(b, part);
    return { site, pos, dragging };
  });
  return { edit, selected, pulse, hover: drag?.target, item: (i: number) => items[i] };
}
export type Dressing = ReturnType<typeof dressing>;

const edge = lamp(0xffe9a7), aqua = lamp(0x72fadd);

function direction(site: Site | null) {
  return site === 'armBack' ? Math.PI : site === 'leg' ? -Math.PI / 2 :
    site && vertical(site) ? Math.PI / 2 : 0;
}

function bridge(parent: T.Group, link: Site) {
  const muscle = pins.includes(link as Pin);
  const root = group(parent);
  const opening = group(root);
  if (link === 'shin') {
    panel(opening, navy, 0, 0, 0, 93, 38, 18);
    for (const x of [-29, 29]) for (const side of [-1, 1]) ball(opening, mint, x, side * 6, 6, 10);
    panel(opening, mint, 0, 0, 5, 61, 15, 7);
    for (const x of [-15, 0, 15]) panel(opening, navy, x, 0, 9, 7, 4, 2, 2, 1);
  } else if (!muscle) {
    panel(opening, navy, 0, 0, 1, 84, 38, 19);
    for (const x of [-17, 15]) panel(opening, edge, x, 0, 9, 6, 4, 2, 2, 1);
    for (const i of [-1, 1])
      panel(opening, edge, -1, i * 5, 9, 15, 5, 2, 1, 1).rotation.z = i * 0.73;
    for (const x of [-halfTube, halfTube]) {
      disc(opening, ink, x, 0, 6, 14);
      ring(opening, brass, x, 0, 10, 12, 3.5);
    }
  } else {
    disc(opening, ink, 0, 0, 1, 22);
    ring(opening, brass, 0, 0, 5, 19, 4);
    ring(opening, edge, 0, 0, 7, 12, 1.6);
    ball(opening, navy, 0, 0, 3, 10);
  }
  const glowing = group(root);
  for (const x of muscle ? [0] : [-halfTube, halfTube]) ring(glowing, aqua, x, 0, 15, muscle ? 26 : 19, 3);
  root.rotation.z = direction(link);
  return (b: Board, dress: Dressing, occupied: Set<Site>) => {
    const present = link === 'shin' ? b.parts.some(q => q.kind === 'bone') :
      ((muscle ? b.pins : b.gaps) as Site[]).includes(link);
    const focus = dress.selected >= 0 ? b.parts[dress.selected] : null;
    const target = dress.hover === link;
    root.visible = present && (link !== 'stomach' || dress.edit) && !occupied.has(link) && ((!muscle && link !== 'shin') || dress.edit);
    if (!root.visible) return;
    place(root, atRest(b, link), link === 'shin' ? 59 : 30);
    glowing.visible = dress.edit && (target || (!!focus && choices(b, focus).includes(link)));
    opening.scale.setScalar(target ? 1.12 : 1);
  };
}

function tube(parent: T.Group) {
  const root = group(parent);
  panel(root, 0x832542, 0, 0, 0, 92, 27, 13);
  panel(root, red, 0, 0, 5, 90, 20, 9, 2, 4);
  panel(root, 0xff907b, 0, -4, 12, 69, 5, 2, 1, 1);
  for (const i of [-1, 1])
    panel(root, edge, 0, 3.7 * i, 18, 13, 4.3, 2, 1, 0.6).rotation.z = i * 0.68;
  for (const x of [-halfTube, halfTube]) {
    panel(root, 0xab5823, x, 0, 4, 15, 33, 7, 3, 3);
    panel(root, brass, x, 0, 10, 12, 28, 6, 3, 3);
  }
  return root;
}

function gripKnob(parent: T.Group) {
  const knob = group(parent);
  const rays = group(knob);
  for (let n = 0; n < 8; n++) {
    const at = group(rays);
    at.rotation.z = n * Math.PI / 4;
    panel(at, aqua, 0, -37, 2, 4, 12, 2, 1, 1);
  }
  const line = ring(knob, edge, 0, 0, 1, 27, 2.5);
  disc(knob, ink, 0, 0, -4, 23);
  disc(knob, brass, 0, 0, 1, 21);
  disc(knob, 0xffcf48, 0, 0, 3, 17);
  for (const x of [-7, 0, 7]) panel(knob, 0x814127, x, 0, 6, 3.6, 15, 2, 1, 1);
  return (show: boolean, at: Point, pulse: number, selected: boolean) => {
    knob.visible = show;
    if (!show) return;
    place(knob, at, 124);
    rays.visible = pulse > 0.3;
    knob.position.y += 11 * pulse;
    knob.scale.setScalar(1 + 0.27 * pulse + (selected ? 0.12 : 0));
    line.scale.setScalar(1 + 0.22 * pulse);
    knob.rotation.z = Math.sin(pulse * Math.PI) * 0.24;
    line.material = selected || pulse > 0.4 ? aqua : edge;
  };
}

function rack(parent: T.Group) {
  const tray = group(parent);
  panel(tray, navy, 0, 0, -18, 145, 86, 25);
  panel(tray, mint, 0, 0, -11, 139, 79, 22);
  panel(tray, ink, 0, 0, -4, 128, 67, 20);
  for (const x of [-55, 55]) bolt(tray, x, 0, 4, 4);
  return tray;
}

export function joints(parent: T.Group) {
  const bone = group(parent);
  panel(bone, cream, 0, 0, 0, 72, 20, 9);
  for (const x of [-35, 35]) for (const y of [-8, 8]) ball(bone, cream, x, y, 3, 14, 13, 8);
  const boxes = Array.from({ length: 6 }, () => ({
    tray: rack(parent), knob: gripKnob(parent), pipe: tube(parent),
  }));
  const gaps = [...pins, ...pipes, 'shin' as const].map(at => bridge(parent, at));
  return (b: Board, dress: Dressing) => {
    bone.visible = false;
    const occupied = new Set<Site>();
    for (const [i, { tray, knob, pipe }] of boxes.entries()) {
      const part = b.parts[i];
      if (!part) {
        pipe.visible = tray.visible = false;
        knob(false, socket('arm'), 0, false);
        continue;
      }
      const { dragging, site, pos } = dress.item(i);
      if (site) occupied.add(site);
      const isTube = part.kind === 'tube';
      tray.visible = dress.edit && !part.site && !tether(b, part);
      if (tray.visible) tray.position.set(part.rack.x - (part.kind === 'muscle' ? 35 : 0), -part.rack.y, 0);
      if (part.kind === 'bone' && dress.edit && !site) {
        bone.visible = true;
        place(bone, pos, dragging ? 92 : 36);
      }
      pipe.visible = isTube && (dress.edit || !!site);
      if (pipe.visible) {
        place(pipe, pos, dragging ? 92 : 36);
        pipe.rotation.z = direction(site);
      }
      knob(dress.edit && !part.fixed, pos, site ? 0 : dress.pulse, dress.selected === i || dragging);
    }
    for (const gap of gaps) gap(b, dress, occupied);
  };
}
