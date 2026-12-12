import * as THREE from 'three';
import type { Stage } from '../stage';
import { canvasTexture } from '../assets';
import { windUpDuck } from './duck';
import { box, brass, group, hoop, plaque, put } from './workshop';

/** The screen crop is made after the render pass. It contains no guide,
 * buttons, verdict text or substitute illustration. */
export function portrait(stage: Stage, focus: THREE.Vector3, span: number) {
  const p = stage.toClient(focus.x, focus.y, focus.z);
  const top = stage.toClient(focus.x, focus.y + span / 2, focus.z);
  return stage.nextFrame(canvas => {
    const out = document.createElement('canvas');
    out.width = out.height = 320;
    const ctx = out.getContext('2d')!, size = Math.round(2 * (p.y - top.y) * canvas.height / canvas.clientHeight);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, p.x * canvas.width / canvas.clientWidth - size / 2, p.y * canvas.height / canvas.clientHeight - size / 2,
      size, size, 0, 0, out.width, out.height);
    return out;
  });
}

/** The runner wears the last actual print on a brass cord. */
export function courier(world: THREE.Group, photo?: THREE.Group) {
  const runner = group(world);
  const { body, key } = windUpDuck(false);
  body.scale.setScalar(.598);
  body.rotation.y = Math.PI + .56;
  runner.add(body);
  const mount = group(runner, 4.92, 8.46, 4.04);
  const frame = photo ?? group(mount);
  mount.add(frame);
  frame.position.y = -7.938;
  const texture = canvasTexture(320, 320, () => {});
  const print = frame.getObjectByName('Print') as THREE.Mesh | undefined;
  if (print) print.material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  else {
    box(frame, 0xffedcd, 0, 3.62, -.07, 6.66, 7.25, .18, .08);
    plaque(frame, 0, 3.97, .08, 5.92, 5.85, texture);
    hoop(frame, brass, 0, 7.54, 0, .38, .1);
  }
  const miss = frame.getObjectByName('Miss') ?? group(frame);
  if (!photo) for (const s of [-1, 1]) box(miss, 0xe02612, 0, .54, .09, 1.46, .19, .11).rotation.z = .53 * s;
  const line = new THREE.CatmullRomCurve3([[4.92, 8.46, 4.04], [2.6, 6.8, 1.62], [.3, 6.73, -1.79],
    [-1.35, 5.39, .75], [.74, 5.14, 3.14], [4.92, 8.46, 4.04]].map(p => new THREE.Vector3().fromArray(p)));
  const cord = put(runner, new THREE.Mesh(new THREE.TubeGeometry(line, 30, .063, 6), brass), 0, 0, 0);
  mount.visible = cord.visible = false;
  return {
    runner, frame,
    clear() { mount.visible = cord.visible = false; },
    print(photo: CanvasImageSource, failed: boolean) {
      const ctx = (texture.image as HTMLCanvasElement).getContext('2d')!;
      ctx.drawImage(photo, 0, 0, 320, 320);
      texture.needsUpdate = true;
      mount.visible = cord.visible = true;
      miss.visible = failed;
    },
    update(t: number, laugh: number) {
      key.rotation.y = t * 1.44;
      body.position.y = .96 * laugh * Math.abs(Math.sin(t * 12));
      body.rotation.z = .15 * laugh * Math.sin(t * 12);
      mount.rotation.set(-.159, .257, .134 + (.032 + .14 * laugh) * Math.sin(t * 4));
    },
  };
}
