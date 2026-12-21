import type { Stage } from '../../kit/stage';
import { mount, point } from '../../kit/props/rig';
import { node, prop, shadow, glass, v, readout, hat, stand, bridge, carpet, type Load } from './props';
import type { Pose } from './pose';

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
  const datum = node(frame, 'LevelZero');
  const column = mount(datum, load('column'), 'Datum');
  const red = node(column, 'Red'),
    top = node(column, 'Meniscus'),
    redTop = top.position.y;
  const linkage = mount(datum, load('fork'), 'Mark'),
    zero = linkage.position.y;
  const arm = node(linkage, 'Arm'),
    fork = node(linkage, 'Fork');
  const lift = prop(scene, load('lift'), 'Top', hat),
    base = lift.position.y;
  const chamber = mount(node(silk, 'Chamber'), load('chamber'), 'Base');
  const air = node(chamber, 'Air'),
    piston = node(chamber, 'Piston'),
    bottom = piston.position.y;
  const ice = mount(node(span, 'IceSeat'), load('ice'), 'Left');
  const water = mount(node(span, 'WaterSeat'), load('water'), 'Right');
  const sign = mount(node(span, 'Sign'), load('thermo'), 'Back');
  const degrees = readout(sign, 'Degrees');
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
    linkage,
    chamber,
    span,
    sign,
    dais,
    lift,
    ice,
    water,
    draw(p: Pose) {
      const { s } = p;
      // A springy brass lip shows the impulse. The bore settles at
      // its measured diameter when the pin comes to rest.
      const d = s.diameter / 40;
      opening.scale.set(d + p.ring * 0.25, 1 + 0.12 * Math.abs(p.ring), d + p.ring * 0.25);
      pin.position.y = pinTop - p.fall;
      const level = s.level + p.column;
      red.scale.y = (level - 2.223) / 10.825;
      top.position.y = redTop + level - 13.048;
      linkage.position.y = zero + level;
      fork.position.x = p.fork;
      arm.scale.x = 1 - p.fork / 3.998;
      const height = s.air + 0.4 * p.puff;
      air.scale.y = height / 7;
      piston.position.y = bottom + height - 7;
      lift.position.y = base + s.lift + 1.6 * p.puff;
      ice.visible = s.ice > 0;
      ice.scale.x = s.ice;
      water.visible = s.ice < 1;
      water.scale.x = 1 - s.ice;
      degrees(Math.round(s.water) + '°C');
    },
    measure() {
      const at = (model: typeof frame, key: string) => point(node(model, key));
      return {
        pin: at(pin, 'Tongue').y,
        fork: at(linkage, 'Gap').y,
        brim: at(silk, 'Rail').y,
        lift: at(lift, 'Top').y,
        carpet: at(dais, 'Bow').y,
        air: at(chamber, 'Pointer').y - at(chamber, 'Zero').y,
        red: at(column, 'Meniscus').y,
        edge: at(ice, 'Edge').x - at(water, 'Edge').x,
        water: at(water, 'Surface').y,
        ice: at(ice, 'Surface').y,
      };
    },
  };
}
