import { iceSheet } from './sheet';
import type { Stage } from '../../kit/stage';
import { mount, point } from '../../kit/props/rig';
import { node, prop, shadow, glass, v, readout, hat, stand, bridge, carpet, type Load } from './props';
import { clamp, type Pose } from './pose';
import { bellows, jack, thermalTint } from './bellows';
import { travel } from '../../sim/hat';

// Anchor in centimetres, following the joints on the exported models.
// Keep the reference positions: repeated trials never accumulate offsets.
export function apparatus(stage: Stage, load: Load) {
  const { scene } = stage;
  const frame = prop(scene, load('stand'), 'Desk', stand);
  const silk = prop(scene, load('silk'), 'Desk', hat);
  const span = prop(scene, load('bridge'), 'Desk', bridge);
  const dais = prop(scene, load('rostrum'), 'Desk', carpet);
  shadow(stage, stand.clone().add(v(4)), 23, 13);
  shadow(stage, hat, 34, 24);
  shadow(stage, bridge, 16, 15);
  shadow(stage, carpet, 18, 17);
  const seat = node(frame, 'RingSeat');
  const ring = mount(seat, load('gauge-ring'), 'Face');
  const opening = node(ring, 'Collar');
  const pin = mount(seat, load('silver-pin'), 'Shoulder'),
    pinTop = pin.position.y;
  // The two old test shoulders are now the ends of the silver ball's
  // spindle. Only the sphere must clear the collar.
  const shaft = node(pin, 'Shaft'),
    foot = node(pin, 'Foot');
  node(pin, 'First').scale.set(0.72, 1, 0.72);
  node(pin, 'Second').scale.set(0.65, 1, 0.65);
  const push = jack(frame);
  const datum = node(frame, 'LevelZero');
  const column = mount(datum, load('column'), 'Datum');
  const red = node(column, 'Red'),
    top = node(column, 'Meniscus'),
    redTop = top.position.y;
  const lift = prop(scene, load('lift'), 'Top', hat),
    base = lift.position.y;
  const chamber = mount(node(silk, 'Chamber'), load('chamber'), 'Base');
  const air = node(chamber, 'Air'),
    piston = node(chamber, 'Piston'),
    bottom = piston.position.y;
  air.visible = false;
  const expand = bellows(chamber);
  // Start at the cold pad on the right, keeping both edges coincident.
  const ice = mount(node(span, 'WaterSeat'), load('ice'), 'Left');
  const water = mount(node(span, 'IceSeat'), load('water'), 'Right');
  const sign = mount(node(span, 'Sign'), load('thermo'), 'Back');
  const degrees = readout(sign, 'Degrees');
  const colourRing = thermalTint(opening),
    colourBall = thermalTint(shaft, true);
  const colourRed = thermalTint(red),
    colourGlass = thermalTint(node(column, 'Vial'));
  const colourWater = thermalTint(water),
    colourIce = thermalTint(ice);
  const fracture = iceSheet(ice);
  const medallion = node(dais, 'Medallion'),
    starZ = medallion.position.z;
  glass(span, 'Far', 4);
  glass(span, 'RimL', 5);
  glass(span, 'RimR', 5);
  glass(span, 'Near', 8);
  glass(chamber, 'Pane', 5);
  glass(column, 'Tube', 8);
  return {
    frame,
    silk,
    ring,
    pin,
    column,
    chamber,
    span,
    sign,
    dais,
    lift,
    ice,
    water,
    draw(p: Pose) {
      const { s } = p;
      pin.visible = column.visible = !p.homeward;
      // The simulation compares real diameters. Exaggerate the visible
      // play of the brass rim, including the spring of the pin on a jam.
      const spread = clamp((s.ring - 20) / 22) - clamp((20 - s.ring) / 20);
      const bore = 1 + spread * 0.19 + 0.16 * p.ring + 0.23 * p.jack;
      opening.scale.set(bore, 1 + 0.15 * Math.abs(p.ring), bore);
      const ball = 1.21 * (1 + 0.68 * clamp((s.ball - 20) / 36) - 0.36 * clamp((20 - s.ball) / 20) + 0.19 * p.ball);
      shaft.scale.set(ball, 1, ball);
      foot.scale.set(1 / ball, 1, 1 / ball);
      pin.position.y = pinTop - p.fall + p.jam * 0.48 * Math.abs(Math.cos(p.time * 18)) + 0.66 * p.rattle;
      pin.rotation.z = 0.038 * p.jam * Math.sin(p.time * 38);
      push((travel - p.fall + 0.12) * p.jack);
      colourRing(s.ring);
      colourBall(s.ball);
      const level = s.level;
      red.scale.y = (level - 2.223) / 10.825;
      top.position.y = redTop + level - 13.048;
      colourRed(s.liquid);
      colourGlass(s.liquid);
      const height = Math.min(7.74, s.bellows * (1 - 0.71 * p.vent) + 0.42 * p.puff);
      expand(height, s.gas);
      piston.position.y = bottom + height - 7;
      lift.position.y = base + p.deck;
      medallion.rotation.z = p.twirl;
      medallion.position.z = starZ + 1.56 * p.star;
      medallion.scale.setScalar(1 + 0.32 * p.star);
      colourWater(s.water);
      colourIce(20 - 18 * s.ice);
      ice.visible = s.ice > 0;
      ice.scale.x = -s.ice;
      fracture(p.fracture);
      water.visible = s.ice < 1 && s.fill > 0;
      water.scale.x = s.ice - 1;
      water.scale.y = Math.max(1e-6, s.fill);
      // The thermometer reaches 100 only on the actual boiling plateau.
      const temp =
        s.water > 0 && s.water < 100 ? Math.max(1, Math.min(99, Math.round(s.water))) : Math.round(s.water);
      degrees(s.fill <= 1e-9 ? '—' : temp + '°C');
    },
    measure() {
      const at = (model: typeof frame, key: string) => point(node(model, key));
      return {
        pin: at(pin, 'Tongue').y,
        brim: at(silk, 'Rail').y,
        lift: at(lift, 'Top').y,
        carpet: at(dais, 'Bow').y,
        bellows: at(chamber, 'Pointer').y - at(chamber, 'Zero').y,
        red: at(column, 'Meniscus').y,
        edge: at(ice, 'Edge').x - at(water, 'Edge').x,
        water: at(water, 'Surface').y,
        ice: at(ice, 'Surface').y,
      };
    },
  };
}
