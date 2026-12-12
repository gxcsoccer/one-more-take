import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { group, hoop, plaque } from './workshop';

/** A punched ticket hangs from the brass hook at the foot of a prop. */
export function ticket(casing: THREE.Group, index: number) {
  const wire = new THREE.MeshBasicMaterial({ color: 0xfbb653 });
  const hook = group(casing, 0, -2.1, 3.47);
  const ring = hoop(hook, wire, 0, -.93, 0, .91, .13);
  const tag = group(hook);
  const paint = (width: number, height: number, parent: THREE.Group, y: number) => {
    const map = canvasTexture(480, Math.round(480 * height / width), () => {});
    const face = plaque(parent, 0, y, .08, width, height, map);
    const k = (map.image as HTMLCanvasElement).getContext('2d')!;
    return { k, face, map };
  };
  const name = paint(11.35, 2.37, casing, -1.42);
  name.face.position.z = 3.23;
  const paper = paint(10.56, 5.66, tag, -2.84);
  const print = (k: CanvasRenderingContext2D, label: string, x: number, y: number, size: number, width: number) => {
    k.font = '800 ' + size + 'px system-ui, sans-serif';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillText(label, x, y, width);
  };
  let previous = '', start = 0;
  return (t: number, label: string, lit: boolean | null, prediction: string, note: string, match?: boolean) => {
    const key = [label, lit, prediction, note, match].join('/');
    const marked = lit !== null;
    if (key !== previous) {
      if (previous && marked) start = t;
      previous = key;
      const band = name.k;
      band.clearRect(0, 0, 480, 120);
      band.fillStyle = '#352014'; band.strokeStyle = '#bb7e38'; band.lineWidth = 6;
      band.beginPath(); band.roundRect(3, 3, 474, 94, 15); band.fill(); band.stroke();
      band.fillStyle = '#ffe9bd'; print(band, label, 240, 49, 64, 418);
      name.map.needsUpdate = true;
      const k = paper.k;
      k.clearRect(0, 0, 480, 260);
      const ground = lit ? '#ffcf6c' : '#153550', ink = lit ? '#422210' : '#ecf7ff';
      if (marked) {
        k.fillStyle = ground;
        k.beginPath(); k.moveTo(25, 36); k.lineTo(167, 36); k.lineTo(212, 5);
        k.lineTo(268, 5); k.lineTo(313, 36); k.lineTo(455, 36);
        k.quadraticCurveTo(476, 36, 476, 57); k.lineTo(476, 151);
        k.quadraticCurveTo(476, 173, 454, 173); k.lineTo(26, 173);
        k.quadraticCurveTo(4, 173, 4, 151); k.lineTo(4, 57); k.quadraticCurveTo(4, 36, 25, 36);
        k.fill(); k.strokeStyle = lit ? '#ffedaa' : '#85bdd4'; k.lineWidth = 6; k.stroke();
        k.fillStyle = '#26190f'; k.beginPath(); k.arc(240, 26, 10, 0, 2 * Math.PI); k.fill();
        k.lineWidth = 7; k.strokeStyle = ink; k.lineCap = 'round';
        if (lit) {
          // A lamp, its bail and the rays around its wick.
          k.beginPath(); k.arc(70, 77, 18, Math.PI, 2 * Math.PI); k.stroke();
          k.fillStyle = '#fffceb'; k.fillRect(49, 85, 42, 48);
          k.beginPath(); k.roundRect(47, 83, 46, 52, 5); k.stroke();
          for (const y of [78, 140]) { k.beginPath(); k.moveTo(40, y); k.lineTo(100, y); k.stroke(); }
          for (const x of [28, 102]) { k.beginPath(); k.moveTo(x, 108); k.lineTo(x + 10, 108); k.stroke(); }
        } else {
          // A pleated blackout cover with its pull ring.
          k.beginPath(); k.arc(70, 70, 14, 0, Math.PI * 2); k.stroke();
          k.beginPath(); k.moveTo(30, 139); k.lineTo(49, 86); k.quadraticCurveTo(70, 72, 91, 86);
          k.lineTo(110, 139); k.closePath(); k.fillStyle = '#071221'; k.fill(); k.stroke();
          k.beginPath(); k.moveTo(64, 99); k.lineTo(56, 134); k.stroke();
        }
        k.fillStyle = ink; print(k, prediction, 291, 104, 58, 330);
      }
      if (note) {
        k.fillStyle = match === undefined ? '#b3f2dd' : match ? '#99edc6' : '#ffb183';
        k.beginPath(); k.roundRect(3, 182, 474, 73, 16); k.fill();
        k.fillStyle = '#241b1a'; print(k, note, 240, 217, 46, 449);
      }
      paper.map.needsUpdate = true;
      ring.visible = !marked;
      tag.visible = marked || !!note;
    }
    const age = t - start;
    tag.rotation.z = .034 * Math.sin(t * 1.4 + index) + Math.sin(age * 13) * .3 * Math.exp(-4 * age);
    ring.rotation.y = .53 * Math.sin(t * 2.8 + index);
  };
}
