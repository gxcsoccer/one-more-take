import * as T from 'three';
import { meshes, canvasTexture } from '../../kit/assets';
import { windUpDuck } from '../../kit/props/duck';
import { contactShadow } from '../../kit/props/track';
import { glow, group, put, box as block, hoop, oval, brass, plaque, spool } from '../../kit/props/workshop';
import { clamp, smooth, type Leaf } from '../../sim/grow';
import { node as part } from '../../kit/props/tabletop';
import type { Props } from './props';
import { arch, centre, soil } from './space';
import { rootHint } from './direction';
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
  // A telescoping prop lets the photographer point along the rail
  // without reaching a wing across the flower's face.
  const wand = group(holder);
  const stick = group(wand);
  spool(stick, 0x774123, 0, 0.49, 0, 0.34, 1.08, 0.73);
  spool(stick, brass, 0, 0.69, 0, 0.25, 0.63);
  for (const y of [0.02, 0.17, 0.39, 0.99]) spool(stick, brass, 0, y, 0, 0.48, 0.039);
  const arrow = group(wand);
  const ivory = new T.MeshBasicMaterial({ color: 0xffe29a });
  block(arrow, 0x6a2d17, 0, 2.17, 0, 1.43, 5.21, 0.71, 0.22);
  block(arrow, ivory, 0, 2.17, 0.48, 0.73, 5.21, 0.31);
  for (const sign of [1, -1]) {
    block(arrow, ivory, sign * 0.99, 4.07, 0.41, 0.81, 3.28, 0.53).rotation.z = sign * 0.78;
  }
  oval(arrow, brass, 0, 0, 0, 1.15, 1.15, 0.83);
  oval(arrow, 0xa63315, 0, 0, 0.72, 0.63, 0.63, 0.34);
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
  const ticker = oval(
    dial,
    new T.MeshBasicMaterial({ color: 0xfff9c7, toneMapped: false }),
    0,
    0,
    0.22,
    0.28,
    0.28,
    0.17
  );
  const places: T.Vector3[] = [];
  const studs = Array.from({ length: nightPrice }, (_, j) => {
    const a = (j * Math.PI) / 2;
    const place = new T.Vector3(-Math.sin(a) * 1.39, Math.cos(a) * 1.39, 0.38);
    places.push(place);
    return socket(dial, place.x, place.y, place.z, 0.73);
  });
  const flying = group(parent);
  const amber = new T.MeshBasicMaterial({ color: 0xffb616, toneMapped: false });
  oval(flying, amber, 0, 0, 0, 1.12, 1.43, 0.66);
  oval(flying, 0xfffcca, -0.27, 0.36, 0.59, 0.29, 0.42, 0.16);
  glow(flying, 0xffae1e, 0, 0, -0.18, 6.4).material.opacity = 0.75;
  const glints = Array.from({ length: 9 }, () => oval(parent, amber, 0, 0, 0, 1, 1, 1));
  const end = new T.Vector3();
  return {
    card,
    face,
    box,
    flash,
    lens,
    trigger,
    wand,
    update(c: CloseUp, reduced: boolean, vein: (leaf: Leaf, f: number) => T.Vector3, kernel: (i: number) => T.Vector3) {
      const lesson = coach(c, reduced, vein);
      const quiet = !!c.night?.staging && c.night.failedAt < 0;
      const t = quiet ? c.time - c.night!.pose : c.time;
      coverLens(c);
      trigger.visible = c.shootable;
      guard.visible = c.covered;
      const tap = c.beckon;
      const cue = (c.cameraWait - 8) % 8;
      const press = tap * smooth(1 - Math.abs(cue - 0.87) / 0.39);
      trigger.rotation.y = 0.74;
      trigger.scale.setScalar(1.61 + 0.15 * Math.sin(5 * t) - press * 0.28);
      const liftCard = c.predictionReady ? smooth((c.heat!.age - 6.04) / 0.95) : 0;
      card.visible =
        liftCard > 0 &&
        !lesson.busy &&
        (c.cameraAnswer === 'card' || (!c.cameraAnswer && !c.heat?.detail && !c.heat?.overdrawn && !c.heat?.shaded));
      card.position.set(16.6 - 6.47 * liftCard, 13.4 + 10.9 * liftCard + 0.29 * Math.sin(3 * t), 22.5);
      card.rotation.set(-0.13, -0.1, -0.12 - 0.39 * (1 - liftCard) + 0.04 * Math.sin(t * 2.8));
      card.scale.setScalar(0.19 + 0.81 * liftCard);
      const gag = quiet ? Infinity : Math.min(t - c.duck, t - c.miss, c.shot > 2.93 ? c.shot - 2.93 : Infinity);
      const jump = Math.sin(Math.PI * clamp(gag / 0.74));
      const turn = smooth(gag / 0.31) * (1 - smooth((gag - 1.75) / 0.57));
      const action = c.rolling === undefined ? 0 : smooth((t - c.rolling) / 1.13);
      const pose = Math.sin(Math.PI * clamp((c.shot + 0.01) / 1.3));
      actor.key.rotation.y = t * 0.96 + turn * 2.1;
      base.rotation.set(
        0,
        -2.75 + 0.11 * action - 0.075 * Math.sin(1.67 * t) - 0.46 * turn,
        0.077 + 0.14 * jump + 0.06 * Math.cos(2 * t),
        'YXZ'
      );
      const impatience = c.impatient > 0 ? c.impatient % 20 : 99;
      const rest =
        c.nightCue === 'sit' ? smooth(((c.idle % 18) - 8.03) / 0.93) * (1 - smooth(((c.idle % 18) - 17.22) / 0.78)) : 0;
      const glance = quiet || c.waitingMoon ? 0 : smooth(impatience / 0.47) * (1 - smooth((impatience - 3.57) / 0.7));
      const look = tap * smooth((((c.cameraWait - 8) % 8) - 0.84) / 0.55);
      const inspect = c.preview;
      base.rotation.y += 0.82 * look - 0.28 * glance + 0.32 * inspect;
      base.rotation.z += 0.28 * lesson.frame - 0.41 * lesson.droop - 0.38 * inspect;
      base.rotation.z -= 0.44 * glance + 0.22 * (tap - look);
      if (c.boardTap !== undefined && !reduced) {
        const nod = Math.sin((c.boardTap / 1.72) * Math.PI);
        base.rotation.y -= nod * 0.24;
        base.rotation.z += nod * 0.23;
      }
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
      // The full balance lives on the flower. Only a short balance
      // needs a comparison on the rim before the shutter opens.
      dial.visible = (!!tally && tally.filled < nightPrice) || !!c.exposure?.staging;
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
        const sweep = clamp(c.exposure!.pose / exposure);
        iris.setDrawRange(0, 6 * Math.floor(120 * sweep));
        ticker.visible = !tally;
        ticker.position.set(-Math.sin(2 * Math.PI * sweep) * 2.38, Math.cos(2 * Math.PI * sweep) * 2.38, 0.24);
        if (c.night?.staging) {
          // The lens projects in front of the shutter. Mount the dial
          // proud of its rim so no socket disappears behind the barrel.
          dial.position.x -= 0.86;
          dial.position.y -= 4.91;
          dial.position.z = 41.9;
        }
        dial.scale.setScalar(tally ? 1.43 : c.night ? 1.78 : 1.23);
        studs.forEach((paint, i) =>
          paint(
            i < (tally?.filled ?? c.exposure!.litSockets),
            c.active,
            reduced,
            tally?.slot === i,
            !!c.exposure?.staging
          )
        );
      }
      const seed = c.night?.arriving;
      flying.visible = !!seed;
      glints.forEach((dot) => (dot.visible = false));
      if (seed) {
        const start = kernel(seed.source);
        dial.localToWorld(end.copy(places[seed.slot]));
        const arc = (v: T.Vector3, f: number) => {
          v.lerpVectors(start, end, f);
          const curve = Math.sin(f * Math.PI);
          v.y += curve * (reduced ? 0 : 5.28);
          v.z += curve * 8.24;
        };
        const f = smooth(seed.fraction);
        arc(flying.position, f);
        flying.scale.setScalar(1.04 + (reduced ? 0 : 0.37 * Math.sin(Math.PI * f)));
        flying.rotation.z = reduced ? 0 : -0.43 + 2.65 * f;
        glints.forEach((dot, j) => {
          const k = f - (0.043 + j * 0.029);
          dot.visible = !reduced && k >= 0;
          if (!dot.visible) return;
          arc(dot.position, k);
          dot.scale.setScalar(0.42 - 0.034 * j);
        });
      }
      const cueTarget = c.pointAt;
      const sky = cueTarget === 'sun' || cueTarget === 'moon';
      const answer = !!c.cameraAnswer;
      const pointing = sky || answer;
      joint.set(23.8, 11.5, 20);
      const indicate =
        !!cueTarget && (pointing || cueTarget === 'leaf' || t - c.duck < 3.48 || c.active % 6 < 3.68 || c.dark > 0.7);
      wand.visible = pointing && indicate;
      pointer.visible = (indicate && !pointing) || quiet;
      elbow.visible = indicate && !pointing;
      holder.visible = quiet || guard.visible || (!lesson.busy && (indicate || card.visible || tap > 0.01));
      if (holder.visible) {
        if (!quiet) pointer.scale.set(0.65, 2.33, 0.69);
        if (quiet) {
          // A finger against the near side of the bill. Freeze the key,
          // hat and body as well while the aperture is open.
          base.localToWorld(thumb.set(8.55, 11.96, -1.72));
          thumb.z += 1.43;
          pointer.position.copy(thumb);
          pointer.rotation.set(0, 0, -0.1);
          pointer.scale.set(0.79, 2.96, 0.78);
          thumb.y -= 3.31;
        } else if (guard.visible) {
          guard.getWorldPosition(thumb);
          thumb.y -= 0.68;
          thumb.x += 1.14;
        } else if (indicate) {
          const target =
            cueTarget === 'root'
              ? soil(c.heat ? (c.heat.next(c.plant) ?? { x: 0, y: 24 }) : rootHint(c).from, 0.32)
              : cueTarget === 'card'
                ? card.position
                : cueTarget === 'sun'
                  ? sunlight(c)
                  : cueTarget === 'moon'
                    ? moonMark(c)
                    : cueTarget === 'shade'
                      ? sunlight(c)
                      : cueTarget === 'leaf'
                        ? vein(
                            (answer
                              ? c.heat
                                ? c.plant.leaves[c.heat.suggest(c.plant)]
                                : undefined
                              : c.plant.leaves.find((l) => l.lit && l.wet)) ?? c.plant.leaves[0],
                            0.86
                          )
                        : arch(centre(cueTarget === 'seeds' ? faceTip(c.plant) : c.frame), 1, c.pose);
          // Sight above a low flower. Once its head is in the frame,
          // point below it instead of crossing the lit sockets.
          const elbowY = c.belowFrame ? 49.2 : 31.8;
          bend.set(sky ? 10.06 : 14, sky ? elbowY : cueTarget === 'leaf' ? 21.2 : 13.6, sky ? 23.7 : 20.7);
          if (pointing) {
            // Bring the tip right up to the missing prop. Sight along
            // the camera ray so it also lines up with the glass below.
            if (answer) bend.z = 33;
            const k = (eye.z - bend.z) / (eye.z - target.z);
            ray.lerpVectors(eye, target, k);
            if (answer) {
              bend.x = ray.x + (cueTarget === 'frame' ? 13.8 : 9.6);
              bend.y = ray.y + (cueTarget === 'root' ? 2.4 : cueTarget === 'frame' ? -2.4 : -3.5);
            }
            ray.sub(bend);
          } else ray.subVectors(target, bend);
          ray.z = 0;
          ray.normalize();
          // Raise the pointing finger beyond the prediction card, even
          // while the plant is bent towards the empty sockets.
          if (pointing) {
            arrow.position.copy(bend);
            arrow.quaternion.setFromUnitVectors(axis, ray);
            arrow.scale.setScalar(reduced ? 1.29 : 1.31 + 0.11 * Math.sin(t * 5.4));
            thumb.set(17.3, 19.46, 23.7);
            stick.position.copy(thumb);
            ray.subVectors(bend, thumb);
            stick.scale.y = ray.length();
            stick.quaternion.setFromUnitVectors(axis, ray.normalize());
          } else {
            const reach = (card.visible ? 20.3 : 10.8) + (reduced ? 0 : 1.35 * Math.sin(t * 5.4));
            thumb.copy(bend).addScaledVector(ray, reach);
            thumb.z += 3;
            pointer.position.copy(thumb).addScaledVector(ray, 2.14);
            pointer.quaternion.setFromUnitVectors(axis, ray);
          }
          base.rotation.z += pointing ? 0.19 : -0.25;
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
        if (elbow.visible) {
          elbow.position.lerpVectors(joint, bend, 0.5);
          ray.subVectors(bend, joint);
          elbow.scale.set(1.31, 0.55 * ray.length(), 1.26);
          elbow.quaternion.setFromUnitVectors(axis, ray.normalize());
        }
        const from = elbow.visible ? bend : joint;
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
