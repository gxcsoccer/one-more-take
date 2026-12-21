import { t as label } from '../../i18n';
import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { box, brass, group } from '../../kit/props/workshop';
import { clamp } from '../../sim/van/geometry';
import { airML, bootML } from '../../sim/van/units';
import { lettering, part, v, world, type Hang } from './props';
import { cup, foot, pack, scale, type Lorry } from './van';
import { plate } from './signs';
import { carried } from './hands';
import { mix, smooth, type Loading } from './load';
import { plumbing } from './water';
import { covers } from './covers';

function windTrails(l: Lorry, c: Loading) {
  const air = group(l.dock);
  // Flexible hose from the red wheel to the actual selected inlet.
  const hose = new T.CubicBezierCurve3(v(), v(), v(), v());
  const links = Array.from({ length: 34 }, (_, i) => {
    const collar = i < 2 || i >= 32;
    const part = new T.Mesh(
      new T.CylinderGeometry(collar ? 0.59 : 0.34, collar ? 0.59 : 0.34, 1, 10),
      new T.MeshStandardMaterial({ color: collar || i % 7 === 1 ? 0xfcc368 : 0x08766e, roughness: 0.34 })
    );
    air.add(part);
    return part;
  });
  const along = v(0, 1, 0);
  const ribbon = new T.MeshBasicMaterial({ color: 0xbbfff1, transparent: true, opacity: 0.9, depthWrite: false });
  // Air moves in every direction in the tank. No rising round bubbles.
  const shape = new T.Shape();
  shape.moveTo(-1.2, -0.18);
  for (const [x, y] of [
    [0, -0.18],
    [0, -0.58],
    [0.93, 0],
    [0, 0.58],
    [0, 0.18],
    [-1.2, 0.18],
  ])
    shape.lineTo(x, y);
  const arrow = new T.ShapeGeometry(shape);
  ribbon.side = T.DoubleSide;
  const flecks = Array.from({ length: 15 }, () => {
    const m = new T.Mesh(arrow, ribbon);
    m.renderOrder = 8;
    air.add(m);
    return m;
  });
  return () => {
    const shot = c.breeze;
    air.visible = !!shot;
    if (!shot) return;
    const t = c.time - shot.start;
    const tank = l.tanks[shot.bay].tank;
    const base = world(tank, 'Base'),
      valve = world(l.kit.wheel);
    hose.v0.copy(l.dock.worldToLocal(valve));
    hose.v3.copy(l.dock.worldToLocal(world(tank, 'Inlet')));
    hose.v1.copy(hose.v0).add(v(20.91, 18.42, -6.13));
    hose.v2.copy(hose.v3).add(v(15.24, 15.7, 7.24));
    let previous = hose.v0;
    links.forEach((link, i) => {
      const next = hose.getPoint((i + 1) / links.length);
      const section = next.clone().sub(previous);
      link.position.copy(previous).lerp(next, 0.5);
      link.quaternion.setFromUnitVectors(along, section.clone().normalize());
      link.scale.y = section.length() + 0.14;
      previous = next;
    });
    const { height, width, capacity } = c.tanks[shot.bay];
    const opening = shot.open === undefined ? -1 : c.time - shot.open;
    const back = shot.back === undefined ? -1 : c.time - shot.back;
    const open = smooth(opening / 1.39);
    const full = shot.released ? 1 : c.wind.filled / capacity;
    ribbon.opacity = 0.88 * (1 - open);
    flecks.forEach((mesh, i) => {
      const f = i / flecks.length,
        enter = smooth((t - 0.27 * f) / 0.65) * (1 - smooth((back - 0.23 * f) / 0.61)),
        fly = smooth((opening - f * 0.41) / 1.09);
      const swirl = t * 3 + i * 2.4;
      const inside = base
        .clone()
        .add(
          v(
            (Math.sin(swirl) * width * 0.412 + Math.sin(i * 15) * fly * 6) * scale,
            height * (0.5 + 0.387 * Math.sin(i * 5.29 + t * 1.63) * full) * scale + fly * 21,
            1.57 + Math.sin(i) * 0.51 + fly * 5
          )
        );
      const point = hose.getPoint(clamp(enter / 0.64));
      mesh.position.copy(point.lerp(l.dock.worldToLocal(inside), smooth((enter - 0.64) / 0.36)));
      mesh.rotation.z =
        enter < 0.73 ? 1.84 : fly > 0 ? 1.57 : Math.atan2(Math.cos(i * 5.29 + t * 1.63), Math.cos(swirl));
      mesh.scale.setScalar(0.72 + (i % 4) * 0.09 + fly * 0.56);
    });
  };
}

export function cargo(stage: Stage, l: Lorry, c: Loading, hang: Hang) {
  const { bag, tray, gauge } = l,
    home = tray.position.clone();
  const bar = part(tray, 'Bar'),
    needle = part(gauge, 'Pointer'),
    seal = part(bag, 'Seal');
  const rails = [part(tray, 'RailL'), part(tray, 'RailR')];
  const water = plumbing(l, c, hang),
    air = windTrails(l, c);
  const uncover = c.lesson && covers(l, c.lesson);
  const tag = hang(l.red.parent!, 'slip', 'Pin');
  lettering(tag, 'Print', bootML + ' mL');
  tag.scale.setScalar(1.04);
  const heel = [
    [6.36, 0],
    [5.88, 4.21],
    [6.2, 2.34],
    [5.58, -4.12],
  ];
  const onSet = (o: T.Object3D) => o !== l.copper || c.other;
  const clampHome = l.kit.wheel.position.clone();
  const bench = group(l.red.parent!, -12, 7.38, 35);
  box(bench, 0x16413e, 0, 0, 0, 35.8, 1.17, 10.65, 0.4);
  box(bench, brass, 0, 0.24, 5.38, 35.7, 0.36, 0.18);
  // Write the two rows here, on the now empty place on the mat. The
  // third van opens this same child's record, even after a reload.
  const notebook = group(l.red.parent!, pack.x, 2.92, pack.z);
  notebook.rotation.set(-0.83, -0.12, 0.01);
  const entries = [3.37, 0, -3.13].map((y, i) =>
    plate(notebook, v(0, y, 0), 12.79, 3.12, i ? '#ffedcb' : '#123836', i ? '#352216' : '#ffeabf')
  );
  entries[0].write('mL    |    g');
  const solid = plate(l.red.parent!, v(), c.lesson ? 14.4 : 6.97, 2.45, '#803326', '#ffe9be');
  const copper = plate(l.copper, v(), 9.64, 2.42, '#773c18', '#fff4d1');
  const liquid = plate(l.jug, v(0, 0.98, 3.63), 10.7, 2.37, '#0a5367', '#ffe9be');
  const gas = plate(l.bag, v(0, 1.55, 3.92), 11.6, 2.45, '#0b554b', '#ffe9be');
  const charge = plate(l.bag, v(0, 5, 3.91), 9.51, 2.7);
  const pressLabel = plate(bar, v(0, 1.37, 1.35), 8.47, 2.4, '#813526', '#fff2ce');
  const weight = plate(l.dock, v(), 6.48, 2.66, '#09413a', '#fff5ca');
  const doorSwing = (s: number) => Math.sin(s * 13) * smooth(1 - s / 0.64);
  return (dt: number) => {
    const t = c.time,
      g = c.grip;
    const follow = 1 - Math.exp(-dt * 14);
    const held = (item: 'red' | 'copper' | 'bag' | 'jug') => g?.role === item && g.displaced && !g.pinched;
    function drag(o: T.Object3D, y: number, z = 52) {
      const p = carried(c);
      o.position.copy(stage.frontPoint(p.x, p.y, z)).sub(v(0, y, 0));
    }
    const film = c.film;
    const puff = c.shooting === 'balloon' ? smooth((film - 0.94) / 0.34) * (1 - smooth((film - 2.14) / 1.15)) : 0;
    const push = c.onDock ? smooth((film - 0.58) / 0.52) * (1 - smooth((film - 2.41) / 0.39)) : 0;
    const caught = c.air === 'out' && !c.locked;
    const jam = caught ? clamp(c.gate / 0.135) : 0;
    const bagPress = Math.max(jam, push);
    l.lower(c.onDock ? push * c.obstruction : c.gate);
    l.kit.pull.rotation.z = 0.055 * doorSwing(t - c.snag) - 0.143 * puff;
    const unload = smooth(((c.retake?.age ?? 0) - 1.49) / 1.14);
    const fling = c.unloading ? Math.sin(unload * Math.PI) : 0;
    const play = !c.planning || !!c.run || !!c.shooting;
    const named = c.run && c.booking.slips[c.run.bootTicket];
    const miscast = !!c.run && named !== 'slot';
    const berth = world(l.tanks[named === 'tall' ? 0 : 1].tank, 'Inlet').add(v(3.76, 1.48, 7.8));
    tag.visible = solid.frame.visible = false;
    const deck = l.balancePan;
    notebook.visible = c.wave === 1 && c.demo === undefined && c.air !== 'table' && !c.shooting && c.eye < 0.65;
    if (notebook.visible) {
      for (const i of [0, 1]) {
        const row =
          i === 1 && !c.firstPair && c.air === 'out'
            ? { ml: c.wind.volume, grams: c.bagGrams }
            : (c.firstPair ?? c.samples)[i];
        entries[i + 1].write(row ? row.ml + '  |  ' + row.grams : '–    |    –');
      }
    }
    const weighing = c.demo === 2;
    bench.visible = weighing || c.demo === 1;
    bench.position.x = weighing ? -7.84 : -16.9;
    bench.position.y = weighing ? 8.82 : 8.58;
    bench.scale.x = weighing ? 1.08 : 0.34;
    if (weighing) deck.foot.position.set(-20.1, 9.4, 35);
    deck.foot.visible =
      !c.lesson &&
      (weighing || c.demo === undefined) &&
      !c.planning &&
      (!c.shooting || c.onDock || (c.shooting !== 'bridge' && c.film > 6.91)) &&
      c.eye < 0.5;
    deck.dish.position.y = mix(deck.dish.position.y, 2.4 - c.panGrams / 410, follow);
    const rattle = c.held === 'pan' ? Math.sin(c.age * 18) : doorSwing(t - c.panAt);
    deck.dish.rotation.z = 0.14 * rattle;
    deck.dish.position.y += Math.abs(rattle) * 0.09;
    deck.write(c.panGrams + ' g');
    solid.write(label('van.plate.solid') + (c.lesson ? '  ·  ' + bootML + ' mL' : ''));
    if (c.lesson && c.lesson.solid === 1 && !c.boot && !held('red')) {
      solid.frame.visible = true;
      solid.frame.position.copy(foot).add(v(1.32, -4.41, 9.24));
      solid.frame.rotation.x = -0.21;
    }
    liquid.write(label('van.plate.liquid'));
    gas.write(label('van.plate.gas'));
    copper.write(label('van.plate.copper'));
    copper.frame.visible =
      !c.planning && c.boot !== 'copper' && c.other && !held('copper') && !c.shooting && c.demo === undefined;
    if (copper.frame.visible) {
      copper.frame.position.copy(l.copper.worldToLocal(world(l.copper).add(v(0.1, 1.77, 3.96))));
      copper.frame.quaternion.copy(l.copper.getWorldQuaternion(new T.Quaternion())).invert();
    }
    pressLabel.write(label('van.plate.lid'));
    liquid.frame.visible = c.eye < 0.1 && (!c.pouring || (c.pouring.finished && t - c.landed > 0.74));
    const lidded = c.planning && c.air !== 'table';
    const vessel = l.tanks[c.bagBay];
    l.lids.forEach(({ lid, name, rest, vessel: tank }, i) => {
      const pressing = lidded && i === c.bagBay;
      name.write(label('van.plate.lid'));
      lid.position.y = rest + (pressing ? tank.height * (c.wind.volume / tank.capacity - 1) : 0);
      lid.rotation.x = c.pouring?.target === i ? -1.47 : pressing ? 0 : -0.27;
    });
    const launched = c.retake?.weighing && c.retake.age >= 1.49 && c.retake.age < 2.64;
    for (const [i, id] of (['red', 'copper'] as const).entries()) {
      const o = l[id],
        aboard = c.boot === id,
        carrying = held(id);
      o.visible =
        play &&
        onSet(o) &&
        (!c.planning || (c.run ? id === c.run.boot : aboard)) &&
        (!c.shut || !aboard || c.gate < 0.95);
      const angle = c.turns[id] + (id === 'red' && g?.role === 'turn' ? g.rotation : 0);
      const turn = (angle * Math.PI) / 2;
      const size = aboard && !carrying ? scale : 1;
      const sizeNow = mix(o.scale.x, size, follow);
      o.scale.setScalar(sizeNow);
      const slot = world(l.slot, 'Stop');
      if (!c.seated) slot.z += (10.23 + push * 5.25) * scale;
      const step = ((c.turns[id] % 4) + 4) % 4;
      const [bottom, contact] = heel[step];
      const place = id === 'red' ? foot.clone() : v(-4.03, bottom, 48.25);
      place.y = bottom + (g?.role === 'turn' ? 2.4 * Math.sin(g.rotation * Math.PI) : 0);
      if (weighing) place.set(id === 'red' || c.onPan ? -6.91 : 5.83, bottom + 9.41, 35);
      if (c.onPan === id) place.copy(world(deck.dish)).add(v(0, bottom + 0.48, 0));
      if (c.planning && !aboard && c.run?.cue === 'heel') o.scale.setScalar(smooth(c.run.age / 0.37));
      if (carrying) drag(o, 0, 39.3);
      else if (c.lesson?.recoil && id === 'red') {
        const f = c.lesson.recoil;
        o.position.copy(place).lerp(slot, f);
        o.position.y += Math.sin(Math.PI * f) * 6.32;
        o.position.z += Math.sin(Math.PI * f) * 11.65;
      } else if (launched && id === c.retake?.boot) {
        o.position.copy(slot).lerp(place, unload);
        o.position.y += 12 * fling;
      } else if (c.planning && miscast && c.run) {
        const f = c.run.fault ? 1 - smooth((c.run.retreat - 0.21) / 0.92) : smooth((c.run.age - 0.36) / 0.85);
        o.position.copy(place).lerp(berth, f);
        o.position.y += 5.8 * Math.sin(Math.PI * f);
        // The rigid toe hits the rim. It cannot flatten to follow the tank.
        if (c.run.holding) o.position.y += Math.abs(Math.sin(c.run.age * 5.18)) * 2.8;
        o.rotation.y = c.run.holding ? Math.sin(c.run.age * 14) * 0.34 : doorSwing(c.run.age);
        if (c.run.fault) o.scale.setScalar(1 - smooth((c.run.retreat - 1.38) / 0.76));
      } else if (c.planning && c.run?.cue === 'heel') {
        const f = smooth((c.run.age - 0.32) / 0.93);
        o.position.copy(place).lerp(slot, f);
        o.position.y += 6 * Math.sin(Math.PI * f);
      } else o.position.lerp(aboard ? slot : place, c.shooting ? 1 : follow);
      // The boot swings from the hand until the heel meets the stop.
      const free = !c.lesson && carrying && g!.hover !== 'slot' ? 0.431 : 0;
      const tilt = aboard && !c.seated ? 0.06 * doorSwing(t - c.snag) + 0.14 * push : 0;
      o.rotation.y = mix(o.rotation.y, aboard && !c.seated ? -0.55 : 0, follow);
      o.rotation.x = mix(o.rotation.x, aboard && !c.seated ? -0.39 : 0, follow);
      o.rotation.z = g?.role === 'turn' ? turn : mix(o.rotation.z, turn + free, follow) + tilt;
      if (Math.abs(o.rotation.z - turn) < 0.0004) o.rotation.z = turn;
      if (launched && id === c.retake?.boot) o.rotation.z += fling * 0.36;
      l.shadows[i].visible = o.visible && !aboard && c.onPan !== id;
      l.shadows[i].position.set(o.position.x + contact, 0, o.position.z);
      if (
        c.demo === undefined &&
        !aboard &&
        !carrying &&
        o.visible &&
        id === 'red' &&
        c.onPan !== id &&
        !c.planning &&
        !c.shooting &&
        !c.lesson
      ) {
        tag.visible = true;
        tag.position.copy(o.position).add(v(0.3, -3.36, 3.44));
        solid.frame.visible = true;
        solid.frame.position.copy(o.position).add(v(0.03, 2.44, 3.57));
        tag.rotation.z = 0.086;
      }
    }
    const out = c.air === 'out';
    const shot = c.breeze;
    const transfer = shot ? smooth((t - shot.start) / 0.5) : 0;
    const returnAir = shot?.back === undefined ? 0 : smooth((t - shot.back) / 0.88);
    const airRatio = c.wind.volume / airML;
    const fraction = shot ? mix(1, airRatio, transfer * (1 - returnAir)) : airRatio;
    const breath = c.air === 'table' && !c.breeze && !c.locked && !c.held ? 0.014 * Math.sin(t * 3.2) : 0;
    const ratio = Math.max(0.115, fraction + breath + puff * 0.41 - bagPress * 0.24);
    gas.frame.visible = c.air === 'table' && !shot && !c.pumping && !c.flat && ratio > 0.46;
    const squeeze = c.air === 'table' && (c.held === 'bag' || c.wind.compression > 0);
    charge.frame.visible = !shot && (c.pumping || c.flat || squeeze || (lidded && !c.shut));
    charge.frame.position.y = squeeze ? 9.6 * ratio + 1.67 : Math.max(1.31, 4.61 * ratio);
    charge.write(c.wind.volume + ' mL');
    seal.scale.set(
      1 + 0.11 * bagPress + 0.08 * puff,
      ratio,
      1 / ((1 + 0.11 * bagPress) * (1 - 0.24 * bagPress)) + 0.75 * puff
    );
    l.kit.wheel.position.copy(clampHome);
    l.kit.wheel.position.y = Math.max(1.53, l.kit.wheel.position.y * ratio);
    l.kit.wheel.position.z *= seal.scale.z;
    l.kit.wheel.rotation.z = transfer * 2.35 - 2.35 * returnAir + smooth((t - c.pumped) / 0.5) * Math.PI;
    l.kit.wheel.visible = c.air === 'table';
    // The extended tray rises on its runners so the lower edge of
    // the uncompressed bag stays above the rim of the water tank.
    tray.position.y = mix(tray.position.y, home.y + (out && !lidded && c.demo === undefined ? 3.1 : 0), follow);
    tray.position.z = mix(tray.position.z, home.z + (out ? 8.9 : 0), follow);
    const rise = out ? ratio * 9.6 : 5.76;
    bar.position.y = 6.029 + rise - 5.76;
    needle.position.y = 9.843 + rise - 9.6;
    for (const rail of rails) rail.scale.y = (rise + 0.227) / 5.987;
    const catchIt = c.locked ? 1 : c.wind.compression * 0.66;
    l.kit.hook.rotation.z = mix(l.kit.hook.rotation.z, (1 - catchIt) * 1.77, follow);
    l.kit.latch.scale.setScalar(out ? 1.1 : 0.81);
    l.kit.latch.visible = c.gate < 0.3;
    pressLabel.frame.visible = out && !puff;
    gauge.visible = out && !puff;
    l.pointerCard.position.set(3.16 - gauge.position.x, rise * 0.5 + 0.28, 1.76);
    l.pointerCard.scale.setScalar(0.99);
    l.volumeLabel(c.wind.volume + ' mL');
    const free = pack.clone();

    // Close the shelf with the shutter. It cannot poke through the slats.
    l.tray.visible = l.shelf.visible = !c.planning && (!c.lesson || c.lesson.gas > 0) && c.gate < 0.94;
    weight.frame.visible = !c.shooting && !c.planning && !c.shut && (out || !!shot) && c.eye < 0.1;
    if (weight.frame.visible) {
      const here = shot
        ? world(l.tanks[shot.bay].tank, 'Full').add(v(shot.bay ? 3.08 : 0, shot.bay ? -0.18 : -3.85, 4.5))
        : world(l.pointerCard).add(v(-7.04, 0, 0.07));
      weight.frame.position.copy(l.dock.worldToLocal(here));
      weight.write(c.bagGrams + ' g');
    }
    const size = c.air === 'table' ? 1 : scale;
    bag.scale.setScalar(mix(bag.scale.x, size, follow));
    const shelf = lidded ? world(vessel.tank, 'Base') : world(tray, 'Bag');
    if (lidded) {
      const tank = c.tanks[c.bagBay];
      bag.scale.set(
        (vessel.span - 0.3) / 12.8,
        (tank.height * scale * airML) / (9.6 * tank.capacity),
        vessel.depth / 8
      );
      charge.frame.visible = out;
      charge.frame.scale.set(1 / bag.scale.x, 1 / bag.scale.y, 1);
      charge.frame.position.y = ratio * 9.6 + 4.91 / bag.scale.y;
      charge.frame.position.z = 5.4;
    } else charge.frame.scale.setScalar(1);
    if (held('bag') && !c.breeze && !c.flat) drag(bag, 4.8 * ratio, 42);
    else if (launched) {
      bag.position.copy(shelf).lerp(free, unload);
      bag.position.y += 7.12 * fling;
    } else bag.position.lerp(c.air === 'table' ? free : shelf, c.shooting ? 1 : follow);
    if (out && puff) bag.position.z += puff * 4;
    bag.visible =
      play && (!c.shut || c.gate < 0.94) && (!c.planning || c.run?.cue === 'wind' || !!c.breeze || c.air !== 'table');
    l.shadows[2].visible = bag.visible && c.air === 'table';
    l.shadows[2].position.set(bag.position.x, 0, bag.position.z);
    air();
    water(dt);
    if (!c.pouring || (c.pouring.finished && t - c.landed > 0.72)) {
      const dest = cup.clone();
      if (c.demo === 1) dest.set(-16.91, 9.17, 35);
      if (c.glass) dest.copy(world(l.pan, 'Reading')).add(v(-9.54, 1.82, 3.01));
      if (held('jug')) drag(l.jug, 7.65, 39.7);
      else l.jug.position.lerp(dest, c.reading ? 1 : follow);
    }
    l.shadows[3].visible = l.jug.visible && !c.glass && (!c.pouring || c.pouring.finished);
    l.shadows[3].position.set(l.jug.position.x, 0, l.jug.position.z);
    l.spills.visible = false;
    uncover?.(!!c.lesson);
  };
}
