import * as T from 'three';
import { portrait as expose } from '../../kit/props/prints';
import { box, brass, group, put } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { clamp, smooth } from '../../sim/grow';
import { node as part, print as mountPrint } from '../../kit/props/tabletop';

import { still, capturePrint } from './still';
import { centre } from './space';
import { failedStrip } from './sockets';
import type { CloseUp } from './take';

// Every rehearsal follows the actor, including a thirsty or laughing flower.
// Earlier photographs are pegged above the photographer for the whole shoot.
export function rushes(stage: Stage, parent: T.Group, paper: T.Group, save: (actor: CloseUp, src: string) => void) {
  const rig = group(parent);
  rig.visible = false;
  const print = put(rig, paper, 0, 0, 0);
  part(print, 'Seal').visible = false;
  const showCost = failedStrip(rig);
  const line = group(parent, 23, 40.34, 18);
  box(line, 0x93502b, 0, 0, 0, 30, 0.105, 0.11);
  const hung = Array.from({ length: 3 }, (_, i) => {
    const pin = put(line, print.clone(), -1.27 + 8.44 * i, -4.34, 0.22);
    pin.rotation.set(-0.15, -0.12, (i % 2 ? 1 : -1) * 0.083);
    const mesh = part(pin, 'Print') as T.Mesh;
    const mat = new T.MeshBasicMaterial({ color: 0xfffcf5, toneMapped: false });
    mesh.material = mat;
    let source = '';
    return {
      pin,
      update(src: string, visible: boolean, age: number, peek: boolean) {
        if (src !== source) {
          source = src;
          mat.map?.dispose();
          mat.map = null;
          if (src) {
            const img = new Image();
            img.onload = () => {
              if (src !== source) return;
              const map = new T.Texture(img);
              map.colorSpace = T.SRGBColorSpace;
              map.anisotropy = 8;
              map.needsUpdate = true;
              mat.map = map;
              mat.needsUpdate = true;
            };
            img.src = src;
          }
        }
        pin.visible = visible && !!src && !!mat.map;
        const k = peek ? smooth(age / 0.34) * (1 - smooth((age - 2.2) / 0.42)) : 0;
        pin.scale.setScalar(0.439 + k * 0.56);
        pin.position.set(-1.27 + 8.44 * i - k * (4 + 8.44 * i), -4.34 - k * 6.5, 0.22 + k * 16);
        part(pin, 'Seal').visible = false;
      },
    };
  });
  const picture = part(print, 'Print') as T.Mesh;
  // The GPU allocates one texture. A 320 px incident print must replace
  // the entire 896 px portrait, not just the lower corner of the last take.
  const surface = document.createElement('canvas');
  surface.width = surface.height = 896;
  const texture = mountPrint(picture, surface);
  const paperInk = surface.getContext('2d')!;
  function develop(frame: CanvasImageSource | null, at: number) {
    if (at !== shutter) return;
    paperInk.clearRect(0, 0, surface.width, surface.height);
    if (frame) paperInk.drawImage(frame, 0, 0, surface.width, surface.height);
    else {
      paperInk.fillStyle = '#0e1b31';
      paperInk.fillRect(0, 0, surface.width, surface.height);
    }
    texture.needsUpdate = true;
    developed = at;
  }
  const clip = group(print, 0, 10.25, 0);
  box(clip, brass, 0, -0.25, 0.55, 2.83, 1.42, 0.35, 0.14);
  box(clip, brass, 0, 0.44, 0.09, 2.79, 0.51, 1.21, 0.21);
  const cord = put(parent, new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1, 10), brass), 0, 0, 0);
  const top = new T.Vector3(13.26, 49.05, 3.5);
  const end = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let run: CloseUp | undefined;
  let shutter = -100;
  let developed = -100;
  let good = false;
  let settled = false;
  let flashed = false;
  const moon = new T.Vector3(-11.56, 35.3, 20);
  const traces: HTMLCanvasElement[] = [];
  let sample = -1;
  let picked = -1,
    pickedAt = -10;

  return {
    rig,
    hung,
    putBack() {
      picked = -1;
    },
    zoom(i: number, t: number) {
      picked = i;
      pickedAt = t;
    },
    wall(images: string[], day: number, time: number) {
      line.visible = day > 1 && day <= 3;
      hung.forEach((photo, i) => photo.update(images[i], i < day - 1, time - pickedAt, picked === i));
    },
    get settled() {
      return settled;
    },
    update(c: CloseUp, face: T.Vector3, reduced: boolean, sound: () => void, peg = 0) {
      if (run !== c) {
        run = c;
        shutter = developed = -100;
        good = false;
        flashed = false;
        traces.length = 0;
        sample = -1;
        picked = -1;
        // The dark negative can leave the slot as soon as the fourth
        // seed arrives, before the successful frame is safe to publish.
        paperInk.fillStyle = '#10213b';
        paperInk.fillRect(0, 0, surface.width, surface.height);
        texture.needsUpdate = true;
      }
      // Keep the moon fixed on the negative. While a bad take folds,
      // successive real render samples expose the falling petals.
      const n = c.night;
      if (n) {
        moon.copy(centre(c.frame));
        moon.x -= 4.55;
      }
      const streak = !!n && n.staging && n.failedAt >= 0;
      if (streak && n.pose - sample > 0.106 && traces.length < 12) {
        sample = n.pose;
        void expose(stage, moon, 28.3)
          .then((frame) => {
            if (run === c) traces.push(frame);
          })
          .catch(() => {
            /* Motion blur is optional. */
          });
      }
      // Read the successful frame immediately, before the camera push,
      // flash and hanging animation. The paper can travel after a save.
      const exposeAt = c.shot >= 0 && !good;
      const miss = !!n?.missed && c.photo === undefined && shutter < 0;
      if (exposeAt || miss) {
        good = exposeAt;
        const at = (shutter = c.time);
        const capture = good ? still : expose;
        const target = (n ? moon : face).clone();
        void capturePrint(() => capture(stage, target, n ? 28.3 : 20.2), miss).then(({ frame, src }) => {
          if (run !== c || at !== shutter) return;
          if (good) save(c, src);
          if (!frame) {
            // Settle the dark paper even if the offline card never decodes.
            develop(null, at);
            if (!src) return;
            const card = new Image();
            card.onload = () => {
              if (run === c) develop(card, at);
            };
            card.onerror = () => {
              card.onload = null;
            };
            card.src = src;
            return;
          }
          if (n?.missed && traces.length) {
            const ink = frame.getContext('2d')!;
            ink.save();
            ink.globalAlpha = 0.123;
            for (const transient of traces) ink.drawImage(transient, 0, 0);
            ink.restore();
          }
          develop(frame, at);
        });
      }
      if (!flashed && (miss || c.shot >= 1.38)) {
        flashed = true;
        sound();
      }
      const age = c.time - developed;
      const reveal = good ? (n ? 0.46 : 2.47) : 0.2;
      const emerging = (n?.paper ?? 0) * 0.31;
      const developedHere = developed === shutter && developed >= 0;
      const progress =
        emerging +
        (developedHere ? (1 - emerging) * smooth((age - reveal) / (reduced ? 0.28 : n && good ? 1.89 : 1.07)) : 0);
      const hide = c.shot >= 0 && !good ? 1 - smooth(c.shot / 0.51) : 1;
      const peek = smooth((c.time - c.peek) / 0.39) * (1 - smooth((c.time - c.peek - 1.92) / 0.58));
      rig.visible = progress > 0 && hide > 0;
      // Wait until the close-up has eased back before cutting away.
      settled = rig.visible && progress === 1 && (!good || c.shot >= 3.45);
      if (settled && !good) n?.meter.developed(c);
      showCost(c, reduced);
      cord.visible = rig.visible && progress > 0.84 && peek < 0.04;
      clip.visible = cord.visible;
      if (rig.visible) {
        const f = progress;
        const fly = reduced ? 0 : Math.sin(f * Math.PI);
        const swing =
          reduced || !developedHere ? 0 : Math.sin(8 * age) * Math.exp(-1.2 * Math.max(0, age - reveal - 0.95));
        rig.position.set(
          18.7 - 6.88 * f - 2.1 * fly + 3.36 * peek,
          12.93 + 21.72 * f + 4.14 * fly + 0.73 * peek,
          33.6 - 13.4 * f + 1.6 * peek
        );
        if (!good) {
          // Put the evidence in front of the dark lamp, on the same
          // side as the retake board. Leave yesterday's print in view.
          rig.position.x -= 30.2 * f;
          rig.position.y -= 2.4 * f;
          rig.position.z += 12 * f;
        }
        rig.rotation.set(-0.14, -0.13 * (1 - peek), -0.124 * (1 - peek) + 0.14 * swing + 0.44 * fly);
        rig.scale.setScalar((0.596 + (good ? 0 : 0.54 * f) + 0.25 * peek) * clamp(f * 3) * hide);
        if (peg > 0) {
          const target = hung[c.day - 1].pin;
          rig.position.lerp(target.getWorldPosition(new T.Vector3()), peg);
          rig.scale.lerp(new T.Vector3(0.439, 0.439, 0.439), peg);
          rig.rotation.z += Math.sin(peg * Math.PI) * 0.28;
        }
        if (cord.visible) {
          clip.getWorldPosition(end);
          cord.position.lerpVectors(end, top, 0.5);
          cord.scale.y = top.distanceTo(end);
          cord.quaternion.setFromUnitVectors(up, end.sub(top).normalize());
        }
      }
      return exposeAt || miss || streak;
    },
  };
}
