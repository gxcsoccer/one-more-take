import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { box, glow, group, plaque } from './workshop';
import type { Liner, Station } from '../../sim/ice';

/** In the insert, the light follows the heat. The grate and the tray
 * move relative to one another. Keep each trail within their overlap. */
export function grate(parent: THREE.Group) {
  const rack = group(parent);
  const wire = new THREE.MeshBasicMaterial({ color: 0xffb53b, transparent: true, toneMapped: false });
  for (let i = -4; i <= 4; i++) box(rack, wire, 0, 2.016, i * 1.14, 19.8, .03, .19);
  box(rack, wire, 0, 1.59, 5.431, 20.19, .28, .06);
  const wash = glow(rack, 0xff4812, 0, 1.8, 5.83, 26);
  wash.scale.y = 10;
  const ember = canvasTexture(64, 192, k => {
    const hot = k.createLinearGradient(32, 0, 32, 192);
    hot.addColorStop(0, '#fffcd9');
    hot.addColorStop(.32, '#ffbd39');
    hot.addColorStop(1, '#ff611400');
    k.lineCap = 'round';
    k.lineJoin = 'round';
    k.strokeStyle = hot;
    k.lineWidth = 12;
    k.beginPath(); k.moveTo(8, 40); k.lineTo(32, 10); k.lineTo(56, 40); k.stroke();
    k.beginPath(); k.moveTo(32, 12); k.lineTo(32, 190); k.stroke();
  });
  const wave = canvasTexture(96, 224, ctx => {
    const steam = ctx.createLinearGradient(0, 0, 0, 224);
    steam.addColorStop(0, '#ff9d2c00');
    steam.addColorStop(.64, '#ffd07e');
    steam.addColorStop(1, '#fff3af00');
    ctx.lineWidth = 10; ctx.strokeStyle = steam;
    ctx.beginPath();
    ctx.moveTo(48, 224); ctx.bezierCurveTo(115, 147, -16, 95, 49, 1); ctx.stroke();
  });
  const curls = [-8, -4, 0, 4, 8].map(x => plaque(rack, x, 5.4, 3.91, 2.37, 6.3, wave));
  const rays = Array.from({ length: 5 }, (_, i) => {
    const ray = group(parent);
    const aura = glow(ray, 0xff6503, 0, -.38, 0, 4.4);
    const dart = plaque(ray, 0, 0, .04, 1.06, 3.18, ember);
    dart.renderOrder = 5;
    return (x: number, cool: boolean, slow: boolean, t: number, strength: number) => {
      const through = !slow || i === 0;
      const speed = through ? slow ? .5 : 1.64 : 1.75;
      const u = (t * speed + i * .41) % 1;
      const y = through ? .93 + u * 10.05 : 1.18 + u * 2.01;
      ray.position.set(x, cool ? 11.9 - y : y, 8.67);
      ray.rotation.z = cool ? Math.PI : 0;
      ray.scale.y = through ? 1.06 : .61;
      const brightness = Math.sin(Math.PI * u) * strength * (slow && through ? .52 : 1);
      dart.material.opacity = brightness;
      aura.material.opacity = brightness;
    };
  });
  return (temp: Station | null, liner: Liner, car: number, plate: number, time: number) => {
    rack.visible = !!temp;
    rays.forEach((animate, i) => {
      const hi = Math.min(car + 6.386, plate + 10.27), lo = Math.max(car - 6.386, plate - 10.27);
      const x = lo + (hi - lo) * (.043 + i * .2285);
      animate(x, temp === 4, liner === 'wood', time, temp ? Math.min(1, (hi - lo) / 3) : 0);
    });
    if (!temp) return;
    rack.position.x = plate;
    curls.forEach((o, i) => {
      const u = (time * 1.12 + i * .38) % 1;
      o.visible = temp === 38 && Math.abs(o.position.x + plate - car) > 6.6;
      o.position.y = 4.5 + 2.1 * u;
      o.material.opacity = Math.sin(Math.PI * u) * .84;
      o.rotation.z = Math.sin(time * 7 + i) * .16;
    });
    wire.color.setHex(temp === 38 ? 0xffb031 : 0xbdfcff);
    wash.material.color.setHex(temp === 38 ? 0xff4918 : 0x73d9ff);
    wire.opacity = .7 + .14 * Math.sin(time * 12);
    wash.material.opacity = .48 + .22 * Math.sin(time * 12);
  };
}
