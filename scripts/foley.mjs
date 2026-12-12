/** Original, deterministic toy-theatre sounds. No samples or external instruments.
 * Run with node scripts/foley.mjs. The published clips are mono PCM for WebKit. */
import { mkdirSync, writeFileSync } from 'node:fs';

const folder = 'public/assets/audio';
mkdirSync(folder, { recursive: true });
const rate = 24000;
const sin = t => Math.sin(2 * Math.PI * t);
let seed = 20261212, track = [];
const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2 ** 31) - 1;

function note(at, seconds, volume, voice, attack = .005, decay = 3) {
  for (let i = 0; i < seconds * rate; i++) {
    const k = Math.round(at * rate) + i, t = i / rate, u = t / seconds;
    const envelope = Math.min(1, t / attack, (seconds - t) / .018) * Math.exp(-decay * u);
    track[k] = (track[k] || 0) + volume * envelope * voice(t, u);
  }
}
function block(at, hz, v) {
  note(at, .11, v * .45, t => random() * Math.exp(-120 * t), .0007);
  note(at, .16, v, t => sin(hz * t) + .47 * sin(1.63 * hz * t) + .26 * sin(3.28 * hz * t), .0015, 6);
}
function slide(at, seconds, from, to, v) {
  note(at, seconds, v, (t, u) => {
    const phase = t * (from + .5 * u * (to - from)) + .035 * sin(7 * t);
    return sin(phase) + .15 * sin(2 * phase) + .07 * sin(3 * phase);
  }, .023, 1.55);
}
function finish(name, peak) {
  const data = Buffer.alloc(44 + track.length * 2);
  data.write('RIFF'); data.writeUInt32LE(data.length - 8, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 2, 28); data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(track.length * 2, 40);
  const gain = peak * 32767 / Math.max(...track.map(Math.abs).filter(Number.isFinite));
  track.forEach((v, i) => data.writeInt16LE(Math.round(v * gain), 44 + i * 2));
  writeFileSync(`${folder}/${name}.wav`, data);
  track = [];
}

block(0, 650, 1); block(.024, 327, .92); block(.073, 510, .15);
finish('clap', .48);
block(0, 588, .65); block(.015, 880, .3);
finish('grip', .12);
slide(0, .18, 466, 295, .67); finish('grow', .11);
slide(0, .18, 295, 466, .67); finish('shrink', .11);
slide(0, .17, 234, 300, .4); slide(.115, .22, 315, 205, .37);
finish('stir', .19);
let last = 0;
note(0, .39, .47, t => {
  const n = random(), high = n - last;
  last = n;
  return high * (.7 + .19 * sin(13 * t));
}, .043, 2.8);
slide(.047, .3, 1050, 426, .35); finish('hiss', .19);
slide(0, .16, 285, 515, .85); slide(.115, .27, 565, 270, .68);
finish('wake', .29);
block(0, 391, .68); slide(.01, .23, 400, 720, .3); block(.325, 246, .84);
finish('hop', .23);
note(0, .65, .41, (t, u) => {
  const f = t * (175 - 48 * u) + .07 * sin(19 * t);
  return (.89 + .12 * sin(31 * t)) * (sin(f) + .56 * sin(2 * f) + .28 * sin(4 * f) + .18 * random());
}, .046, 2.2);
slide(.097, .14, 783, 1250, .27); slide(.2, .21, 1280, 825, .17);
finish('hit', .37);
block(0, 370, .65); slide(.018, .23, 350, 244, .5); block(.185, 248, .7);
finish('miss', .23);
[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
  const at = .115 * i;
  block(at, f / 2, .32);
  note(at, .57, .49, t => sin(f * t) + .19 * sin(2.02 * f * t) + .07 * sin(4.01 * f * t), .006, 4);
});
finish('wrap', .36);

// A rubber duck's short, reedy squeak with a falling pitch and a soft tail.
note(0, .233, .7, (t, u) => {
  const f = t * (344 - 92 * u) + .034 * sin(39 * t);
  const reed = sin(f) + .76 * sin(2 * f) + .66 * sin(3 * f) + .25 * sin(5 * f + .24 * u);
  return (.76 + .21 * sin(28 * t)) * Math.tanh(reed + .19 * random());
}, .024, 1.36);
finish('quack', .29);
