import * as T from 'three';
import { meshes, canvasTexture } from '../../kit/assets';
import { windUpDuck } from '../../kit/props/duck';
import { contactShadow } from '../../kit/props/track';
import { glow, group, put, box as block, hoop, oval, brass, plaque } from '../../kit/props/workshop';
import { clamp, smooth, type Leaf } from '../../sim/grow';
import { node as part } from '../../kit/props/tabletop';
import type { Props } from './props';
import { arch, centre } from './space';
import { exposure, nightPrice } from './days';
import { moonCap, moonMark, sunlight } from './sky';
import { coaching, stopWing } from './coaching';
import { socket } from './sockets';
import { faceTip, type CloseUp } from './take';

export function crew(parent: T.Group, props: Props, eye: T.Vector3) {
  const stand = group(parent, 24.8, 0, 14);
  const stage = put(stand, props['plant-stage'], 0, 0, 0);
  stage.scale.set(1.18, 1.68, 1.24);
  contactShadow(stand, 34, 24, 0);
  const actor = windUpDuck();
  const coach = coaching(parent);
  const base = put(stand, actor.body, 1, 3.64, 0);
  // The tabletop camera sees the near eye. The other eye's floating
  // specular pin would protrude beyond the silhouette at this yaw.
  const hiddenPin = meshes(base).find(
    (m) => m.material instanceof T.MeshBasicMaterial && m.position.x > 5 && m.position.z > 3.2
  );
  if (hiddenPin) hiddenPin.visible = false;
  const hat = put(base, props['plant-hat'], 1.65, 15.07, -0.29);
  hat.rotation.z = -0.12;
  const scarf = put(base, props['plant-scarf'], 2.5, 5.31, 0);
  scarf.rotation.set(0, -0.14, 0.06);
  const spring = group(part(hat, 'Spring'));
  const umbrella = put(spring, props['plant-parasol'], 0, -2.59, 0);
  umbrella.rotation.x = 0.12;
  const flyer = group(parent);
  const launch = new T.Vector3(22, 27, 15);
  const shade = put(flyer, umbrella.clone(), 2.31, -1.13, -0.41);
  shade.rotation.x = 0.22;
  const face = group(base, 2.6, 12.7, 0);
  for (const m of meshes(base)) {
    if (!(m.material as T.Material).transparent) m.castShadow = m.receiveShadow = true;
  }
  const rig = group(parent, 18.65, 0, 30);
  const camera = group(rig);
  camera.scale.setScalar(0.97);
  camera.rotation.y = -0.91;
  put(camera, props['cookie-tripod'], 0, 0, 0);
  const pivot = group(camera, 0, 11.5, 0);
  const box = put(pivot, props['cookie-camera'], 0, -2.8, 0);
  const flash = part(box, 'Flash');
  const trigger = group(box, 0, 8.18, 3.12);
  oval(trigger, brass, 0, 0, 0, 1.28, 1.28, 0.57);
  oval(
    trigger,
    new T.MeshStandardMaterial({ color: 0xe32216, emissive: 0xd81608, emissiveIntensity: 0.73, roughness: 0.39 }),
    0,
    0,
    0.36,
    1.11,
    1.11,
    0.56
  );
  oval(trigger, 0xffc391, -0.27, 0.41, 0.86, 0.22, 0.16, 0.058);
  const guard = stopWing(trigger);
  const glare = glow(flash, 0xfff5d8, 0, 0, 1.1, 18);
  const lamp = put(flash, new T.PointLight(0xffebce, 0, 55, 1.7), 0, 0, 2);
  const bellows = part(box, 'Bellows');
  const lens = part(box, 'Barrel');
  const coverLens = moonCap(lens);
  contactShadow(rig, 14, 11, 0);

  // A hand-painted insert offered in the duck's wing. The same fork
  // and two blue ovals appear on the glass when the child takes it.
  const card = group(parent);
  block(card, 0x943d1a, 0, 0, 0, 8.62, 6.94, 0.32, 0.16);
  block(card, 0xffe8b5, 0, 0, 0.17, 8.24, 6.57, 0.19, 0.093);
  const fork = canvasTexture(512, 400, (k) => {
    k.fillStyle = '#75452b';
    k.beginPath();
    k.roundRect(12, 14, 488, 372, 19);
    k.fill();
    k.strokeStyle = '#edac57';
    k.lineWidth = 5;
    k.stroke();
    k.lineCap = 'round';
    k.strokeStyle = '#ffe2a7';
    for (const dir of [-1, 1]) {
      k.beginPath();
      k.moveTo(256, 39);
      k.lineTo(256, 138);
      k.bezierCurveTo(256, 197, 256 + dir * 130, 205, 256 + dir * 130, 304);
      k.lineWidth = 21;
      k.stroke();
      k.beginPath();
      k.ellipse(256 + dir * 130, 307, 60, 40, dir * 0.15, 0, Math.PI * 2);
      k.fillStyle = '#36c1e1';
      k.fill();
      k.lineWidth = 6;
      k.stroke();
      k.fillStyle = '#daffff';
      k.beginPath();
      k.ellipse(244 + dir * 130, 292, 19, 8, -0.26, 0, Math.PI * 2);
      k.fill();
      k.fillStyle = '#a6d850';
      k.beginPath();
      k.ellipse(256 + dir * 33, 65, 41, 17, dir * -0.51, 0, Math.PI * 2);
      k.fill();
    }
  });
  plaque(card, 0, 0, 0.29, 7.94, 6.18, fork);
  for (const side of [-1, 1]) oval(card, brass, 3.6 * side, 2.81, 0.34, 0.17, 0.17, 0.09);
  const holder = group(parent);
  const arm = oval(holder, 0xffbb21, 0, 0, 0, 1, 1, 1);
  const finger = oval(holder, 0xffd536, 0, 0, 0, 1.24, 1.11, 0.95);
  const elbow = oval(holder, 0xffbb21, 0, 0, 0, 1, 1, 1);
  const bend = new T.Vector3(14, 13.6, 20.7);
  const pointer = oval(holder, 0xffd536, 0, 0, 0, 0.65, 2.33, 0.69);
  const joint = new T.Vector3(23.8, 11.5, 20);
  const thumb = new T.Vector3(),
    ray = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  // This little exposure dial is bolted to the camera, facing out
  // towards the director. Its four studs light on actual seed debits.
  const dial = group(parent);
  oval(dial, 0x391e17, 0, 0, -0.3, 2.86, 2.86, 0.33);
  hoop(dial, brass, 0, 0, -0.1, 2.78, 0.127);
  const iris = new T.RingGeometry(2.18, 2.59, 120, 1, Math.PI / 2);
  put(dial, new T.Mesh(iris, new T.MeshBasicMaterial({ color: 0xffd052, toneMapped: false })), 0, 0, 0.09);
  const studs = Array.from({ length: nightPrice }, (_, j) => {
    const a = (j * Math.PI) / 2;
    return socket(dial, -Math.sin(a) * 1.39, Math.cos(a) * 1.39, 0.38, 0.73);
  });
  return {
    card,
    face,
    flyer,
    canopy: umbrella,
    box,
    flash,
    lens,
    trigger,
    update(c: CloseUp, reduced: boolean, vein: (leaf: Leaf, f: number) => T.Vector3) {
      const lesson = coach(c, reduced, vein);
      const t = c.time;
      coverLens(c);
      trigger.visible = c.shootable;
      guard.visible = c.covered;
      const tap = c.beckon;
      const cue = (c.cameraWait - 8) % 8;
      const press = tap * smooth(1 - Math.abs(cue - 0.87) / 0.39);
      trigger.rotation.y = 0.74;
      trigger.scale.setScalar(1.61 + 0.15 * Math.sin(5 * t) - press * 0.28);
      const liftCard = c.predictionReady ? smooth((c.heat!.age - 6.04) / 0.95) : 0;
      card.visible = liftCard > 0 && !c.heat?.detail && !lesson.busy && !c.heat?.overdrawn;
      card.position.set(16.6 - 6.47 * liftCard, 13.4 + 10.9 * liftCard + 0.29 * Math.sin(3 * t), 22.5);
      card.rotation.set(-0.13, -0.1, -0.12 - 0.39 * (1 - liftCard) + 0.04 * Math.sin(t * 2.8));
      card.scale.setScalar(0.19 + 0.81 * liftCard);
      const gag = Math.min(
        c.flight >= 0 ? c.flight : 100,
        t - c.duck,
        t - c.miss,
        c.shot > 2.93 ? c.shot - 2.93 : Infinity
      );
      const jump = Math.sin(Math.PI * clamp(gag / 0.74));
      const umbrellaUp = smooth(gag / 0.31) * (1 - smooth((gag - 1.75) / 0.57));
      const action = c.rolling === undefined ? 0 : smooth((t - c.rolling) / 1.13);
      const pose = Math.sin(Math.PI * clamp((c.shot + 0.01) / 1.3));
      const trip = c.flight >= 0 && c.shot < 3;
      spring.visible = (!trip || c.flight < 0.64) && (umbrellaUp > 0.002 || c.day === 3);
      const f = reduced ? Number(c.flight >= 1.81) : smooth((c.flight - 0.62) / 1.74);
      const flyBack = smooth((c.shot - 2) / 1);
      const progress = f * (1 - flyBack);
      flyer.visible = trip && c.flight >= 0.64;
      const cabin = c.canopy;
      if (!trip || c.flight < 0.64) {
        umbrella.getWorldPosition(launch);
        launch.x -= 2.31;
        launch.y += 1.13;
      }
      const z = launch.z + (14 - launch.z) * progress + 15 * Math.sin(progress * Math.PI);
      flyer.position.set(
        launch.x * (1 - progress) + progress * (-24.55 + cabin.x),
        launch.y * (1 - progress) + progress * (25.9 + cabin.y) + (reduced ? 0 : 13.6) * Math.sin(progress * Math.PI),
        z
      );
      flyer.scale.setScalar(1.24 + 0.42 * progress + 0.68 * Math.sin(progress * Math.PI));
      flyer.rotation.set(
        0.2,
        0.2,
        -0.18 + (reduced ? 0 : 2 * Math.PI) * progress + 0.18 * Math.sin(t * 3.01) * (1 - progress)
      );

      if (c.heat) {
        const lift = smooth((t - c.heat.switched) / 0.93);
        const extent = c.heat.shaded ? lift : 1 - lift;
        spring.visible = false;
        flyer.visible = !c.testing;
        flyer.position.set(
          26.7 + (c.heat.sunX + 5.6 - 26.7) * extent,
          29.1 + extent * 13.2 + (reduced ? 0 : 7.32) * Math.sin(extent * Math.PI),
          18 + extent * 6
        );
        flyer.rotation.set(0.13, 0.18, 0.1 + 0.36 * extent + 0.045 * Math.cos(t * 2));
        flyer.scale.setScalar(1.36 + 0.68 * extent);
      }
      const toss = c.flight < 0 || reduced ? 0 : Math.sin(Math.PI * clamp(c.flight / 0.92));
      spring.scale.setScalar(c.day === 3 ? 1.15 + 0.29 * umbrellaUp : 1.16 * umbrellaUp);
      spring.rotation.z = -0.15 + 0.16 * Math.sin(t * 5);
      actor.key.rotation.y = t * 0.96 + umbrellaUp * 2.1;
      base.rotation.set(
        0,
        -2.75 + 0.11 * action - 0.075 * Math.sin(1.67 * t) - 0.46 * umbrellaUp,
        0.077 + 0.14 * jump - 0.36 * toss + 0.06 * Math.cos(2 * t),
        'YXZ'
      );
      const impatience = c.impatient > 0 ? c.impatient % 20 : 99;
      const rest =
        c.nightCue === 'sit' ? smooth(((c.idle % 18) - 8.03) / 0.93) * (1 - smooth(((c.idle % 18) - 17.22) / 0.78)) : 0;
      const glance = c.waitingMoon ? 0 : smooth(impatience / 0.47) * (1 - smooth((impatience - 3.57) / 0.7));
      const look = tap * smooth((((c.cameraWait - 8) % 8) - 0.84) / 0.55);
      const inspect = c.preview;
      base.rotation.y += 0.82 * look - 0.28 * glance + 0.32 * inspect;
      base.rotation.z += 0.17 * c.glare + 0.28 * lesson.frame - 0.41 * lesson.droop - 0.38 * inspect;
      base.rotation.z -= 0.44 * glance + 0.22 * (tap - look);
      base.position.x = 1 - 1.45 * glance - 0.89 * tap - 2.49 * inspect;
      const stretch = 0.043 * Math.sin(3.15 * t);
      base.position.y = 3.64 + (reduced ? 0 : 2.65 * jump + 1.05 * pose);
      base.position.y += lesson.shrug * 1.31 - rest * 0.92;
      base.rotation.z -= rest * 0.21;
      base.scale.set(1.249 - stretch * 0.42, 1.249 + stretch - 0.174 * lesson.droop - 0.14 * inspect, 1.249);
      base.scale.y -= rest * 0.14;
      hat.position.y = 15.13 + 2.6 * jump - rest * 0.87;
      hat.rotation.z = 0.135 - 0.28 * jump + 0.038 * Math.sin(3 * t);
      rig.rotation.z = 0.041 * (jump + pose);
      pivot.rotation.x = -0.13 - 0.39 * action + 0.24 * jump + 0.11 * pose;
      const tally = c.tally;
      dial.visible = !!tally || !!c.exposure?.staging;
      if (dial.visible) {
        dial.position.copy(trigger.getWorldPosition(thumb));
        dial.position.z += 2;
        if (tally) {
          if (tally.covered) {
            // Let the eye and beak clear the warning wing during the shake.
            base.position.y += 3.85;
            base.position.x += 3.2;
          }
          dial.position.x += 8.38;
          dial.position.y -= 5.1;
          if (!reduced) {
            if (tally.covered) base.rotation.z += 0.17 * Math.sin(tally.shake * 7.94);
            base.rotation.z += tally.nod * 0.25;
            base.position.y -= tally.nod * 0.81;
            base.rotation.y += 0.52 * Math.sin(tally.shake * 7.94);
          }
        }
        iris.setDrawRange(0, 6 * Math.floor(120 * clamp(c.exposure!.pose / exposure)));
        dial.scale.setScalar(tally ? 1.43 : 1.23);
        studs.forEach((paint, i) =>
          paint(i < (tally?.filled ?? c.exposure!.spent), c.active, reduced, tally?.slot === i)
        );
      }
      const cueTarget = c.pointAt;
      const sky = cueTarget === 'sun' || cueTarget === 'moon';
      const indicate =
        !!cueTarget && (sky || cueTarget === 'leaf' || t - c.duck < 3.48 || c.active % 6 < 3.68 || c.dark > 0.7);
      pointer.visible = elbow.visible = indicate;
      holder.visible = guard.visible || (!lesson.busy && (indicate || card.visible || tap > 0.01));
      if (holder.visible) {
        if (guard.visible) {
          guard.getWorldPosition(thumb);
          thumb.y -= 0.68;
          thumb.x += 1.14;
        } else if (indicate) {
          const target =
            cueTarget === 'sun'
              ? sunlight(c)
              : cueTarget === 'moon'
                ? moonMark(c)
                : cueTarget === 'shade'
                  ? flyer.position
                  : cueTarget === 'leaf'
                    ? vein(c.plant.leaves.find((l) => l.lit && l.wet) ?? c.plant.leaves[0], 0.86)
                    : arch(centre(cueTarget === 'seeds' ? faceTip(c.plant) : c.frame), 1, c.pose);
          // Lift a wing towards the high mark, the spent ring or the
          // parasol. Keep the fingertip clear of the actor and the lens.
          // Raise the pointing wing above the leaves. Sight along the
          // fingertip to the distant rail and the moon in the same plane.
          bend.set(sky ? 9 : 14, sky ? 17.7 : 13.6, 20.7);
          if (sky) {
            const k = (eye.z - bend.z - 3) / (eye.z - target.z);
            ray.lerpVectors(eye, target, k).sub(bend);
          } else ray.subVectors(target, bend);
          ray.z = 0;
          ray.normalize();
          // Raise the pointing finger beyond the prediction card, even
          // while the plant is bent towards the empty sockets.
          const reach = (card.visible ? 20.3 : sky ? 12.9 : 10.8) + (reduced ? 0 : 1.35 * Math.sin(t * 5.4));
          thumb.copy(bend).addScaledVector(ray, reach);
          thumb.z += 3;
          pointer.position.copy(thumb).addScaledVector(ray, 2.14);
          pointer.quaternion.setFromUnitVectors(axis, ray);
          base.rotation.z -= 0.25;
        } else if (card.visible) card.localToWorld(thumb.set(3.37, -2.44, 0.54));
        else {
          trigger.getWorldPosition(thumb);
          thumb.x += 0.5 + 3.27 * (1 - press);
          thumb.y += 0.57 + 4.38 * (1 - press);
          thumb.z += 1.65;
          thumb.lerp(joint, 1 - tap);
        }
        finger.position.copy(thumb);
        finger.scale.setScalar(indicate ? 1.38 : card.visible ? 1.08 : 1.47);
        if (indicate) {
          elbow.position.lerpVectors(joint, bend, 0.5);
          ray.subVectors(bend, joint);
          elbow.scale.set(1.31, 0.66 * ray.length(), 1.26);
          elbow.quaternion.setFromUnitVectors(axis, ray.normalize());
        }
        const from = indicate ? bend : joint;
        arm.position.lerpVectors(from, thumb, 0.5);
        ray.subVectors(thumb, from);
        arm.scale.set(1.33, 0.64 * ray.length(), 1.21);
        arm.quaternion.setFromUnitVectors(axis, ray.normalize());
      }
      const snap = Math.min(c.shot >= 0 ? Math.abs(c.shot - 1.45) : 10, t - c.miss);
      const power = 1 - smooth(snap / (reduced ? 0.51 : 0.33));
      glare.material.opacity = power * (reduced ? 0.46 : 1);
      lamp.intensity = power * (reduced ? 70 : 910);
      bellows.scale.z = 1 + 0.24 * action - 0.11 * power;
      lens.position.z = 5.7 + 0.82 * action - 0.37 * power;
    },
  };
}
