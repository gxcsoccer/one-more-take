import * as T from 'three';
import { photograph } from '../../kit/album';
import { canvasTexture } from '../../kit/assets';
import { reporters } from '../../kit/props/reporters';
import { mount } from '../../kit/props/rig';
import { contactShadow } from '../../kit/props/track';
import type { Stage } from '../../kit/stage';
import { travel } from '../../sim/hat';
import { brass, attach, block, cast } from './brass';
import { thermalTint } from './bellows';
import { plaque } from './placard';
import { clamp, ease } from './pose';
import { glass, node, prop, readout, type Load, v } from './props';
import { bank, rounds } from './questions';
import { frozenKey } from './return';
import { Trial } from './trial';
import type { Soundtrack } from './sounds';

// Inserts use the same models, camera, scale markings and physics as
// the wide shot. Only the experiment and the speaking reporter stay.
export function interviewSet(stage: Stage, load: Load, music: Soundtrack) {
  const room = attach(stage.scene, new T.Group());
  const reporter = reporters(stage, 18.8, 7);
  const metal = attach(room, new T.Group(), -21.85, 0, 14.12);
  const frame = prop(metal, load('stand'), 'Desk', v());
  const seat = node(frame, 'RingSeat');
  const pin = mount(seat, load('silver-pin'), 'Shoulder'),
    top = pin.position.y;
  const shaft = node(pin, 'Shaft'),
    foot = node(pin, 'Foot');
  const ring = mount(seat, load('gauge-ring'), 'Face'),
    bore = node(ring, 'Collar');
  const tintPin = thermalTint(shaft, true),
    tintRing = thermalTint(bore);
  const brasswork = brass(0xffc955, 0x793000);
  const plate = attach(metal, new T.Group(), 0, 4.65, 0.92);
  cast(plate, new T.CylinderGeometry(1.55, 1.99, 0.29, 38), brasswork);
  const pinLabel = plaque(metal, v(10.62, 25.71, 1.12), 8.81, 3.83);
  const ringLabel = plaque(metal, v(-8.94, 21.48, 1.12), 8.81, 3.83);
  const pinLine = block(metal, brasswork, v(4.27, 25.71, 1.09), 4.68, 0.15, 0.15, 0.06);
  block(metal, brasswork, v(-4.11, 21.48, 1.09), 3.01, 0.15, 0.15, 0.05);
  contactShadow(metal, 27, 14, 0);

  const basin = attach(room, new T.Group(), -16.47, 0, 16.46);
  const tray = prop(basin, load('bridge'), 'Desk', v());
  const water = mount(node(tray, 'WaterSeat'), load('water'), 'Right');
  const ice = mount(node(tray, 'IceSeat'), load('ice'), 'Left');
  const sign = mount(node(tray, 'Sign'), load('thermo'), 'Back');
  const temp = readout(sign, 'Degrees');
  const tint = thermalTint(water);
  for (const part of ['RimL', 'RimR', 'Far', 'Near']) glass(tray, part, 7);
  const suspended = attach(basin, new T.Group(), 0, 23.5, 0);
  const key = frozenKey(suspended);
  suspended.scale.setScalar(1.26);
  const data = plaque(basin, v(0, 24.91, -3.68), 27.43, 10.96);
  const volume = plaque(basin, v(0, 4.29, 6.64), 10.12, 4.07);
  const heater = prop(basin, load('heat'), 'Desk', v(-11.73, 0, 1.32));
  const source = node(heater, 'Key');
  const conduit = block(basin, brasswork, v(-5.28, 0.54, 0.17), 7.11, 0.38, 0.57, 0.18);
  conduit.rotation.y = 0.11;
  const tube = attach(basin, new T.Group(), 0, 3.88, 0);
  const coil = brass(0xff6122, 0x992711, 0.26);
  for (let i = 0; i < 4; i++) {
    const loop = cast(tube, new T.TorusGeometry(3.56, 0.29, 8, 36), coil, 0, 0.82 * i);
    loop.rotation.x = Math.PI / 2;
  }
  const mist = condensation(basin);
  contactShadow(basin, 18, 15, 0);

  const trial = new Trial();
  let resolve: (() => void) | undefined;
  function show() {
    const s = trial.s;
    const solid = trial.round === 'piston',
      melt = trial.round === 'melt';
    metal.visible = solid;
    basin.visible = !solid;
    if (solid) {
      const width = 1.21 * (1 + 0.68 * clamp((s.ball - 20) / 36) - 0.36 * clamp((20 - s.ball) / 20));
      const opening = 1 - 0.28 * clamp((20 - s.ring) / 20);
      bore.scale.set(opening, 1, opening);
      shaft.scale.set(width, 1, width);
      foot.scale.set(1 / width, 1, 1 / width);
      tintPin(s.ball);
      tintRing(s.ring);
      pin.position.y = top - travel * trial.drop;
      pinLine.position.y = pinLabel.panel.position.y = 25.71 - travel * trial.drop;
      plate.position.y = 4.65 - 0.36 * ease((trial.drop - 0.86) / 0.14);
      const colour = (t: number) => (t < 20 ? '#80eeff' : t > 20 ? '#ff9266' : '#ffe6ba');
      pinLabel.label(Math.round(s.ball) + '°C', colour(s.ball));
      ringLabel.label(Math.round(s.ring) + '°C', colour(s.ring));
    } else {
      data.panel.visible = volume.panel.visible = !melt;
      suspended.visible = melt;
      tube.visible = melt;
      if (melt) {
        key.draw(s.thickness);
        key.key.position.y = -6.21 * trial.release;
        key.key.rotation.y = Math.PI * trial.release;
        coil.emissive.setRGB(0.28 + 1.1 * clamp(trial.seconds * 3), 0.093, 0.014);
      } else {
        data.table(trial.finished ? 2 : trial.seconds > 0 ? -1 : 1);
        volume.label(trial.volume + ' mL', '#9aeaff');
      }
      source.position.z = -0.34 * Number(trial.seconds > 0 && !trial.finished);
      water.visible = s.thickness < 1;
      water.scale.set(1 - s.thickness, s.fill, 1);
      ice.visible = s.thickness > 0;
      ice.scale.x = s.thickness;
      temp(Math.round(s.water) + '°C');
      tint(s.water);
    }
  }
  function begin(id: string, lastChoice: number) {
    room.visible = true;
    const i = bank.findIndex((q) => q.id === id);
    trial.begin(rounds[i], lastChoice);
    if (lastChoice >= 0) trial.step(trial.duration);
    show();
  }
  return {
    begin,
    reporter,
    play(choice: number) {
      trial.begin(trial.round, choice);
      music.play(trial.round === 'piston' ? (choice ? 'squeak' : 'ring') : trial.round === 'melt' ? 'thaw' : 'hiss');
      return new Promise<void>((done) => {
        resolve = done;
      });
    },
    step(time: number, dt: number) {
      reporter.update(time);
      const prev = trial.drop;
      trial.step(dt);
      if (!prev && trial.drop > 0) music.play('catch');
      show();
      mist(time, trial.round === 'boil' ? clamp(3 * trial.seconds) : 0);
      if (trial.finished && resolve) {
        resolve();
        resolve = undefined;
      }
    },
    hide() {
      reporter.hide();
      room.visible = false;
    },
    get sample() {
      const s = trial.s;
      return {
        round: trial.round,
        age: trial.age,
        seconds: trial.seconds,
        choice: trial.choice,
        volume: trial.volume,
        temperature: s.water,
        ice: s.thickness,
        drop: trial.drop,
        release: trial.release,
      };
    },
    photo() {
      return stage.nextFrame((canvas) => {
        // Leave a border above the raised readings and below the volume.
        const pool = trial.round === 'boil';
        const c = stage.toClient(-16.54, pool ? 15.35 : 14.51, 16.46);
        const top = stage.toClient(-16.54, pool ? 33.2 : 30.8, 16.46);
        return photograph(canvas, c.x / innerWidth, c.y / innerHeight, (2 * (c.y - top.y)) / innerHeight);
      });
    },
  };
}

// Faint heat ripples directly above the pool. Visible mist starts
// farther out where the rising water vapour cools into droplets.
function condensation(parent: T.Group) {
  const ripple = canvasTexture(64, 128, (c) => {
    c.strokeStyle = '#ffe9b2';
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(32, 120);
    c.bezierCurveTo(2, 79, 62, 52, 32, 8);
    c.stroke();
  });
  const heat = [-4, -2.6, 0.1, 2.6, 4].map((x) => {
    const s = attach(parent, new T.Sprite(new T.SpriteMaterial({ map: ripple, depthWrite: false })), x, 16.42, 1.28);
    s.scale.set(1.6, 2.28, 1);
    return s;
  });
  const map = canvasTexture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.58, '#dcf9ff70');
    g.addColorStop(1, '#dcf9ff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const puffs = Array.from({ length: 24 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    parent.add(sprite);
    return sprite;
  });
  return (time: number, strength: number) => {
    heat.forEach((s, i) => {
      s.visible = strength > 0;
      s.material.opacity = strength * (0.38 + 0.14 * Math.cos(i + time * 6));
      s.scale.x = Math.sin(i * 3.4 + time * 7) * 1.74;
    });
    puffs.forEach((s, i) => {
      const f = (time * 0.92 + i * 0.415) % 1;
      const side = i % 2 ? -1 : 1;
      s.visible = strength > 0;
      s.material.opacity = 0.31 * strength * Math.sin(f * Math.PI);
      s.position.set(side * (7.72 + f * 5.41 + 0.62 * Math.sin(f * 7 + i)), 17.76 + f * 1.32, 2.7 + Math.sin(i));
      s.scale.setScalar(1.35 + f * 1.65);
    });
  };
}
