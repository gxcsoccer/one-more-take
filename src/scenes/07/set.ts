import * as THREE from 'three';
import { meshes } from '../../kit/assets';
import { rollBlind } from '../../kit/props/mailBlind';
import { Clapper } from '../../kit/props/clapper';
import { lettering, postOffice, type Stock } from '../../kit/props/postOffice';
import { envelope } from '../../kit/props/postman';
import { hook, mount, point } from '../../kit/props/rig';
import { fishTank } from '../../kit/props/tank';
import { contactShadow } from '../../kit/props/track';
import { box, brass, group, oval, put } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { grams, type Key } from '../../sim/mail';
import { word } from './hud';
import { route, type Take } from './rules';
import { high, type Frame } from './direction';

export const view = (aspect: number) => ({
  pos: { x: 4, y: 6.5, z: 99.5 }, centreY: 25.717,
  width: Math.max(83.2, 62.4 * aspect), height: Math.max(62.4, 83.2 / aspect),
});
export function screen(stage: Stage, part: THREE.Object3D) {
  const { x, y, z } = point(part);
  return stage.toClient(x, y, z);
}

function keyboard(room: THREE.Group, stock: Stock) {
  const desk = put(room, stock('control'), 3.763143, 0, 15.331);
  contactShadow(desk, 52, 22, 4);
  const volume = lettering(desk, 'Millilitres', 10.59, 3.186);
  const key = (name: Key, seat: string) => {
    const prop = mount(hook(desk, seat), stock('key-' + name), 'Socket');
    const plunger = hook(prop, 'Plunger');
    return { name, press: hook(prop, 'Press'), write: lettering(prop, 'Legend', 5.02, 2.34), plunger };
  };
  const keys = [key('in', 'InSeat'), key('out', 'OutSeat')];
  return {
    desk, keys,
    set(f: Frame) {
      volume(f.ml + ' ' + word('ml'));
      for (const k of keys) {
        k.write(word(k.name));
        k.plunger.position.z = f.key === k.name ? -1.52 * f.depth : 0;
      }
    },
  };
}

export function supply(room: THREE.Group, stock: Stock) {
  const scale = put(room, stock('scale'), -29.921897, 0, 1.2);
  contactShadow(scale, 23, 21, 0);
  const can = mount(hook(scale, 'Pan', 0, 18.923), stock('can'), 'Foot');
  const mass = lettering(scale, 'Grams', 11.498, 3.031);
  const pip = group(can, 0, 8.41, 3.85);
  box(pip, brass, 0, 0, 0, 7.8, 2.15, .52, .24);
  box(pip, 0x09202b, 0, 0, .18, 7.5, 1.86, .44, .19);
  const bright = new THREE.MeshBasicMaterial({ color: 0x9dfff7, toneMapped: false });
  const dim = new THREE.MeshStandardMaterial({ color: 0x143743 });
  const beads = [0, 1, 2, 3].map(i => {
    const x = (i - 1.5) * 1.78;
    oval(pip, brass, x, 0, .42, .78, .78, .19);
    return oval(pip, bright, x, 0, .48, .65, .65, .21);
  });
  const stop = group(scale, -.45, 11.51, 6.62);
  box(stop, brass, 0, 0, 0, 11.4, 2.62, .24, .11);
  box(stop, 0x0a2022, 0, 0, .12, 11.1, 2.38, .12);
  const mark = lettering(group(stop, 0, 0, .21), 'Limit', 10.58, 2);
  return {
    can, scale,
    set(puffs: number, testing = false, weighing = true, extra = 0) {
      pip.visible = stop.visible = !testing;
      mark('○  ' + grams(0).toFixed(1) + ' ' + word('grams'));
      mass(weighing ? (grams(puffs) + extra).toFixed(1) + ' ' + word('grams') : '···');
      beads.forEach((bead, i) => { bead.material = i < puffs ? bright : dim; });
    },
  };
}

/** Keep the hose clipped to the rim while the last bend follows the inlet.
 * The meshes use interleaved positions. Give this hose its own morph. */
function airLine(hose: THREE.Group) {
  const end = hook(hose, 'ToBell'), y = end.position.y;
  const loop = meshes(hook(hose, 'Loop'));
  for (const m of loop) {
    const g = m.geometry = m.geometry.clone();
    const p = g.getAttribute('position'), deltas = new Float32Array(3 * p.count);
    for (let i = 0; i < p.count; i++) {
      const arm = THREE.MathUtils.smoothstep(p.getX(i), -14.9, -7.4);
      deltas[3 * i + 1] = high * arm * (1 - .032 * Math.max(0, p.getY(i) - 36.3));
    }
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [new THREE.BufferAttribute(deltas, 3)];
    m.updateMorphTargets();
  }
  return (rise: number) => {
    end.position.y = y + rise;
    for (const m of loop) m.morphTargetInfluences![0] = rise / high;
  };
}

export async function buildSet(stage: Stage) {
  stage.camera.near = 18;
  stage.camera.far = 1200;
  stage.reframe(view);
  const { stock, instruments } = await postOffice(stage);
  const room = group(stage.scene);
  const rig = fishTank(room, stock), power = supply(room, stock), keys = keyboard(room, stock);
  const hose = mount(group(room), stock('hose'), 'World');
  const flex = airLine(hose), blind = rollBlind(rig.tank, stock);
  const tray = group(room), proof = envelope(tray, stock);
  const board = new Clapper(stage, { x: -19.98, z: 23.33, turn: .12, rest: .462, ready: .51 }, () => '');
  await board.dress();
  let label = '', rise = -1, focus = 0, surveying = false;
  return {
    rig, power, keys, board, stock, room, instruments,
    dress(s: Take, f: Frame, title: string, time: number, dt: number) {
      room.visible = true;
      blind.set(f.cover, route(s), s.index);
      rig.show(f.cover === 1, f.lane, f.pointer);
      const pose = rig.pose(f.k, f.lane, f.rise, f.lift, f.release);
      rig.duck.pose(pose.wi, pose.compression, pose.compression > 0 ? 0 : f.look, f.suck, f.wind);
      rig.letter.print(f.print, pose.dry > 0);
      flex(f.rise);
      if (rise !== f.rise || surveying !== f.surveying || focus !== f.focus) {
        focus = f.focus;
        surveying = f.surveying;
        rise = f.rise;
        const opening = rise / high;
        stage.reframe(aspect => {
          const frame = view(aspect);
          const zoom = surveying ? 1.19 : 1 + .19 * opening - .44 * focus;
          frame.width *= zoom;
          frame.height *= zoom;
          frame.centreY += surveying ? -4.55 : 6.7 * opening + 2.14 * focus;
          return { ...frame, centreX: 5.55 * focus };
        });
      }
      power.set(f.puffs);
      keys.set(f);
      tray.visible = f.flip > 0;
      rig.letter.paper.visible = f.flip < .38;
      if (tray.visible) {
        proof.print(f.print, true);
        const first = !s.done, scale = first ? 1.22 : .92;
        tray.position.set(first ? 3.84 : -11.8, first ? 20.1 : 25.7, 27 + 6 * f.flip);
        tray.scale.setScalar(scale * f.flip);
        tray.rotation.set(-1.33 * f.flip, .07, -.025, 'ZXY');
      }
      if (label !== title) { label = title; board.paint(title); }
      board.update(dt, time, true, !!title);
      board.lay(.176);
    },
    clear() {
      rise = -1;
      room.visible = false;
      board.update(0, 0, false, false);
    },
    get grips() {
      const [a, b] = keys.keys;
      return { in: screen(stage, a.press), out: screen(stage, b.press), board: board.grip,
        seals: blind.tags.map(p => screen(stage, p.press)), undo: screen(stage, blind.undo),
        can: stage.toClient(-29.922, 23.83, 5.42), bell: stage.toClient(5.55, 26, 4) };
    },
    measure() {
      const y = (p: THREE.Object3D) => point(p).y - point(rig.origin).y;
      const target = point(rig.letter.target), face = point(rig.duck.face);
      return { wi: y(rig.sea.level), wo: y(rig.sea.top), gap: target.y - face.y,
        dry: y(rig.letter.tip) - y(rig.sea.level), offset: Math.hypot(target.x - face.x, target.z - face.z),
        roof: y(hook(rig.bell, 'Roof')), pocket: y(rig.pocket), compression: y(rig.sea.level) + 13.002795 - y(rig.duck.face),
        valve: point(hook(rig.bell, 'Inlet')).distanceTo(point(hook(hose, 'ToBell'))),
        can: point(hook(power.can, 'Neck')).distanceTo(point(hook(hose, 'TubeRoot'))),
        face: screen(stage, rig.duck.face), target: screen(stage, rig.letter.target),
        waterline: screen(stage, rig.sea.front), tip: screen(stage, rig.letter.tip),
        bubbles: rig.stream.filter(b => b.visible).map(b => screen(stage, b)) };
    },
  };
}
