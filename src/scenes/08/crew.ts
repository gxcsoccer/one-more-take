import * as T from 'three';
import { group, oval } from '../../kit/props/workshop';
import { type Loading, smooth } from './load';
import { v, world } from './props';
import type { Lorry } from './van';

// Grip a moving prop by its actual contact point, including while the
// camera is following the van. The forewing points from shoulder to tip.
export function wing(parent: T.Object3D) {
  const joint = group(parent);
  const feather = oval(joint, 0xffbf21, 0, 0, 0, 1, 1.4, 1.3);
  const thumb = oval(joint, 0xffbf21, 0, 0, 0, 0.92, 1.54, 1.06);
  const along = v(1, 0, 0);
  return (duck: T.Object3D, tip?: T.Vector3, amount = 1) => {
    joint.visible = !!tip && amount > 0.02;
    if (!tip || !joint.visible) return;
    const shoulder = duck.localToWorld(v(1.48, 6.57, -3.44));
    const reach = tip.clone().sub(shoulder);
    const half = Math.min(6.46, reach.length() / 2) * amount;
    joint.position.copy(shoulder).addScaledVector(reach.normalize(), half);
    joint.quaternion.setFromUnitVectors(along, reach);
    feather.scale.set(half + 0.55 * amount, 1.38 * amount, 1.14 * amount);
    thumb.position.x = half;
    thumb.scale.setScalar(1.24 * amount);
  };
}

// The driver's feet and props use the same tabletop coordinates. Hold
// the empty deck in view before pressing the red button and reloading.
export function crew(l: Lorry, c: Loading) {
  const { driver, truck } = l;
  const reach = wing(l.jug.parent!);
  const point = wing(l.jug.parent!);
  const at = (feet: T.Vector3, f: number, lift = 9) => {
    driver.position.lerp(truck.worldToLocal(feet), f);
    driver.position.y += Math.sin(f * Math.PI) * lift;
    driver.rotation.y += (-2.62 - driver.rotation.y) * f;
    driver.rotation.z -= 0.12 * f;
  };
  return () => {
    reach(driver);
    point(driver);
    const grab = world(l.kit.pull);
    const zero = world(l.pan, 'Tare');
    const task = c.retake;
    if (c.briefing) {
      // Sweep from the paper to the truck without choosing a load.
      const from = world(l.pan, 'Reading').add(v(13.9, 0.56, 19.95));
      const to = world(l.slot, 'Stop').add(v(5.1, -3.4, 7.6));
      const show = smooth(((c.idle % 12) - 2.7) / 0.94);
      const tip = from.clone().lerp(to, show);
      const feet = tip.clone().add(v(9.42, -2.7, 3.4));
      feet.y = Math.max(0.39, feet.y);
      at(feet, c.briefing, 6.9);
      tip.y += 0.61 * Math.sin(c.idle * 5.3);
      reach(driver, tip, c.briefing);
      return;
    }
    if (task?.weighing) {
      const t = task.age;
      const enter = smooth(t / 0.56),
        settle = smooth((t - 0.79) / 1.55);
      const lift = smooth((t - 7.74) / 1.4);
      const back = smooth((t - 9.96) / 1.37);
      const f = enter * (1 - back);
      const feet = grab.clone().add(v(9.4, -6.6, 2.5));
      feet.lerp(zero.clone().add(v(8.72, 6.11, 3.62)), settle);
      feet.lerp(world(l.tray, 'Bag').add(v(10.51, -2.77, 8.45)), lift);
      at(feet, f);
      const push = smooth((t - 4.24) / 0.59) * (1 - smooth((t - 5.17) / 0.82));
      const stop = zero.clone().add(v(-2.78, 8.18, 6.8));
      const tip = grab.clone().lerp(stop, settle).lerp(zero, push);
      if (t > 1.31 && t < 2.81) {
        const grip = smooth((t - 1.31) / 0.38) * (1 - smooth((t - 2.21) / 0.6));
        tip.lerp(world(l.bag).add(v(5.2, 6.38, 1.06)), grip);
      }
      tip.lerp(world(l.tray, 'Press').add(v(4.18, 0, 0)), lift);
      reach(driver, tip, f);
      return;
    }
    if (c.refusing || (c.lesson && c.lesson.start < c.lesson.release + 0.57)) {
      const no = c.refusing;
      const t = no ? c.refusalAge : c.lesson!.start;
      const f = no
        ? smooth(t / 0.37) * (1 - smooth((t - 3.47) / 0.5))
        : smooth((t - 0.08) / 0.72) * (1 - smooth((t - c.lesson!.release) / 0.57));
      const tap = no ? 1 : smooth((t - c.lesson!.tap + 0.28) / 0.28);
      // Stay above the dial. Both the changing number and needle are
      // visible underneath the driver as the wing lands on the switch.
      at(zero.clone().add(v(8.57, 6.3, 3.22)), f, 4.23);
      const stop = zero.clone().add(v(0, 3.61 * (1 - tap), 1.62));
      reach(driver, stop, f);
      if (no) {
        driver.rotation.y += 0.4 * Math.sin(t * 14) * f;
        const load = c.shut
          ? world(l.kit.pull)
          : c.boot
            ? world(l.slot, 'Stop')
            : c.breeze
              ? world(l.tanks[c.breeze.bay].tank, 'Full')
              : c.air !== 'table'
                ? world(l.bag, 'Wind')
                : c.glass
                  ? world(l.jug, 'Grip')
                  : world(l.tanks[c.pouring?.target === 0 ? 0 : 1].tank, 'Full');
        point(driver, load.add(v(0, 0.46 * Math.cos(6 * t), 4)), f);
      }
      return;
    }
    if (c.lesson?.shutting) {
      const age = c.lesson.shutting;
      const f = smooth(age / 0.64) * (1 - smooth((age - 1.99) / 0.79));
      at(grab.clone().add(v(9.4, -5.63, 3.36)), f, 6.8);
      reach(driver, grab, f);
      return;
    }
    if (c.onDock || c.run?.cue === 'door' || c.run?.opening !== undefined) {
      const age = c.onDock ? c.film : c.run!.opening !== undefined ? c.time - c.run!.opening : c.run!.age;
      const f = smooth(age / 0.54) * (1 - smooth((age - (c.onDock ? 2.73 : 1.57)) / 0.88));
      at(grab.clone().add(v(9.4, -6, 3.3)), f, 6.8);
      reach(driver, grab, f);
      return;
    }
    if (task?.cause === 'spill' && !c.returning && c.pouring && !c.pouring.finished) {
      const hand = world(l.jug, 'Grip');
      const f = smooth(c.pouring.time / 0.68) * (1 - smooth((c.pouring.time - 2.66) / 1.03));
      at(hand.clone().add(v(8.87, -7.07, 3.81)), f, 7.15);
      reach(driver, hand, f);
      return;
    }
    if (c.inviteTare) {
      // This time it is the child's switch. Hop back, point and
      // withdraw the wing. Leave a gap even at the nearest fingertip.
      const beat = c.time % 3.8;
      const pointOut = smooth((beat - 0.65) / 0.61) * (1 - smooth((beat - 2.17) / 0.69));
      const step = smooth(c.time / 0.94);
      const feet = zero.clone().add(v(10.9 + 4.6 * step, 9.9 + 2.1 * step, 2.34));
      feet.y += 3.27 * Math.sin(Math.PI * step) + 0.39 * Math.sin(beat * 3.32);
      at(feet, 1, 0);
      driver.rotation.z -= 0.21 * pointOut;
      driver.rotation.y += 0.5 * (1 - pointOut);
      reach(driver, zero.clone().add(v(2.7, 6.3, 3.2)), pointOut);
    }
  };
}
