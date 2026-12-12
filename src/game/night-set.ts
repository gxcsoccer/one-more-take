/** Paper architecture and window dressing for the fixed night shot. */
import * as THREE from 'three';
import { eyeZ, monster, winCentre, type Pair, type Reading, type Target } from './monster';
import { CAT, type Scene02 } from './scene02';
import { canvasTexture, type Stage } from './stage';

function dressFacade(scene: THREE.Scene, wall: Scene02['wall']) {
  // The strips are layers of cut card. Batch them, including the little louvres
  // on the roof, so they all receive the same shadow in a single draw call.
  const pieces: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
  function strip(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    pieces.push({ matrix: new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z), color: new THREE.Color(color) });
  }
  const width = wall.x1 - wall.x0;
  const paper = 0xcdb492, edge = 0xf5dbb4, shade = 0x967053;
  const colors = [0xc49255, 0xda9841, 0x3f938c, 0xc55c40];
  for (let i = 0; i <= wall.storeys; i++) {
    const y = i * wall.storeyH + 0.75;
    if (i < wall.storeys) strip(0, y + 1, 0.2, width - 1, 1.45, 0.28, colors[i]);
    strip(0, y, 0.56, width + 1.4, 1.4, 1.28, paper);
    strip(wall.x0, y, -5, 1.4, 1.4, 10, paper);
    strip(wall.x0, y - 0.6, -5, 1.5, 0.18, 10, shade);
    strip(0, y + 0.6, 0.56, width + 1.5, 0.17, 1.38, edge);
    strip(0, y - 0.62, 0.56, width + 1.4, 0.16, 1.34, shade);
    if (i) strip(0, y - 0.78, 0.45, width, 0.17, 1.06, 0x675040);
  }
  for (const x of [-43.6, -30, -18, -6, 6, 18, 30, 43.6]) {
    strip(x, 25, 0.34, 1.4, 50, 0.8, paper);
    strip(x - 0.6, 25, 0.38, 0.13, 50, 0.82, edge);
    for (let i = 1; i <= wall.storeys; i++) {
      const y = i * wall.storeyH + 0.75;
      strip(x, y + 1.02, 0.7, 1.58, 0.85, 0.8, paper);
      strip(x, y, 1.1, 0.38, 0.42, 0.25, shade);
      strip(x - 0.06, y + 0.07, 1.2, 0.3, 0.3, 0.18, edge);
    }
    strip(x + 0.66, 25, 0.39, 0.12, 50, 0.82, shade);
  }
  strip(0, 52, -9.55, width, 1.5, 0.9, paper);
  strip(0, 52, -0.42, width, 1.15, 0.82, paper);
  for (const x of [wall.x0, wall.x1]) strip(x, 52, -5, 0.94, 1.5, 10, edge);
  for (const x of [-27, 0, 27]) {
    strip(x, 52.35, -4.2, 7.1, 2.6, 3.2, paper);
    strip(x, 53.65, -4.2, 7.8, 0.42, 3.7, paper);
    for (const y of [52.55, 53.05, 53.55]) strip(x, y, -2.6, 5.7, 0.2, 0.2, 0x493a32);
  }
  const card = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), pieces.length);
  pieces.forEach(({ matrix, color }, i) => { card.setMatrixAt(i, matrix); card.setColorAt(i, color); });
  card.receiveShadow = true;
  scene.add(card);
}

type Stir = { meter: number; calm: number };

/** Four little hinged paper tabs on a sill. A cool tab turns over to show its warm back. */
function tabs() {
  const group = new THREE.Group();
  const cold = new THREE.Color(0x6094ad);
  const disc = new THREE.CircleGeometry(0.8, 20, Math.PI, Math.PI);
  const marks = [0xffc24a, 0xffa13c, 0xff7a3a, 0xff4a3a].map((color, i) => {
    const mark = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: cold, toneMapped: false }));
    mark.position.x = (i - 1.5) * 1.7;
    group.add(mark);
    return { mark, hot: new THREE.Color(color) };
  });
  return {
    group,
    update({ calm, meter }: Stir) {
      marks.forEach(({ mark, hot }, i) => {
        const progress = calm > 0 ? 1 : THREE.MathUtils.clamp(meter * 4 - i, 0, 1);
        mark.material.color.copy(cold).lerp(hot, progress);
        mark.scale.y = 1.5 - Math.sin(progress * Math.PI);
      });
    },
  };
}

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

function glowTexture() {
  return canvasTexture(128, 128, k => {
    const gradient = k.createRadialGradient(64, 64, 4, 64, 64, 64);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.4, 'rgba(255,255,255,.45)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    k.fillStyle = gradient;
    k.fillRect(0, 0, 128, 128);
  });
}

// An enamel barrel around the spotlight, with a brass rim and rivets.
// The wheels and the lens stay in their calibrated positions on the rig.
function dressToys(stage: Stage, glow: THREE.Texture) {
  const red = new THREE.MeshStandardMaterial({ color: 0xdf3327, emissive: 0x77130f, roughness: 0.42 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xffcf7c, emissive: 0x88451c, roughness: 0.35, metalness: 0.48 });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.55, 8.4, 36), red);
  shell.rotation.x = Math.PI / 2;
  shell.position.set(0, monster.lamp.y, 4.55);
  stage.lampRig.add(shell);
  const trim = new THREE.TorusGeometry(2.7, 0.15, 8, 36);
  for (const z of [0.42, 1.35, 8.7]) {
    const ring = new THREE.Mesh(trim, brass);
    ring.position.set(0, monster.lamp.y, z);
    stage.lampRig.add(ring);
  }
  const plate = new THREE.Group();
  plate.position.set(0, monster.lamp.y, 8.82);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(3.58, 32, 20), red);
  cap.scale.z = 0.31;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.54, 0.17, 8, 48), brass);
  plate.add(cap, rim);
  const pin = new THREE.SphereGeometry(0.3, 12, 10);
  for (let i = 0; i < 6; i++) {
    const rivet = new THREE.Mesh(pin, brass);
    rivet.position.set(2.73 * Math.cos(i * Math.PI / 3), 2.73 * Math.sin(i * Math.PI / 3), 1.14);
    plate.add(rivet);
  }

  plate.scale.setScalar(0.65);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.18, 8, 24), brass);
  loop.position.set(0, monster.lamp.y + 3.65, 4.1);
  stage.lampRig.add(loop);
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.69, 6.25, 6, 24), red);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.89, 7.96);
  for (const side of [-1, 1]) {
    const bolt = new THREE.Mesh(pin, brass);
    bolt.position.set(side * 3.1, 1.9, 8.54);
    stage.lampRig.add(bolt);
  }
  stage.lampRig.add(plate, bar);
  const contact = new THREE.MeshBasicMaterial({ map: glow, color: 0x100c0a, transparent: true, depthWrite: false });
  for (const [prop, width, depth, z] of [[stage.duck, 22, 16, 0], [stage.lampRig, 14, 18, 4]] as const) {
    const foot = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), contact);
    foot.rotation.x = -Math.PI / 2;
    foot.position.set(0, 0.05, z);
    prop.add(foot);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow, color: 0xffb55c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.58,
  }));
  halo.scale.set(12, 8, 1);
  halo.position.set(0, monster.lamp.y, -0.15);
  // Light spilling from the lens only reaches the nearby timber and the dolly.
  const spill = new THREE.PointLight(0xff9f45, 0, 22, 1.16);
  spill.position.set(0, monster.lamp.y, 0);
  stage.lampRig.add(halo, spill);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
    map: glow, color: 0xff9e46, opacity: 0.38, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  pool.rotation.x = -Math.PI / 2;
  stage.scene.add(pool);
  return { halo, spill, pool };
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

/** The ledge slides with the cat. Only the cat jumps, and only during a cheer. */
function travellingCat(stage: Stage) {
  const ledge = new THREE.Group(), rider = new THREE.Group(), meter = tabs();
  meter.group.position.set(CAT.seat.x, CAT.seat.y - 0.65, 5.5);
  rider.add(stage.cat);
  ledge.add(rider, meter.group);
  if (stage.catLedge) ledge.add(stage.catLedge);
  stage.scene.add(ledge);
  meter.group.visible = false;
  return {
    meter,
    place(x?: number) {
      stage.catVisible = meter.group.visible = x !== undefined;
      if (x !== undefined) ledge.position.x = x - CAT.seat.x;
      rider.position.y = 0;
    },
    hop(from: number, to: number, time: number) {
      const t = THREE.MathUtils.smoothstep(time, 0.08, 0.98);
      ledge.position.x = THREE.MathUtils.lerp(from, to, t) - CAT.seat.x;
      rider.position.y = Math.sin(Math.PI * t) * 5;
    },
    get x() { return ledge.position.x + CAT.seat.x; },
  };
}

export function nightSet(stage: Stage) {
  const { scene } = stage;
  dressFacade(scene, monster.wall);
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
  const cat = travellingCat(stage), marks = [tape(-1), tape(1)];
  const target = new THREE.Group();
  const glow = glowTexture();
  const lens = dressToys(stage, glow);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(w * 3.5, h * 3.25), new THREE.MeshBasicMaterial({
    color: 0xff8529, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, map: glow,
  }));
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.6, h + 0.6), new THREE.MeshBasicMaterial({ color: 0xffb643 }));
  spill.position.z = -0.32;
  target.add(spill, frame);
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
  scene.add(eye, ...marks.map(m => m.group), ...lights);
  return {
    skins: {
      'window-sleeper-asleep-1': asleep, 'window-sleeper-awake-1': awake,
      'window-sleeper-asleep-2': secondAsleep, 'window-sleeper-awake-2': secondAwake,
    },
    cat,
    setTarget(t?: Target) {
      cat.place(t?.catX);
      for (const m of marks) m.place(t?.band);
      lights.forEach((light, i) => {
        const room = t?.windows[i];
        light.visible = !!room;
        if (!room) return;
        const { x, y } = winCentre(room);
        light.position.set(x, y, 0.72);
      });
      beds.forEach(({ pane, meter }, i) => {
        const room = t?.sleepers[i];
        pane.visible = meter.group.visible = !!room;
        if (!room) return;
        const { x, y } = winCentre(room);
        pane.position.set(x, y, 0.72);
        meter.group.position.set(x, y - h / 2 - 0.82, 1.45);
      });
    },
    update(pair: Pair, reading: Reading, lit: boolean, scare: number, sleepers: Stir[], catMeter: Stir, time: number) {
      for (const m of marks) m.update(time);
      const pulse = 0.5 + 0.5 * Math.sin(time / 240);
      frame.material.color.setRGB(1.8 + scare, 0.52 + scare, 0.05 + 0.22 * scare);
      spill.material.opacity = 0.68 + 0.13 * pulse + 0.18 * scare;
      // Never change character in the middle of waking up if one pose failed to load.
      const variants = stage.artLoaded.includes('window-sleeper-asleep-2') && stage.artLoaded.includes('window-sleeper-awake-2') ? 2 : 1;
      sleepers.forEach((stir, i) => {
        const room = rooms[i % variants];
        beds[i].pane.material = stir.calm > 0 ? room.awake : room.asleep;
        beds[i].meter.update(stir);
      });
      cat.meter.update(catMeter);
      const gap = pair.lampZ - monster.duck.z;
      lens.pool.visible = lens.halo.visible = lit;
      lens.pool.position.set(monster.lamp.x, 0.08, monster.duck.z + 0.28 * gap);
      lens.pool.scale.set(116 * gap / pair.lampZ, gap * 1.42, 1);
      lens.spill.distance = Math.max(8, pair.lampZ - monster.duck.z - 5);
      lens.spill.intensity = lit ? 49 : 0;
      const e = reading.eye;
      eye.visible = lit && e.x > monster.wall.x0 && e.x < monster.wall.x1 && e.y < monster.wall.height;
      eye.position.set(e.x, e.y, eyeZ);
      eye.scale.setScalar(e.scale * (1.04 + 0.04 * pulse));
    },
  };
}
