import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { point } from '../../kit/props/rig';
import { windUpDuck } from '../../kit/props/duck';
import { Clapper } from '../../kit/props/clapper';
import { t } from '../../i18n';
import { ease } from '../../sim/body';
import { v, node, prop, joint, pivot, shadow, project, print, type Load } from './props';
import type { Film } from './film';
import type { Puppet } from './puppet';

function reporter(stage: Stage, load: Load) {
  const at = v(-26.382775, 0, 21.214);
  const books = prop(stage.scene, load('books'), 'Desk', at);
  shadow(stage, at, 22, 16);
  const bird = windUpDuck(),
    feet = point(node(books, 'Perch'));
  const spring = joint(stage.scene, feet);
  spring.add(bird.body);
  bird.body.scale.setScalar(1.018);
  bird.body.rotation.y = -0.185;
  // Hinge the two existing lacquer wings, each with its painted rim.
  const wings = [-1, 1].map((side) => {
    const hinge = joint(bird.body, v(0.67, 6.04, side * 4.67));
    for (const piece of [...bird.body.children]) {
      const { x, y, z } = piece.position;
      if (x === -2.2 && y === 5.4 && side * z > 4) hinge.attach(piece);
    }
    return hinge;
  });
  const tip = joint(wings[1], v(-6.5, -0.64, 0.75));
  const hat = pivot(spring, load('cap'), 'Head');
  const band = document.createElement('canvas');
  band.width = 500;
  band.height = 193;
  const ink = band.getContext('2d')!;
  const badge = print(node(hat, 'Press'), band);
  function label() {
    ink.fillStyle = '#f5e0b4';
    ink.fillRect(0, 0, 500, 193);
    ink.fillStyle = '#142627';
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    ink.font = '1000 151px Avenir Next, PingFang SC, system-ui,sans-serif';
    ink.fillText(t('cookie.cap'), 250, 105, 435);
    badge.needsUpdate = true;
  }
  // Swivel the head, bill and eyes together above the brass collar.
  const neck = joint(bird.body, v(2.6, 10.4, 0));
  for (const piece of [...bird.body.children]) {
    if (piece !== neck && piece.position.y > 10 && piece.position.x > 0) neck.attach(piece);
  }
  const beak = joint(neck, v(4.9, 0.6, 1.2));
  const middle = joint(bird.body, v(0, 6.6, 3.4));
  function pose(f: Film) {
    const t = f.time,
      lift = f.hat,
      flinch = f.flash;
    const lean = f.wind;
    const no = f.shrug;
    const feed = Math.sin(Math.PI * f.newBite);
    const hop = ease((f.slateDrop - 0.06) / 0.73) * (1 - ease((f.slateDrop - 1.24) / 0.94));
    const slap = ease((f.slateDrop - 0.48) / 0.46) * (1 - ease((f.slateDrop - 1.18) / 0.6));
    const shake = no * Math.sin(t * 8.72);
    wings.forEach((hinge, i) => {
      hinge.rotation.z = -no * 1.13 - 0.17 * shake - 0.61 * lean - 0.63 * feed + (i ? 0.83 : -0.42) * slap;
      hinge.rotation.y = (i ? 1 : -1) * (0.57 * no + 0.72 * slap + 0.28 * feed);
    });
    // The near wing swings out towards the editor's sample, then
    // lifts to point out the matching organ on the puppet.
    const point = ease(f.pointAge / 0.31) * (1 - ease((f.pointAge - 2.89) / 0.36));
    const aim = ease((f.pointAge - 0.82) / 0.5);
    const wing = wings[1];
    wing.rotation.z += point * (2.91 + 0.26 * aim - wing.rotation.z);
    wing.position.x = 0.67 + 1.04 * point;
    wing.position.y = 6.04 + 1.71 * point;
    wing.position.z = 4.67 + 1.28 * point;
    wing.scale.x = 1 + 0.37 * point;
    spring.position.x = feet.x + 1.93 * feed - 1.04 * hop;
    spring.position.z = feet.z + 18.27 * hop;
    spring.position.y = feet.y + 0.49 * point + 0.5 * lift + 0.29 * flinch + 1.17 * no + 0.69 * feed;
    spring.position.y += (0.54 - feet.y) * hop + 4.7 * Math.sin(Math.PI * hop);
    spring.rotation.z =
      0.018 * Math.sin(t * 2.23) + 0.086 * lean - 0.045 * f.wobble('cap') - 0.19 * feed + 0.12 * no - 0.28 * slap;
    bird.body.rotation.y = -0.185 + 0.035 * Math.sin(1.47 * t) - 0.17 * lift - 0.36 * no + 0.35 * shake - 0.23 * slap;
    bird.body.scale.y = 1.018 + 0.009 * Math.sin(3.49 * t) - 0.045 * flinch;
    bird.key.rotation.y = 0.72 * Math.sin(t * 1.6) + 3.44 * lift;
    const turn = f.shakeHead;
    neck.rotation.y = 0.84 * turn;
    neck.rotation.z = 0.085 * turn;
    hat.scale.setScalar(1.018);
    hat.position.set(
      2.83 * 1.018 - 2.854 * lift + 1.68 * slap - 0.48 * no - 0.42 * turn,
      15.392 * 1.018 + 0.133 * Math.sin(3.49 * t) + 8.41 * lift,
      0.475 + 0.82 * lift + 1.17 * no + 1.44 * slap
    );
    hat.rotation.set(
      0.073 + lift * 0.116,
      -0.185 + 0.241 * lift + neck.rotation.y,
      0.19 + 0.57 * lift - 0.39 * no + 0.04 * shake + neck.rotation.z
    );
  }
  return { pose, hat, beak, middle, label, tip };
}

function camera(stage: Stage, load: Load, p: Puppet) {
  const stand = prop(stage.scene, load('tripod'), 'Desk', v(-19.436115, 0, 39.555));
  for (let i = 1; i <= 3; i++) shadow(stage, point(node(stand, 'Foot' + i)), 4.5, 3.12);
  const pan = node(stand, 'Pan'),
    axis = node(stand, 'Pivot');
  const tilt = joint(axis);
  const body = prop(tilt, load('camera'), 'Pivot', v());
  const flash = node(body, 'Flash'),
    lens = node(body, 'Lens');
  function aim(f: Film) {
    const target = f.grab ? stage.frontPoint(f.grab.x, f.grab.y, 33.4) : p.aim(f.lens);
    const d = target.sub(point(axis)).normalize();
    pan.rotation.y = Math.atan2(d.x, d.z);
    tilt.rotation.x = -Math.asin(d.y) + f.wobble('camera', 0.77) * 0.34 - f.flash * 0.065;
  }
  return { axis, lens, flash, aim };
}
export function press(stage: Stage, load: Load, p: Puppet) {
  const duck = reporter(stage, load),
    box = camera(stage, load, p);
  const tapeAt = v(-4.873087, 0, 48.617),
    keyAt = v(8.287186, 0, 48.21);
  const tape = prop(stage.scene, load('film'), 'Desk', tapeAt);
  shadow(stage, tapeAt, 22, 11);
  const film = node(tape, 'Strip');
  const shutter = prop(stage.scene, load('shutter'), 'Desk', keyAt);
  shadow(stage, keyAt, 12, 12);
  const button = node(shutter, 'Button');
  const enamel: T.MeshStandardMaterial[] = [];
  button.traverse((piece) => {
    if (piece instanceof T.Mesh && piece.material instanceof T.MeshStandardMaterial) {
      piece.material = piece.material.clone();
      enamel.push(piece.material);
    }
  });
  const photos = ['Photo1', 'Photo2'].map((name) => node(tape, name) as T.Mesh);
  const old = photos.map((m) => m.material);
  const prints = new Map<number, T.CanvasTexture>();
  const slate = new Clapper(stage, { x: -26.923239, z: 49.688, turn: 0.075, rest: 0.45, ready: 0.63 }, () =>
    t('cookie.take')
  );
  let rest = slate.grip;
  const grip = () => (raised ? slate.grip : rest);
  let raised = false;
  const tap = () => project(stage, node(shutter, 'Press'));
  const develop = (image: CanvasImageSource, n: number, hit: boolean) => {
    const frame = photos[n],
      { width, height } = frame.userData;
    const paper = document.createElement('canvas');
    paper.width = 642;
    paper.height = Math.round((paper.width * height) / width);
    const ctx = paper.getContext('2d')!;
    ctx.fillStyle = '#0e2328';
    ctx.fillRect(0, 0, paper.width, paper.height);
    // Letterbox the square negative. Keep its actual aspect and every pixel.
    ctx.drawImage(image, (paper.width - paper.height) / 2, 0, paper.height, paper.height);
    if (!hit) {
      ctx.save();
      // Keep the stamp inside the square for both strip and close-up.
      ctx.translate((paper.width - paper.height) / 2 + 22, 112);
      ctx.scale(0.69, 0.69);
      ctx.rotate(-0.23);
      ctx.font = '900 74px system-ui';
      ctx.fillStyle = '#ffeec8';
      ctx.fillRect(0, -76, 337, 97);
      ctx.fillStyle = '#ae3524';
      ctx.fillText(t('cookie.extra'), 13, 0, 302);
      ctx.restore();
    }
    if (prints.has(n)) {
      prints.get(n)!.dispose();
      (frame.material as T.Material).dispose();
    }
    prints.set(n, print(frame, paper));
  };
  const clear = () => {
    prints.forEach((texture, n) => {
      texture.dispose();
      (photos[n].material as T.Material).dispose();
      photos[n].material = old[n];
    });
    prints.clear();
  };
  function draw(f: Film, dt: number) {
    duck.pose(f);
    box.aim(f);
    const ready = f.slate;
    if ((raised && !ready) || (f.slateDrop >= 1.22 && f.slateDrop - dt < 1.22)) slate.clap();
    raised = ready;
    slate.update(dt, f.time, true, ready);
    if (!raised) {
      const bounce = f.wobble('clapper', 0.72);
      rest = slate.lay(f.mode === 'toy' ? 0.27 - 0.22 * bounce : 1.52 - 1.08 * bounce);
    } else if (f.slateDrop >= 0 && f.slateDrop < 1.49) {
      const lower = ease(f.slateDrop / 0.52) * (1 - ease((f.slateDrop - 0.94) / 0.42));
      slate.lay(0.14 + 1.36 * lower);
    }
    for (const paint of enamel) paint.color.setScalar(f.shutterLit || f.press || f.flash > 0 ? 1 : 0.44);
    button.position.z = -0.336 * Math.max(Number(f.press), f.flash);
    film.position.y =
      2.888 +
      1.17 * f.wobble('film', 0.74) +
      0.84 * (f.mode === 'flash' ? Math.sin(Math.PI * ease(f.age / 0.83)) : 0);
  }
  const frame = (slot: number) => prints.get(slot)?.image as HTMLCanvasElement | undefined;
  return { draw, grip, tap, box, duck, photos, develop, clear, slate, frame };
}
