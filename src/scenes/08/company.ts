import { plate } from './signs';
import { t as label } from '../../i18n';
import * as T from 'three';
import { glow, group, oval } from '../../kit/props/workshop';
import { clamp } from '../../sim/van/geometry';
import { smooth, mix, type Loading } from './load';
import { type Lorry } from './van';
import { service } from './service';
import { part, v, world } from './props';

const pulse = (age: number, period: number) => Math.sin(Math.PI * clamp(age / period)) ** 2;

// The spring is the duck's metronome, never a time limit. Its three
// eyelines are the open body, the bridge and the pocket watch.
export function company(l: Lorry, c: Loading) {
  const refill = service(l, c);
  const { driver, hat, clock, pan, sign } = l;
  const hand = part(clock, 'Long'),
    slow = part(clock, 'Short');
  const rain = part(hat, 'Rain'),
    button = part(pan, 'Button');
  const hatPin = hat.position.clone();
  const caught = plate(l.dock, v(), 7.69, 2.7, '#0c5066', '#fff6d7');
  const scoop = new T.Quaternion().setFromEuler(new T.Euler(0.54, -0.04, Math.PI));
  const orientation = new T.Quaternion();
  const tare = glow(pan, 0xff6531, ...pos(pan, 'Tare').toArray(), 4.3);
  const quill = group(driver, 0, 5.6, -4.4);
  const yellow = new T.MeshPhysicalMaterial({
    color: 0xffbd19,
    roughness: 0.34,
    clearcoat: 0.34,
    emissive: 0xff9b0b,
    emissiveIntensity: 0.22,
  });
  oval(quill, yellow, 2.6, 0, 0, 3.1, 1.32, 0.79);
  oval(quill, yellow, 5.8, 0.37, 0, 1.98, 0.65, 0.59);
  oval(quill, yellow, 4.8, -0.46, 0, 1.8, 0.74, 0.55);
  function pos(o: T.Object3D, n: string) {
    return o.worldToLocal(world(o, n));
  }
  const spray = group(driver);
  const blue = new T.MeshPhysicalMaterial({
    color: 0x4ac4fa,
    clearcoat: 0.87,
    roughness: 0.21,
    emissive: 0x085783,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.89,
  });
  const beads = Array.from({ length: 22 }, () => oval(spray, blue, 0, 0, 0, 0.26, 0.61, 0.25));
  const pops = Array.from({ length: 29 }, (_, i) =>
    oval(l.dock, blue, 0, 0, 0, 0.19 + (i % 3) * 0.042, 0.24 + (i % 2) * 0.14, 0.23)
  );
  const hide = [-1, 1].map((side) => {
    const wing = group(driver, 2.4, 7.4, side * 4.01);
    for (let i = 0; i < 3; i++)
      oval(wing, yellow, 2.2 + i * 0.85, 2.53, 0.1 * side, 1.18, 3.59 - 0.17 * i, 0.78).rotation.z = -0.34;
    return wing;
  });
  const flash = glow(l.dock, 0xffb52b, 0, 0, 0, 22);
  const lamp = glow(
    pan,
    0xff3728,
    ...pos(pan, 'Reading')
      .add(v(0, 0, 0.84))
      .toArray(),
    22
  );
  let turn = -0.43;
  return () => {
    const t = c.time,
      age = t - c.flap;
    const r = c.pouring,
      hit = !!r && r.spilled > 0.01;
    const overflow = !!r && r.target !== 'duck' && r.capacity < 250;
    const chosen = overflow && r?.target === 1 ? 1 : 0;
    const elapsed = r?.finished ? t - c.landed : -1;
    const hold = c.planning ? 5.34 : 3.65;
    const catching = overflow ? smooth((c.water - 137) / 58) * (1 - smooth((elapsed - hold) / 0.72)) : 0;
    const hop = overflow ? smooth((c.water - 91) / 91) * (1 - smooth((elapsed - hold - 0.7) / 0.91)) : 0;
    const drenched = hit && !c.returning && (!overflow || elapsed > hold + 0.45);
    l.kit.mass.write(label('van.plate.mass'));
    l.kit.zero.write(label('van.plate.zero'));
    const point = Math.floor(c.gesture);
    const pose = point < 0 ? 0 : pulse(c.gesture - point, 1);
    flash.visible = pose > 0.025;
    if (flash.visible) {
      const focus = [
        world(l.red),
        world(l.jug).add(v(0, 7, 0)),
        world(l.bag, 'Wind'),
        world(l.door, 'Grab'),
        v(-4, 40, 1),
        world(l.sign),
        world(l.kit.dial.frame),
      ][point];
      flash.position.copy(l.dock.worldToLocal(focus)).z -= 2;
      flash.material.opacity = 0.92 * pose;
    }
    const swap = c.swapTime;
    const leap = smooth(swap / 0.94) * (1 - smooth((swap - 3.21) / 1.21));
    const startled = t - Math.max(c.alarm, c.swapped + 6.26);
    const alarm =
      c.swapping || hop || c.gesture >= 0 || !c.panic || c.shooting
        ? 0
        : smooth(startled / 0.35) * (1 - smooth((startled - 1.66) / 0.44));
    const cover = Math.max(alarm, smooth((c.gesture - 5.73) / 0.27) * (1 - smooth((c.gesture - 6.64) / 0.36)));
    const signPulse = Math.max(
      point === 5 || point === 6 ? pose : 0,
      pulse(t - c.signAt, 1.05),
      c.panic ? 0.4 + 0.6 * Math.sin(6.2 * t) ** 2 : 0
    );
    const flashAmt = signPulse * 2.1;
    l.kit.dial.read(c.grams, !c.scaleBusy, flashAmt);
    lamp.visible = signPulse > 0.02;
    lamp.material.opacity = signPulse * 0.49;
    l.kit.rim.visible = signPulse > 0.02;
    const honk = pulse(t - c.honk, 0.83);
    l.kit.handle.rotation.z = honk * 0.32;
    const wobble = pulse(age, 0.95),
      bounce = Math.sin(age * 15) * wobble;
    const jolt =
      c.shooting === 'over'
        ? pulse(c.film - 1.77, 2.1)
        : c.onDock
          ? pulse(c.film - 0.74, 1.52)
          : pulse(t - c.blast, 1.18);
    const look =
      c.briefing > 0 ||
      hop > 0 ||
      (point >= 0 && point <= 4) ||
      c.shooting === 'barrier' ||
      c.unloading ||
      c.swapping ||
      c.filling ||
      (c.shooting === 'spill' && c.film > 4.9) ||
      c.panic;
    turn = mix(turn, look ? -2.65 : -0.44, 0.24);
    driver.rotation.y = turn + Math.sin(t * 2.29) * 0.062 + 0.21 * bounce + 0.28 * honk;
    const nope = t - c.rejectedClap;
    driver.rotation.y += 0.63 * Math.sin(21 * nope) * pulse(nope, 1.15);
    driver.rotation.z =
      0.022 * Math.cos(t * 2.86) +
      0.18 * bounce +
      (point === 4 ? 0.29 : -0.11) * pose -
      0.43 * jolt -
      0.2 * leap +
      0.32 * cover;
    driver.position.copy(l.seat);
    driver.position.y += 0.095 * Math.sin(t * 3.65) + wobble * 2.1 + pose * 0.88 + jolt * 3 + 1.21 * honk;
    if (hop) {
      const meet = world(l.tanks[chosen].tank, 'Inlet').add(v(chosen ? 21.61 : 15.81, -10.67, 3.85));
      driver.position.lerp(l.truck.worldToLocal(meet), hop);
      driver.position.y += 9.65 * Math.sin(hop * Math.PI);
      driver.rotation.z += 0.15 * Math.sin(hop * Math.PI) - 0.18 * catching;
    }
    if (c.swapping) {
      const dock = l.truck.worldToLocal(world(l.slot, 'Stop')).add(v(16.33, -7.36, 11.83));
      driver.position.lerp(dock, leap);
      driver.position.y += 10.23 * Math.sin(leap * Math.PI) + 1.3 * pulse(swap - 1, 0.68);
    }
    refill();
    l.key.rotation.y = t * 2.72 + 2 * wobble + Math.PI * 2 * smooth((t - c.clockAt) / 0.67);
    const reach = Math.max(catching, point === 6 ? 0 : pose, leap, c.shooting === 'spill' && c.film >= 5 ? 1 : 0);
    quill.visible = reach > 0.025;
    quill.position.z = turn < -1.58 ? -4.4 : 4.4;
    quill.rotation.z = point >= 0 ? [-0.38, -0.97, -0.65, 0.44, 0.89, 0.25, 0][point] : catching ? 0.66 : 0.13;
    quill.scale.set(Math.sqrt(reach) * (leap ? 1.31 : 1.56), 1, 1);
    for (const wing of hide) {
      wing.visible = cover > 0.01;
      wing.scale.setScalar(cover);
    }
    hand.rotation.z = -t * 0.234 - 2 * Math.PI * smooth((t - c.clockAt) / 0.87);
    slow.rotation.z = hand.rotation.z / 12;
    clock.rotation.z = 0.047 * Math.sin(t * 2.32) + 0.4 * pulse(t - c.clockAt, 1.05) + (point === 5 ? 0.23 * pose : 0);
    sign.rotation.z = signPulse * 0.096 * Math.sin(t * 12);
    sign.scale.setScalar(1 + 0.095 * signPulse);
    button.position.z = 3.493 - 0.36 * (c.held === 'tare' ? 1 : pulse(t - c.flashed, 0.25));
    tare.visible = (!c.zero && c.wants) || t - c.flashed < 0.69;
    tare.material.opacity = c.zero ? smooth(1 - (t - c.flashed) / 0.69) : 0.5 + 0.45 * Math.sin(t * 6);
    l.weigh(c.scaleBusy ? '– – g' : c.grams + ' g');
    const bump = 1 + 0.037 * pulse(t - c.weightAt, 0.55);
    pan.scale.set(1, bump, 1);

    // With the narrow tank full, the driver reaches out with his upturned
    // cap. The excess rain lands there and follows him home.
    hat.position.copy(hatPin);
    hat.position.y -= drenched ? 1.38 : 0;
    hat.position.y += jolt * 4.8;
    hat.rotation.set(0, 0, 0.082 + 0.083 * Math.sin(t * 3.91));
    if (catching) {
      const lip = world(l.tanks[chosen].tank, 'Inlet');
      const target = lip.clone().add(v(chosen ? 10.82 : 5.02, -3.08, 7.95));
      hat.position.lerp(driver.worldToLocal(target), catching);
      // Tip the open side toward the audience. The imported cap's
      // crown faces +Y in its own space, and the driver faces left.
      driver.getWorldQuaternion(orientation).invert().multiply(scoop);
      hat.quaternion.slerp(orientation, catching);
    }
    rain.visible = hit && catching > 0.46;
    rain.scale.y = Math.max(0.015, Math.min(1, (r?.spilled ?? 0) / 50));
    rain.position.y = 0.48 + rain.scale.y * 0.57;
    caught.frame.visible = rain.visible && !c.returning && !!r?.finished;
    if (caught.frame.visible) {
      caught.frame.position.copy(l.dock.worldToLocal(world(hat, 'Catch'))).add(v(0, -3.35, 4.79));
      caught.write(Math.round(r!.spilled) + ' mL');
    }
    const from = world(l.tanks[chosen].tank, 'Inlet'),
      to = world(hat, 'Catch');
    pops.forEach((m, i) => {
      m.visible = hit && overflow && !c.returning && elapsed < 0.61;
      if (!m.visible) return;
      const s = (t * 2.31 + i / 29) % 1;
      const place = from.clone().lerp(to, s);
      place.y += 2.2 * Math.sin(s * Math.PI);
      place.z += Math.cos(i * 3.13) * 0.33;
      m.position.copy(l.dock.worldToLocal(place));
    });
    spray.visible = drenched && elapsed < (overflow ? hold + 3.78 : 3.4);
    if (drenched)
      beads.forEach((bead, i) => {
        const f = (t * 1.32 + i / 22) % 1,
          a = i * 2.399;
        bead.position.set(2.8 + Math.cos(a) * (4.25 + f * 3), 16 + 4 * f - f * f * 19, Math.sin(a) * (4.32 + f * 3));
        bead.rotation.z = 0.38 * Math.cos(a);
        bead.scale.set(0.21 + 0.17 * f, 0.25 + 0.64 * f, 0.25);
      });
  };
}
