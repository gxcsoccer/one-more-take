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
  function mute(on: boolean) {
    if (!context) return;
    if (on) void context.suspend();
    else if (audible()) void context.resume();
  }
  return { unlock, hiss, chime, mute };
}
