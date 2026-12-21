import { audioBus } from '../../kit/audio';
import type { Beat } from './rules';

export function soundtrack(enabled: () => boolean) {
  const bus = audioBus();
  const { tone } = bus;
  let audience: AudioBufferSourceNode | undefined;
  function quiet() {
    audience?.stop();
    audience = undefined;
  }
  window.addEventListener('pagehide', quiet);
  // Several pairs of hands, each with a slightly different beat and
  // timbre. One short buffer keeps the applause stoppable on pause.
  function applause() {
    const ctx = bus.context;
    if (!ctx || ctx.state !== 'running') return;
    quiet();
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(1.64 * rate), rate);
    const samples = buffer.getChannelData(0);
    for (let j = 0; j < 9; j++) {
      const interval = 0.195 + j * 0.012,
        brightness = 0.22 + 0.044 * j;
      for (let t = 0.08 + j * 0.03; t < 1.45; t += interval + 0.035 * Math.random()) {
        const onset = Math.floor(rate * t);
        const loudness = 0.215 * Math.min(1, (1.45 - t) * 2.9);
        let noise = 0;
        for (let k = 0; k < rate * 0.145; k++) {
          const age = k / rate;
          noise += brightness * (2 * Math.random() - 1 - noise);
          samples[onset + k] += loudness * noise * Math.exp(-38 * age) * Math.min(1, age * 1000);
        }
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.onended = () => {
      src.disconnect();
      if (audience === src) audience = undefined;
    };
    src.start();
    audience = src;
  }
  function play(event: Beat | 'applause', power = 1) {
    if (!enabled()) return;
    const up = power > 0;
    switch (event) {
      case 'applause':
        applause();
        break;
      case 'squeak':
        for (let i = 0; i < 3; i++) tone(570 + i * 175, 1730 - i * 293, 0.138, 0.056, i * 0.115, 'triangle');
        break;
      case 'whistle':
        tone(490, 1370, 0.46, 0.1);
        tone(1340, 1740, 0.81, 0.079, 0.29);
        tone(2060, 2400, 0.78, 0.03, 0.32);
        break;
      case 'ring':
        for (const ratio of [1, 2.54, 4.08])
          tone(480 * ratio, ratio * (up ? 401 : 632), 0.56 / Math.sqrt(ratio), 0.074 / ratio);
        break;
      case 'column':
        for (let i = 0; i < 3; i++) tone(213 + (up ? i : 2 - i) * 90, up ? 921 : 140, 0.19, 0.059, i * 0.052);
        break;
      case 'puff':
        tone(up ? 101 : 536, up ? 720 : 66, 0.48, 0.074, 0, 'triangle');
        break;
      case 'freeze':
      case 'thaw':
        for (let i = 0; i < 4; i++) tone(645 + i * 296, up ? 308 : 1830, 0.23, 0.038, 0.041 * i);
        break;
      case 'catch':
        tone(1180, 227, 0.115, 0.095, 0, 'triangle');
        tone(480, 141, 0.14, 0.075, 0.064);
        break;
      case 'chime':
        for (const hz of [784, 1568, 2112, 3140]) tone(hz, hz * 0.997, 1.3, 0.062);
        [523, 659, 784, 1047, 988, 1175, 1047].forEach((hz, i) =>
          tone(hz, hz, 0.53, 0.044, 0.28 + i * 0.155, 'triangle')
        );
        break;
      case 'bump':
        for (let i = 0; i < 4; i++) tone(220 + i * 172, 55 + i * 90, 0.21, 0.14 / (i + 1), i * 0.066, 'triangle');
        break;
      case 'splash':
        for (let i = 0; i < 10; i++) tone(151 + i * 33, 440 + (i % 3) * 131, 0.16, 0.05, i * 0.036);
        void bus.play('quack', 0.83);
        break;
      case 'trill':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.025, 0.34, 0.045, i * 0.068));
        break;
      case 'tick':
        tone(power > 2 ? 824 : 594, 218, 0.11, 0.044, 0, 'triangle');
        break;
      case 'laugh':
        void bus.play('quack', 1.22);
        break;
      case 'bow':
        void bus.play('quack', 0.93);
        break;
      case 'hop':
        void bus.play('hop', 0.84 + power * 0.079);
        break;
      default:
        void bus.play(event);
    }
  }
  function mute() {
    if (!enabled()) quiet();
    bus.mute(!enabled());
  }
  return { play, mute, pluck: (dir: number) => tone(dir === 1 ? 432 : 760, dir === 1 ? 875 : 403, 0.18, 0.044) };
}
export type Soundtrack = ReturnType<typeof soundtrack>;
