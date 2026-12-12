import * as THREE from 'three';
import type { Stage } from '../../kit/stage';
import { Cat } from '../../kit/props/cat';
import { windUpDuck } from '../../kit/props/duck';
import { gaffer } from '../../kit/props/gaffer';
import { fireflies, mirrorBall } from '../../kit/props/lanterns';
import { searchlight, turningMirror } from '../../kit/props/searchlight';
import { costumeRail, roost, viewfinder, wings } from '../../kit/props/wings';
import { box, brass, crate, group, oval, put, spool, trim } from '../../kit/props/workshop';
import { catEyes, corner, face, flag, hidingPlace, mirror, origin, plane, read, total, type Rig } from './rules';

export const night = (aspect: number) => ({
  pos: { x: -2.6, y: 36, z: 173 }, width: Math.max(83.2, 62.4 * aspect), height: Math.max(62.4, 83.2 / aspect), centreY: 9.18,
});

export function buildSet(stage: Stage) {
  const world = group(stage.scene);
  const wall = wings(stage, world);
  const rail = costumeRail(world), sleep = gaffer(world, face);
  const lamp = searchlight(stage, world, origin), finder = viewfinder(stage, world, 4.15);
  const toys = Array.from({ length: total }, () => {
    const toy = windUpDuck(false);
    world.add(toy.body);
    return toy.body;
  });
  const boxStand = crate(world, 1.2, 0, plane, 13, 7.4, 10.2);
  boxStand.rotation.y = -.18;
  crate(world, catEyes.x, 0, 8.6, 10, 9.4, 9.8).rotation.y = .18;
  const seat = group(world, catEyes.x, 9.45, 8.6), cat = new Cat(stage), lightEyes = cat.perch(seat);
  const board = roost(world);
  const ball = group(world, -2.8, 0, 39.4);
  const spin = mirrorBall(ball);
  const jar = group(world, 5.86, 0, 43);
  jar.scale.setScalar(1.12);
  const flit = fireflies(jar);
  const amber = put(world, new THREE.PointLight(0xffb530, 39, 15), 5.86, 4.2, 43);
  const warm = put(world, new THREE.PointLight(0xffb05c, 378, 50), -10.8, 17.5, 51);
  const key = put(world, new THREE.PointLight(0xffc379, 132, 32), -9, 27, 21);
  const left = put(world, new THREE.PointLight(0x6bb2e8, 295, 45), -29, 32, 20);
  const right = put(world, new THREE.PointLight(0x6bb2e8, 344, 46), 30, 30, 21);
  // This lamp points down at the four waiting ducks, clear of the five boxes.
  const roostLight = put(world, new THREE.SpotLight(0xffd68a, 0, 19, .85, .4, 0), -9.65, 11.6, 59);
  put(world, roostLight.target, -9.65, 1.5, 54);
  const swing = group(world);
  box(swing, 0xa6642c, 0, -.33, 0, 11.2, .66, 6.7, .12);
  for (const s of [-1, 1]) spool(swing, brass, s * 5.21, 10, 0, .1, 21);
  const screen = group(world, flag.x + .445, 0, (flag.near + flag.far) / 2);
  const depth = flag.far - flag.near;
  box(screen, 0x36252b, 0, flag.height / 2, 0, .89, flag.height, depth, .09).castShadow = true;
  for (const s of [-1, 1]) {
    box(screen, brass, 0, flag.height / 2, s * depth / 2, 1.1, flag.height, .48, .08);
    box(screen, 0x492e1d, 0, .39, s * depth * .38, 4.5, .78, 1.3, .13);
  }
  box(screen, brass, 0, flag.height, 0, 1.08, .32, depth);
  for (const side of [-1, 1]) {
    const upright = group(screen, side * .47, .6, 0);
    for (const y of [1, 7.12]) box(upright, 0x765137, 0, y, 0, .4, .48, depth);
    for (const z of [-9, 9]) box(upright, 0x765137, 0, 4.25, z, .44, 8.1, .61);
  }
  // End-on to the audience, so give the flag a striped leading edge.
  box(screen, 0x302226, 0, 4.61, depth / 2 + .33, 1.39, 9.22, .53, .12);
  for (let i = 0; i < 5; i++) box(screen, 0xffb537, 0, 1.37 + i * 1.56, depth / 2 + .63, 1.46, .58, .1).rotation.z = .37;
  for (const y of [.58, 8.46]) oval(screen, trim, 0, y, depth / 2 + .64, .2, .2, .13);
  const chirp = group(world);
  const ivory = new THREE.MeshBasicMaterial({ color: 0xffe890 });
  for (const a of [.28, .83, 1.38]) {
    const ray = group(chirp);
    ray.rotation.z = -a;
    box(ray, ivory, -1.26, 0, 0, 1.38, .3, .26, .12);
  }
  const reflect = turningMirror(world, origin, mirror, mirror.y - 7.4);

  return {
    world, lamp, returning: new THREE.Vector3(),
    get doorDuck() { return toys[2].visible; },
    load: () => stage.art.load(stage.dress(false), cat.dress(), ...lamp.dress(), ...wall.loads, finder.load),
    update(dt: number, time: number, state: {
      index: number; clock: number; rig: Rig; charge: number; meter?: number; startled?: boolean;
      retreat?: number; cheer?: number; aim?: boolean; cabinet?: boolean;
    }) {
      const { index, clock, rig, charge, meter = 0, startled = false, retreat = 0, cheer, aim = false, cabinet } = state;
      const hit = read(index, clock, rig);
      const { duck } = hit;
      stage.warmth = .86;
      stage.houseLights = .22;
      stage.fill(rig.on ? .54 : .12);
      warm.intensity = cabinet ? 0 : rig.on ? 475 : 168;
      key.intensity = cabinet ? 0 : rig.on ? 175 : 14;
      left.distance = right.distance = cabinet ? 24 : 45;
      roostLight.intensity = cabinet ? 2.4 : 0;
      lamp.stand.visible = ball.visible = jar.visible = !cabinet;
      amber.intensity = cabinet ? 0 : 39 + 6 * Math.sin(4 * time);
      lamp.aim(hit.end, rig.on, charge, hit.angle, time, hit.blocked);
      boxStand.position.x += ((index === 2 ? -2.6 : 1.2) - boxStand.position.x) * Math.min(1, 6 * dt);
      boxStand.position.z += ((index === 2 ? 12.8 : plane) - boxStand.position.z) * Math.min(1, 6 * dt);
      const looking = index === 3 && !rig.turned && hit.bounce;
      reflect(index === 3, hit.bounce, rig.turned ? corner : catEyes, time);
      finder.frame.visible = aim && rig.on && index !== 2;
      finder.frame.position.set(rig.aim.x, rig.aim.y, plane);
      lightEyes(hit.catLit);
      seat.rotation.y = looking ? -.6 : -.26;
      seat.position.y = 9.45 + (looking ? Math.abs(Math.sin(time * 7)) * 1.4 : 0);
      wall.update(time, index === 2 ? .19 : 0);
      sleep(time, meter, startled);
      rail(time);
      spin(time);
      flit(time);
      screen.visible = index === 3;
      swing.visible = index === 1;
      swing.position.set(duck.x, duck.y - 4.2, duck.z);
      chirp.visible = cheer !== undefined && cheer < .58;
      toys.forEach((body, i) => {
        body.visible = i === 2 || (i <= index && !(cabinet && i === 4));
        if (!body.visible) return;
        const p = hidingPlace(i, clock), home = board(i);
        const f = index > i ? 1 : index === i ? cheer ?? 0 : 0;
        const travel = THREE.MathUtils.smoothstep(f, .02, .95);
        const jump = Math.sin(Math.PI * f);
        const size = (i === 2 ? .39 : i === 4 ? .26 : .52) * (i === index ? 1 - retreat * .99 : 1);
        body.scale.setScalar(THREE.MathUtils.lerp(size, .26, travel));
        if (i === 4) body.position.copy(this.returning);
        else body.position.set(p.x, p.y - (i === 2 ? 3.4 : 4.19), p.z);
        body.position.lerp(home, travel);
        body.position.y += jump * 7 + Math.abs(Math.sin(time * 13)) * jump;
        body.position.z += jump * 7;
        if (i === index && chirp.visible && cheer !== undefined) {
          chirp.position.copy(body.position).add(new THREE.Vector3(-5.1, 6.84, 1.6));
          chirp.scale.setScalar(Math.sin(Math.PI * cheer / .58));
        }
        body.rotation.set(0, -2.75 + .23 * Math.sin(time * 3 + i) * f, (.03 + jump * .27) * Math.sin(time * 5 + i));
      });
    },
  };
}
