import { audioBus } from '../../kit/audio';
import type { Beat } from './rules';

export function soundtrack(enabled: () => boolean) {
  const bus = audioBus();
  let ctx: AudioContext | undefined;
  function unlock() {
    if (!enabled() || !window.AudioContext) return;
    try {
      ctx ??= new AudioContext();
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    } catch {
      // A device without Web Audio can still play the scene.
    }
  }
  for (const key of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(key, unlock, { capture: true });
  // Short, different attacks let a player count detents by ear.
  function tone(hz: number, end: number, length: number, volume = 0.05, delay = 0, shape: OscillatorType = 'sine') {
    if (!ctx || ctx.state === 'closed' || !enabled()) return;
    const o = ctx.createOscillator(),
      gain = ctx.createGain(),
      at = ctx.currentTime + delay;
    o.type = shape;
    o.frequency.setValueAtTime(hz, at);
    o.frequency.exponentialRampToValueAtTime(end, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(gain).connect(ctx.destination);
    o.start(at);
    o.stop(at + length + 0.02);
  }
  function play(event: Beat, power = 1) {
    if (!enabled()) return;
    const up = power > 0;
    switch (event) {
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
    bus.mute(!enabled());
    if (ctx && !enabled() && ctx.state === 'running') void ctx.suspend().catch(() => {});
    if (enabled()) unlock();
  }
  return { play, mute, pluck: (dir: number) => tone(dir === 1 ? 432 : 760, dir === 1 ? 875 : 403, 0.18, 0.044) };
}
export type Soundtrack = ReturnType<typeof soundtrack>;
