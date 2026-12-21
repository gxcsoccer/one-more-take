import * as THREE from 'three';
import { eyeZ, monster, winCentre, type Reading, type Target } from './rules';
import { canvasTexture } from '../../kit/assets';
import type { Stage } from '../../kit/stage';
import type { Cat } from '../../kit/props/cat';
import { tabs, type Stir } from '../../kit/props/tabs';
import { glowTexture } from '../../kit/props/track';

/** A small paper sign still distinguishes the two poses if a bedroom fails to load. */
function bedroom(awake: boolean) {
  const map = canvasTexture(140, 160, k => {
    k.fillStyle = '#182944';
    k.fillRect(0, 0, 140, 160);
    k.fillStyle = awake ? '#ffbd61' : '#b1dcff';
    k.font = 'bold 68px system-ui';
    k.textAlign = 'center';
    k.fillText(awake ? '!' : 'zZ', 70, 104);
  });
  return new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xaccfff, emissiveIntensity: 0.85, color: 0x9dacae });
}
/** Two folded strips at the edges of the block mark the allowed eye heights.
 * The ends stay the same size when the strips get longer. */
function tape(side: number) {
  const group = new THREE.Group();
  const paper = new THREE.MeshBasicMaterial({ color: 0xffc438 });
  let placed = 0;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1, 0.1), paper);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.48, 0.14), paper);
  const other = tab.clone();
  group.add(strip, tab, other);
  group.position.set(side * 44.2, 0, eyeZ + 0.42);
  group.visible = false;
  return {
    group,
    update(time: number) {
      if (!group.visible) return;
      // Accentuate the new ends without moving the boundaries of the answer.
      const flash = Math.sin(Math.PI * Math.max(0, Math.min(1, (time - placed) / 950))) ** 2;
      tab.scale.x = other.scale.x = 1 + flash * .65;
      paper.color.setRGB(1, .55 + flash * .24, .04 + flash * .19);
    },
    place(band: Target['band']) {
      placed = performance.now();
      group.visible = !!band;
      if (!band) return;
      const [low, high] = band;
      strip.scale.y = high - low;
      strip.position.y = (high + low) / 2;
      tab.position.set(-side, low, 0.1);
      other.position.set(-side, high, 0.1);
    },
  };
}

/** Only the scene knows which windows are lit and where the tape goes. */
export function windowsOn(stage: Stage, cat: Cat) {
  const { scene } = stage;
  const { w, h } = monster.windows;
  const asleep = bedroom(false), awake = bedroom(true);
  const secondAsleep = asleep.clone(), secondAwake = awake.clone();
  const rooms = [{ asleep, awake }, { asleep: secondAsleep, awake: secondAwake }];
  const glass = new THREE.PlaneGeometry(w, h);
  // Reuse a fixed number of rooms on each replay.
  const targets = monster.waves.flatMap(wave => wave.targets);
  const beds = Array.from({ length: Math.max(...targets.map(t => t.sleepers.length)) }, () => {
    const pane = new THREE.Mesh(glass, asleep), meter = tabs();
    pane.receiveShadow = true;
    scene.add(pane, meter.group);
    pane.visible = meter.group.visible = false;
    return { pane, meter };
  });
  const marks = [tape(-1), tape(1)];
  const target = new THREE.Group();
  const glow = glowTexture();
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(w * 3.5, h * 3.25), new THREE.MeshBasicMaterial({
    color: 0xff8529, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, map: glow,
  }));
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.6, h + 0.6), new THREE.MeshBasicMaterial({ color: 0xffb643 }));
  spill.position.z = -0.32;
  target.add(spill, frame);
  target.position.z = -.18; // Just behind the portrait, in the same local frame.
  target.visible = false;
  // Both frames use the same two materials and pulse in unison.
  const lights = [target, target.clone()];
  // A dark rim keeps the gold eye legible even against a lit curtain.
  const iris = canvasTexture(96, 96, k => {
    for (const [x, y, radius, fill] of [[48, 48, 46, '#331520'], [48, 48, 37, '#ffc737'], [55, 48, 18, '#38172a'], [44, 35, 10, '#fffde1']] as const) {
      k.fillStyle = fill;
      k.beginPath();
      k.arc(x, y, radius, 0, 2 * Math.PI);
      k.fill();
    }
  });
  const eye = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
    map: iris, transparent: true, depthWrite: false, toneMapped: false,
  }));
  eye.visible = false;
  scene.add(eye, ...marks.map(m => m.group));
  return {
    lights,
    async dress() {
      await Promise.all(rooms.flatMap((room, i) => (['asleep', 'awake'] as const).map(async pose => {
        const texture = await stage.art.texture(`window-sleeper-${pose}-${i + 1}`);
        if (texture) {
          room[pose].map = room[pose].emissiveMap = texture;
          room[pose].needsUpdate = true;
        }
      })));
    },

    setTarget(t?: Target) {
      cat.place(t?.catX);
      for (const m of marks) m.place(t?.band);
      lights.forEach((light, i) => { light.visible = !!t?.windows[i]; });
      beds.forEach(({ pane, meter }, i) => {
        const room = t?.sleepers[i];
        pane.visible = meter.group.visible = !!room;
        if (!room) return;
        const { x, y } = winCentre(room);
        pane.position.set(x, y, 0.72);
        meter.group.position.set(x, y - h / 2 - 0.82, 1.45);
      });
    },
    update(reading: Reading, showEye: boolean, scare: number, sleepers: Stir[], catMeter: Stir, time: number) {
      for (const m of marks) m.update(time);
      const pulse = 0.5 + 0.5 * Math.sin(time / 240);
      frame.material.color.setRGB(1.8 + scare, 0.52 + scare, 0.05 + 0.22 * scare);
      // Keep the two pools of light distinct when the frames come forward.
      spill.material.opacity = (0.68 + 0.13 * pulse + 0.18 * scare) / (target.parent?.scale.x ?? 1);
      // Never change character in the middle of waking up if one pose failed to load.
      const variants = stage.art.loaded.includes('window-sleeper-asleep-2') && stage.art.loaded.includes('window-sleeper-awake-2') ? 2 : 1;
      sleepers.forEach((stir, i) => {
        const room = rooms[i % variants];
        beds[i].pane.material = stir.calm > 0 ? room.awake : room.asleep;
        beds[i].meter.update(stir);
      });
      cat.meter.update(catMeter);
      const e = reading.eye;
      eye.visible = showEye && e.x > monster.wall.x0 && e.x < monster.wall.x1 && e.y < monster.wall.height;
      eye.position.set(e.x, e.y, eyeZ);
      eye.scale.setScalar(e.scale * (1.04 + 0.04 * pulse));
    },
  };
}
