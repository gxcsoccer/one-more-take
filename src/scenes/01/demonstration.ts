import * as THREE from 'three';
import { t } from '../../i18n';
import { canvasTexture } from '../../kit/assets';
import type { Stage } from '../../kit/stage';
import { flag, mirrorAt, mirrorNormal, moonAt, observer, prediction, raysFor, shutter } from './rays';
import { observation } from './observations';
import { actFor, home, interpolate, seat, startPose, type Act } from './acts';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const gold = new THREE.MeshBasicMaterial({ color: 0xffca4e, toneMapped: false });
const cyan = new THREE.MeshBasicMaterial({ color: 0x80f8f0, toneMapped: false });

function ray() {
  const group = new THREE.Group();
  const line = new THREE.Mesh(new THREE.CylinderGeometry(.29, .29, 1, 8), gold);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(1.18, 3.4, 10), gold);
  // A narrow outline keeps the incident ray legible over the lamp's glow.
  const ink = new THREE.MeshBasicMaterial({ color: 0x533525, side: THREE.BackSide, toneMapped: false });
  for (const part of [line, arrow]) {
    const edge = new THREE.Mesh(part.geometry, ink);
    const scale = part === line ? 1.82 : 1.3;
    edge.scale.set(scale, part === line ? 1 : 1.15, scale);
    part.add(edge);
  }
  group.add(line, arrow);
  return {
    group,
    trace(a: THREE.Vector3, b: THREE.Vector3, fraction: number, reflected = false) {
      group.visible = fraction > 0;
      const dir = b.clone().sub(a), length = dir.length() * Math.min(1, Math.max(0, fraction));
      group.position.copy(a);
      group.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
      line.scale.y = length;
      line.position.y = length / 2;
      arrow.position.y = Math.max(0, Math.min(length - 1, a.distanceTo(b) * .72));
      line.material = arrow.material = reflected ? cyan : gold;
    },
  };
}

function ruler() {
  const texture = canvasTexture(512, 1040, () => {});
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(25.6, 52), new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, toneMapped: false,
  }));
  const k = (texture.image as HTMLCanvasElement).getContext('2d')!;
  function mark(h: number, dotted: boolean) {
    const y = Math.min(1027, 1040 - h * 20);
    k.beginPath();
    k.setLineDash(dotted ? [24, 16] : []);
    k.lineWidth = 11;
    k.strokeStyle = dotted ? '#fcf3db' : '#ffc644';
    k.moveTo(150, y); k.lineTo(510, y); k.stroke();
    if (dotted) return;
    k.fillStyle = '#ffc644';
    k.beginPath(); k.roundRect(0, y - 53, 282, 106, 26); k.fill();
    k.fillStyle = '#211503'; k.textAlign = 'center'; k.font = '900 70px system-ui';
    k.fillText(t('monster.press.height', { n: h }), 141, y + 23, 258);
  }
  return {
    strip,
    draw(a: Act, reveal: boolean) {
      k.clearRect(0, 0, 512, 1040);
      if (a.compare != null) mark(a.compare, true);
      if (reveal && a.actual != null) mark(a.actual, false);
      texture.needsUpdate = true;
    },
  };
}

/** Each ray follows a straight segment. At a reflecting object a second
 * segment leaves its lit surface towards the eye on the observer's side. */
function lightPaths() {
  const group = new THREE.Group();
  const rays = [ray(), ray(), ray()];
  const eye = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    map: canvasTexture(200, 140, k => {
      k.beginPath(); k.moveTo(6, 70); k.quadraticCurveTo(100, -41, 194, 70); k.quadraticCurveTo(100, 181, 6, 70);
      k.fillStyle = '#ffefcd'; k.fill(); k.strokeStyle = '#202332'; k.lineWidth = 9; k.stroke();
      for (const [r, colour] of [[39, '#489f9d'], [23, '#182a39'], [9, '#fff']] as const) {
        k.beginPath(); k.arc(r === 9 ? 70 : 84, r === 9 ? 52 : 70, r, 0, 2 * Math.PI); k.fillStyle = colour; k.fill();
      }
    }),
  }));
  eye.position.copy(observer);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4.5, 36, 24), new THREE.MeshStandardMaterial({ color: 0xffefcb }));
  moon.position.copy(moonAt);
  const grey = new THREE.MeshStandardMaterial({ color: 0xaba491 });
  for (const [x, y, r] of [[-1.6, 1.8, .81], [1.3, -.4, 1.23], [-1.4, -1.4, .65], [.8, 2.5, .42]]) {
    const crater = new THREE.Mesh(new THREE.CircleGeometry(r, 24), grey);
    const normal = v(x, y, Math.sqrt(4.5 ** 2 - x * x - y * y)).normalize();
    crater.position.copy(normal).multiplyScalar(4.51);
    crater.quaternion.setFromUnitVectors(v(0, 0, 1), normal);
    moon.add(crater);
  }
  const brass = new THREE.MeshStandardMaterial({ color: 0xe99932, metalness: .32, roughness: .3 });
  const mirror = new THREE.Mesh(new THREE.CircleGeometry(5.1, 40), new THREE.MeshStandardMaterial({
    map: canvasTexture(256, 256, k => {
      k.fillStyle = '#9bc7e8'; k.fillRect(0, 0, 256, 256);
      k.strokeStyle = '#effcff';
      for (const [x, w] of [[111, 40], [154, 13]]) {
        k.beginPath(); k.moveTo(x + 90, 0); k.lineTo(x - 90, 256); k.lineWidth = w; k.stroke();
      }
    }), roughness: .22,
  }));
  mirror.position.copy(mirrorAt);
  mirror.quaternion.setFromUnitVectors(v(0, 0, 1), mirrorNormal(mirrorAt));
  mirror.add(new THREE.Mesh(new THREE.TorusGeometry(5.1, .6, 10, 48), brass));
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.6, .9, 12, 16), brass);
  stand.position.set(mirrorAt.x, 6, mirrorAt.z);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(9, 10, .45), new THREE.MeshStandardMaterial({ color: 0x182432 }));
  screen.castShadow = true;
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(screen.geometry), new THREE.LineBasicMaterial({ color: 0xffcb72 }));
  screen.add(edge);

  // The grey dashes are the child's prediction. They stop short, at a hollow ring.
  const trial = new THREE.Group();
  const chalk = new THREE.MeshBasicMaterial({ color: 0xd7d3c6, toneMapped: false });
  const dots = Array.from({ length: 5 }, () => new THREE.Mesh(new THREE.SphereGeometry(.46, 10, 8), chalk));
  const stop = new THREE.Mesh(new THREE.TorusGeometry(1.5, .32, 8, 24), chalk);
  const focus = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const bracket = new THREE.Mesh(new THREE.TorusGeometry(1, .048, 5, 12, Math.PI / 4), chalk);
    bracket.rotation.z = (i + .25) * Math.PI / 2;
    focus.add(bracket);
  }
  trial.add(...dots, stop, focus);
  group.add(eye, moon, mirror, stand, screen, trial, ...rays.map(r => r.group));
  return {
    group,
    draw(id: string, option: number, progress: number) {
      const source = id === 'L-source';
      moon.visible = stand.visible = mirror.visible = source;
      eye.visible = id === 'L-see' || (source && option > 0) || (id === 'L-why-shadow' && option === 3);
      screen.visible = shutter(id, option) && progress > 0;
      const slide = Math.min(1, progress * 3);
      screen.position.set(flag.x + 19 * (1 - slide), 5, flag.z - .225);
      const guess = prediction(id, option);
      trial.visible = !!guess && progress > .28;
      focus.visible = source;
      const dim = guess ? 1 - .82 * slide : 1;
      moon.material.color.setHex(0xffefcb).multiplyScalar(dim);
      mirror.material.color.setScalar(dim);
      grey.color.setHex(0xaba491).multiplyScalar(dim);
      if (guess) {
        const [from, to] = guess;
        focus.position.copy(option === 1 ? moonAt : from);
        focus.scale.setScalar(option === 2 ? 3.2 : 7);
        dots.forEach((dot, i) => {
          dot.position.lerpVectors(from, to, .15 + .045 * i);
          dot.visible = progress > .28 + i * .08;
        });
        stop.position.lerpVectors(from, to, .4);
        stop.visible = progress > .68;
      }
      const paths = raysFor(id, option);
      rays.forEach((r, i) => {
        if (!paths[i]) { r.group.visible = false; return; }
        const { a, b, reflected } = paths[i];
        const travel = screen.visible ? Math.max(0, progress - .33) : progress;
        r.trace(a, b, travel * 2.6 - (reflected ? 1.12 : i * .55), reflected);
      });
    },
  };
}

/** Keep the filmed pose out of the player's grips, score and saved dark take. */
export function demonstration(stage: Stage) {
  const tape = ruler(), paths = lightPaths();
  stage.scene.add(tape.strip, paths.group);
  let id = '', option = 0, act: Act | undefined, pose = { ...home }, previous = pose;
  let time = 0, progress = 0, done: (() => void) | undefined;
  function hide() {
    tape.strip.visible = paths.group.visible = false;
    act = undefined;
  }
  hide();
  return {
    hide,
    get pose() { return pose; },
    get progress() { return progress; },
    get beamStop() { return shutter(id, option) && progress >= .33 ? flag.z : pose.duckZ; },
    get inShade() { return !pose.power || this.beamStop > pose.duckZ; },
    observation: () => act && observation(id, option, act),
    begin(question: string, lastChoice: number) {
      hide();
      id = question;
      pose = startPose(id);
      option = Math.max(0, lastChoice);
      progress = 0;
      if (option) {
        act = actFor(id, option);
        pose = act.to;
        progress = 1;
        tape.strip.visible = act.kind === 'measure';
        if (tape.strip.visible) {
          tape.strip.position.set(-31, 26, pose.wall + 1.6);
          tape.draw(act, true);
        }
      }
      paths.group.visible = ['L-source', 'L-why-shadow', 'L-see'].includes(id);
      if (paths.group.visible) paths.draw(id, option, progress);
      return id === 'L-position' ? seat : undefined;
    },
    play(choice: number) {
      option = choice;
      act = actFor(id, option);
      previous = pose;
      time = progress = 0;
      tape.strip.visible = act.kind === 'measure';
      if (tape.strip.visible) tape.draw(act, false);
      return new Promise<void>(resolve => { done = resolve; });
    },
    translate() { if (act?.kind === 'measure') tape.draw(act, progress >= 1); },
    update(dt: number) {
      if (!act || !done) return;
      time += dt;
      const { kind, from, to } = act;
      const reset = .28, duration = kind === 'ray' ? 1.45 : 1.05;
      const was = progress;
      progress = Math.max(0, Math.min(1, (time - reset) / duration));
      pose = time < reset ? interpolate(previous, from, time / reset) : interpolate(from, to, progress);
      if (kind === 'measure') {
        tape.strip.position.set(-31, 26, pose.wall + 1.6);
        if (was < 1 && progress === 1) tape.draw(act, true);
      }
      if (kind === 'ray') {
        if (!to.power && progress > .2) pose.power = 0;
        paths.draw(id, option, progress);
      }
      if (time >= reset + duration + 1.02) { done(); done = undefined; }
    },
  };
}
