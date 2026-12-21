import { audioBus } from '../../kit/audio';
import type { Beat } from './meal';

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

  function grit(time: number, duration: number, centre: number, volume: number) {
    if (!ctx || ctx.state !== 'running') return;
    const ac = ctx;
    const data = ac.createBuffer(1, Math.ceil(ac.sampleRate * duration), ac.sampleRate);
    const samples = data.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples.length, 2);
    const source = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain();
    source.buffer = data;
    filter.type = 'bandpass';
    filter.frequency.value = centre;
    filter.Q.value = 1.35;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start(ac.currentTime + time);
  }
  function play(e: Beat, p = 0) {
    if (!enabled()) return;
    switch (e) {
      case 'juice':
        grit(0, 0.41, 872, 0.088);
        for (let i = 0; i < 4; i++) tone(520 - 47 * i, 137 + 51 * i, 0.16, 0.044, 0.063 * i);
        break;
      case 'rumble':
        for (let i = 0; i < 4; i++) tone(80 + i * 10, 48 + 13 * (i % 2), 0.29, 0.082, 0.123 * i, 'triangle');
        grit(0.05, 0.58, 190, 0.16);
        break;
      case 'parcel':
        tone(217, 85, 0.12, 0.08, 0.16);
        tone(110, 457, 0.22, 0.12, 0.91);
        grit(0.92, 0.15, 644, 0.11);
        void bus.play('quack', 0.87);
        break;
      case 'paper':
        grit(0.01, 0.14, 3620, 0.21);
        grit(0.09, 0.23, 2232, 0.13);
        break;
      case 'press':
        tone(121 + p * 71, 92, 0.24, 0.092, 0, 'triangle');
        grit(0.02, 0.082, 1499, 0.14);
        break;
      case 'chomp':
        for (let i = 0; i < 5; i++) grit(i * 0.024, 0.063, 1950 + i * 600, 0.19 - 0.062 * p);
        tone(344 + p * 131, 102, 0.13, 0.09, 0, 'triangle');
        tone(711, 395, 0.098, 0.038, 0.095);
        break;
      case 'rock':
        tone(135 + p * 45, 420, 0.19, 0.063);
        tone(265, 109, 0.23, 0.048, 0.105);
        grit(0, 0.24, 651, 0.075);
        break;
      case 'jam':
      case 'back':
        tone(186, 765, 0.25, 0.12, 0, 'triangle');
        tone(769, 212, 0.42, 0.11, 0.23, 'triangle');
        void bus.play('quack', 1.35);
        break;
      case 'burp':
        for (let i = 0; i < 19; i++) {
          const from = 91 - (31 * i) / 18 + 32 * Math.sin(0.32 * i);
          tone(from, from * 1.16, 0.21, 0.12, 0.059 * i, 'sawtooth');
        }
        grit(0.12, 0.73, 440, 0.17);
        void bus.play('quack', 0.62);
        break;
      case 'squeeze':
        tone(280 + p * 180, 93, 0.22, 0.08);
        tone(130, 391 + p * 130, 0.26, 0.065, 0.08);
        break;
      case 'drop':
      case 'pop':
      case 'gulp':
        tone(321 + p * 118, 840 + p * 127, 0.12, 0.057, 0.02);
        tone(114 + p * 30, 255, 0.21, 0.09);
        if (e === 'gulp') tone(332, 84, 0.35, 0.07, 0.15);
        break;
      case 'gold':
      case 'chime':
      case 'bell':
        for (let i = 0; i < (e === 'gold' ? 2 : e === 'bell' ? 3 : 5); i++) {
          const key = [659, 783, 988, 1175, 1568][i] * (1 + 0.38 * p);
          tone(key, key, 0.52, 0.046, i * 0.09);
          tone(key * 2.01, key * 2, 0.35, 0.013, i * 0.09);
        }
        break;
      case 'click':
        grit(0, 0.089, 3570, 0.57);
        grit(0.13, 0.07, 1770, 0.71);
        tone(1660, 260, 0.085, 0.079, 0, 'triangle');
        tone(1230, 196, 0.07, 0.091, 0.13, 'triangle');
        break;
      case 'print':
      case 'swish':
        grit(0, e === 'print' ? 0.61 : 0.18, 2209, 0.15);
        tone(127, 62, 0.13, 0.047, 0, 'triangle');
        break;
      case 'wind':
      case 'knock':
        tone(259, 80, 0.2, 0.091, 0, 'triangle');
        tone(658, 260, 0.059, 0.052);
        if (e === 'wind') void bus.play('grow', 0.98);
        break;
      case 'drum':
        tone(109, 53, 0.38, 0.13, 0);
        tone(339, 122, 0.28, 0.046, 0.16);
        break;
      case 'slate':
        void bus.play('clap');
        break;
      case 'quack':
        void bus.play('quack', 1.11);
        break;
    }
  }
  function mute() {
    bus.mute(!enabled());
    if (ctx && !enabled() && ctx.state === 'running') void ctx.suspend().catch(() => {});
    if (enabled()) unlock();
  }
  return { play, mute };
}
