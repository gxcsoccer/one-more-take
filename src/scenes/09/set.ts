import * as T from 'three';
import { hook } from '../../kit/props/rig';
import { lightTable } from '../../kit/props/table-lights';
import { canvasTexture, meshes } from '../../kit/assets';
import { contactShadow } from '../../kit/props/track';
import { glow, group, put } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { clamp, smooth } from '../../sim/grow';
import { node as part, v } from '../../kit/props/tabletop';
import type { Props } from './props';
import { pot, scale, shot } from './space';
import { skies } from './sky';
import type { CloseUp } from './take';

// A sliced shaft of warm light, with its origin inside the open shutters.
function shaft(parent: T.Group) {
  const map = canvasTexture(512, 256, (k) => {
    for (let y = 0; y < 256; y++) {
      const f = y / 256;
      const a =
        Math.pow(Math.sin(f * Math.PI), 0.75) * (0.8 + 0.12 * Math.cos(y * 0.203) + 0.075 * Math.sin(y * 0.789));
      const g = k.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(0, 'rgba(255,236,131,' + a + ')');
      g.addColorStop(0.57, 'rgba(255,195,77,' + 0.5 * a + ')');
      g.addColorStop(0.92, 'rgba(255,214,102,' + a * 0.61 + ')');
      g.addColorStop(1, 'rgba(255,214,102,0)');
      k.fillStyle = g;
      k.fillRect(0, y, 512, 1);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-31, 24, 11, -29, 33, 11, 0, 27, 24, 1, 11, 25], 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2));
  geo.setIndex([0, 1, 2, 2, 3, 0]);
  const ray = put(
    parent,
    new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        toneMapped: false,
      })
    ),
    0,
    0,
    0
  );
  ray.material.forceSinglePass = true;
  return ray;
}

// Continuous pleats around the two painted flats. The same cloth extends
// beyond the shot when a wide tablet sees past the edge of the painting.
function velvet(back: T.Group) {
  const cloth = new T.MeshStandardMaterial({ color: 0x104d58, roughness: 0.82, side: T.DoubleSide });
  function panel(x: number, y: number, width: number, height: number, top: boolean) {
    const geo = new T.PlaneGeometry(width, height, Math.ceil(width * 2.5), 18);
    const points = geo.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const u = points.getX(i);
      const h = y + points.getY(i);
      const tuck = top ? 0 : Math.exp(-(((h - 12) / 9) ** 2));
      const inner = 1 - smooth((Math.abs(u + x) - 32) / 15);
      const fold = u * 1.39 + 0.23 * Math.sin(h * 0.17);
      const hem = (top ? 1.44 : 0.18) * Math.sin(fold * 0.51) * (1 - h / (y + height / 2));
      points.setXYZ(
        i,
        u + Math.sign(x) * inner * tuck * 4.6,
        h + hem,
        (top ? 5.6 : 3.36) + (1 - 0.45 * tuck) * (Math.cos(fold) + 0.16 * Math.cos(fold * 2))
      );
    }
    geo.computeVertexNormals();
    put(back, new T.Mesh(geo, cloth), x, 0, 0);
  }
  for (const side of [-1, 1]) panel(96 * side, 48, 128, 96, false);
  panel(0, 72.8, 106, 78, true);
}

export function greenhouse(stage: Stage, props: Props) {
  const curtain = new T.Group();
  velvet(curtain);
  hook(curtain, 'ExitAlcove');
  const key = new T.DirectionalLight(0xffdfac, 2.01);
  key.position.set(-50, 85, 86);
  const spot = lightTable(stage, shot, curtain, { depth: -7, intensity: 0.038 }, key, 0.42);
  stage.grade(0xab765e, 0.64, 1.025, { strength: 0.152, radius: 0.46, threshold: 1.05 });
  stage.fill(0.59);
  stage.camera.near = 10;
  const rim = put(stage.scene, new T.DirectionalLight(0xffcb82, 1.81), -34, 38, -45);
  const sun = spot(0xffdb76, 3200, v(-30, 35, 7), v(-9, 18, 23), 0.41, 64, 0.81);
  sun.decay = 1.92;
  const room = group(stage.scene);
  const sky = skies(room);
  const backdrop = put(room, part(props['plant-flats'], 'Jungle'), 0, 26.7, -7);
  backdrop.scale.set(1.25, 1.35, 1);
  const fabric = meshes(backdrop)[0];
  const sceneMat = fabric.material as T.MeshStandardMaterial;
  fabric.material = new T.MeshBasicMaterial({ map: sceneMat.map, color: 0xb7cdc4, toneMapped: false });
  fabric.castShadow = false;

  const pier = put(room, part(props['plant-flats'], 'Port'), 0, 26.7, -7);
  pier.scale.copy(backdrop.scale);
  const dock = meshes(pier)[0];
  dock.material = new T.MeshBasicMaterial({
    map: (dock.material as T.MeshStandardMaterial).map,
    color: 0xffc893,
    toneMapped: false,
  });
  dock.castShadow = false;
  const potGroup = group(room, pot.x, 0, pot.z);
  const planter = put(potGroup, props['plant-pot'], 0, 0, 0);
  planter.scale.set(2.05, 1.45, 1.13);
  part(planter, 'Moisture').visible = part(planter, 'Watered').visible = false;
  contactShadow(potGroup, 54, 26, 0);
  const pane = part(planter, 'Glass');
  for (const m of meshes(pane)) {
    const mat = m.material as T.MeshStandardMaterial;
    mat.depthWrite = false;
    mat.opacity *= 0.64;
  }
  const window = put(room, props['plant-window'], -28.9, 0, 7.7);
  window.scale.set(0.86, 1.17, 1);
  window.rotation.y = 0.18;
  const slider = put(window, props['plant-slider'], 0, 19.8, 1.13);
  const lightMap = canvasTexture(384, 192, (k) => {
    const g = k.createRadialGradient(190, 107, 6, 200, 70, 205);
    g.addColorStop(0, '#fffde4');
    g.addColorStop(0.56, '#ffe5a3');
    g.addColorStop(1, '#ffa440');
    k.fillStyle = g;
    k.fillRect(0, 0, 384, 192);
    for (let i = 0; i < 130; i++) {
      k.fillStyle = i % 3 ? '#fffcec32' : '#f5aa4028';
      k.beginPath();
      k.arc((i * 153) % 384, (i * 67) % 192, 3 + (i % 17), 0, Math.PI * 2);
      k.fill();
    }
  });
  const daylight = part(slider, 'Daylight') as T.Mesh;
  daylight.material = new T.MeshBasicMaterial({
    map: lightMap,
    color: new T.Color(1.47, 1.12, 0.85),
    toneMapped: false,
  });
  const halo = glow(slider, 0xffce61, 0, 3.3, 2.3, 20);
  const sunHandle = part(slider, 'Grip');
  const ray = shaft(room);
  const motes = Array.from({ length: 32 }, (_, i) => {
    const mote = glow(room, i % 3 ? 0xffe786 : 0xffffde, 0, 0, 0, 0.19 + (i % 7) * 0.117);
    return mote;
  });
  const warm = new T.Color(0xffdfac),
    cool = new T.Color(0x80b6ff),
    dusk = new T.Color(0xff9360),
    midday = new T.Color(0xffd591);
  const darkGreen = new T.Color(0xb7cdc4),
    velvetBlue = new T.Color(0x315283);
  return (c: CloseUp, reduced: boolean) => {
    sky(c, reduced);
    curtain.scale.y = c.day === 1 ? 1.327 : 1.8;
    const shade = c.heat?.shaded && !c.testing;
    const heat = c.day === 3,
      blue = c.dark;
    const fade = c.night?.sunset ?? 0;
    backdrop.visible = !heat;
    pier.visible = heat;
    stage.moon = blue;
    stage.warmth = 1 - blue;
    key.color
      .copy(heat ? midday : warm)
      .lerp(dusk, fade)
      .lerp(cool, blue);
    key.intensity = 2.01 - 0.6 * blue + 0.27 * Number(heat) - (shade ? 0.86 : 0);
    rim.color.set(0xffcb82).lerp(cool, blue);
    rim.intensity = 1.81 + blue * 0.87;
    (fabric.material as T.MeshBasicMaterial).color.copy(darkGreen).lerp(velvetBlue, blue);
    (daylight.material as T.MeshBasicMaterial).color.set(0xfff09f).lerp(dusk, fade).lerp(velvetBlue, blue);
    const t = c.testing ? 0 : c.time,
      flash = Math.exp(-Math.max(0, t - c.light) * 2.1);
    const rise = c.cover,
      pull = c.blind;
    slider.position.y = 19.78 - pull * 7.18;
    const origin = (slider.position.y + 3.23) * window.scale.y;
    const end = shade ? -15 : pot.x - scale * c.plant.level.wall.x;
    const high = rise;
    const middle = shade ? 38.5 : (c.day === 1 ? 21.96 : 26.05) + high * 7.2;
    const reach = 4.9 - 1.34 * high;
    const pos = ray.geometry.getAttribute('position');
    pos.setXYZ(0, -30.2, origin - 3.12, 11);
    pos.setXYZ(1, -30.2, origin + 3.17, 11);
    pos.setXYZ(2, end, middle + reach, 24);
    pos.setXYZ(3, end, middle - reach, 24);
    pos.needsUpdate = true;
    ray.frustumCulled = false;
    sunHandle.rotation.z = -pull * 1.47 + 0.14 * Math.cos(t + 1) + 0.14 * flash;
    sun.position.y = origin + 2.27;
    sun.target.position.set(end, middle, 23);
    const lum = (0.86 + 0.08 * Math.cos(t * 1.7) + flash * 0.43 + c.glare * 0.51) * (1 - blue);
    sun.intensity = (heat ? 4570 : 3200) * lum * (shade ? 0.14 : 1);
    halo.material.opacity = 0.65 * lum;
    ray.material.opacity = (shade ? 0.34 : 0.69) * lum;
    for (const [i, mote] of motes.entries()) {
      const f = (i * 0.574 + t * 0.052) % 1;
      const h = (((i * 13) % 17) - 8) * 0.1;
      mote.position.set(
        -30.2 + f * (end + 30.2),
        T.MathUtils.lerp(origin, middle, f) + h * reach + 0.48 * Math.cos(i + t),
        12 + f * 13
      );
      mote.material.opacity = clamp(smooth(Math.sin(f * Math.PI)) * lum * (0.55 + 0.42 * Math.sin(t * 2.45 + i)));
    }
  };
}
