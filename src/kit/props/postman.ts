import * as THREE from 'three';
import { float, size } from '../../sim/mail';
import { windUpDuck } from './duck';
import { hook, mount } from './rig';
import { group } from './workshop';
import type { Stock } from './postOffice';

export function postman(origin: THREE.Object3D, stock: Stock) {
  const { body, key } = windUpDuck();
  origin.add(body);
  // The head, the cap and the spring nod together. Keep the stamp upright
  // until the clip has lifted completely clear.
  const neck = group(body, 2.6, 8.75), belly = group(body, -1.5, 5);
  for (const part of [...body.children]) {
    if (!(part instanceof THREE.Mesh)) continue;
    if (part.position.y >= 8.7 && part.position.x > 0) neck.attach(part);
    else if (part.position.y >= 5 && part.position.y <= 5.5) belly.attach(part);
    if (part.geometry instanceof THREE.PlaneGeometry) part.visible = false;
  }
  const hat = mount(group(neck, 2.583 - 2.6, 15.524 - 8.75), stock('hat'), 'Brow');
  const stamp = mount(hook(hat, 'Piston'), stock('stamp'), 'Socket');
  const piston = hook(stamp, 'Plunger'), rest = piston.position.y;
  body.rotation.y = Math.PI + .244;
  body.scale.setScalar(size);
  return {
    body, face: hook(stamp, 'Face'),
    pose(wi: number, compression: number, look: number, suck: number, wind: number) {
      body.position.set(-1.733, wi - float * size, -.487);
      piston.position.y = rest - compression / size;
      neck.rotation.z = -.35 * look;
      belly.scale.set(1 - .31 * suck, 1 + .09 * suck, 1 - .21 * suck);
      key.rotation.x = wind;
    },
  };
}

export function envelope(socket: THREE.Object3D, stock: Stock) {
  const paper = mount(socket, stock('letter'), 'PrintPlane');
  const ink = stock('ink');
  ink.rotation.x = Math.PI / 2;
  mount(hook(paper, 'InkSeat'), ink, 'Seal');
  const small = hook(ink, 'Small'), spill = hook(ink, 'Spill');
  const tip = hook(paper, 'Tip'), soak = mount(tip, stock('soak'), 'Strike');
  const drip = hook(soak, 'Drip');
  return {
    paper, tip, target: hook(paper, 'Target'),
    print(kind: string, lifted: boolean) {
      small.visible = kind === 'right';
      spill.visible = soak.visible = kind === 'wet';
      drip.visible = lifted;
    },
  };
}
