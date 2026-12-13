export function soundEffects(audible: () => boolean) {
  let context: AudioContext | undefined, noise: AudioBuffer | undefined;
  function unlock() {
    if (!audible() || !window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
  }
  function hiss() {
    const ctx = context;
    if (!ctx || !audible()) return;
    if (!noise) {
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 1.5), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
    }
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      vol = ctx.createGain();
    src.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.value = 3250;
    filter.Q.value = 0.75;
    const now = ctx.currentTime;
    vol.gain.setValueAtTime(0, now);
    vol.gain.linearRampToValueAtTime(0.13, now + 0.04);
    vol.gain.exponentialRampToValueAtTime(0.0003, now + 1.46);
    src.connect(filter).connect(vol).connect(ctx.destination);
    src.start(now);
  }
  function chime(...notes: number[]) {
    const ctx = context;
    if (!ctx || !audible()) return;
    notes.forEach((note, i) => {
      const osc = ctx.createOscillator(),
        vol = ctx.createGain(),
        now = ctx.currentTime + 0.105 * i;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, now);
      osc.frequency.exponentialRampToValueAtTime(note * 1.27, now + 0.09);
      vol.gain.setValueAtTime(0.001, now);
      vol.gain.linearRampToValueAtTime(0.063, now + 0.022);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      osc.connect(vol).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    });
  }
  /** Several hands at different distances. Each clap has two close
   * transients and a quieter reflection from the back of the set. */
  function applause() {
    const ctx = context;
    if (!ctx || !audible()) return;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(2, Math.ceil(2.85 * rate), rate);
    const left = buffer.getChannelData(0),
      right = buffer.getChannelData(1);
    for (let person = 0; person < 7; person++) {
      const interval = 0.22 + 0.072 * Math.random();
      const pan = 0.12 + 0.76 * (person / 6);
      for (let at = 0.01 + Math.random() * 0.3; at < 2.59; at += interval + Math.random() * 0.094) {
        const strength = (0.55 + 0.45 * Math.random()) * Math.min(1, (2.6 - at) * 1.9);
        for (const [delay, volume, tail] of [
          [0, 0.114, 0.011],
          [0.012, 0.072, 0.019],
          [0.047, 0.038, 0.042],
        ]) {
          const offset = Math.floor((at + delay) * rate);
          const decay = Math.exp(-1 / (rate * tail));
          let previous = 0,
            gain = volume * strength;
          for (let j = 0; j < rate * 0.14; j++) {
            const noise = 2 * Math.random() - 1;
            const tap = (noise - 0.46 * previous) * gain;
            gain *= decay;
            previous = noise;
            left[offset + j] += tap * (1 - pan);
            right[offset + j] += tap * pan;
          }
        }
      }
    }
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 1580;
    filter.Q.value = 0.62;
    source.connect(filter).connect(ctx.destination);
    source.start();
  }
  function mute(on: boolean) {
    if (!context) return;
    if (on) void context.suspend();
    else if (audible()) void context.resume();
  }
  return { unlock, hiss, chime, mute, applause };
}
