import { base, manifest } from './manifest';

/** One stage, one audio bus. A missing clip is silent. Unlock from the
 * gesture itself, including touchend on iPad, never from the render loop. */
export function audioBus() {
  const files = new Map<string, Promise<ArrayBuffer | null>>();
  const clips = new Map<string, Promise<AudioBuffer | null>>();
  const playing = new Set<AudioScheduledSourceNode>();
  let ctx: AudioContext | undefined, off = false, generation = 0;
  let resumed: Promise<void> | undefined;
  const ready = manifest.then(filesByType => {
    for (const [name, path] of Object.entries(filesByType.audio ?? {})) {
      if (typeof path !== 'string') continue;
      files.set(name, fetch(`${base}assets/${path}`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null));
    }
  }).catch(() => {});

  function unlock() {
    if (document.hidden) return;
    try {
      if (!ctx) {
        const ac = ctx = new AudioContext();
        void ready.then(() => {
          for (const [name, file] of files) {
            clips.set(name, file.then(bytes => bytes && ac.decodeAudioData(bytes)).catch(() => null));
          }
        });
      }
      if (ctx.state !== 'running') resumed = ctx.resume().catch(() => {});
    } catch { /* No Web Audio on this device. */ }
  }
  for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(type, unlock, { capture: true });
  function stop() {
    generation++;
    for (const node of playing) node.stop();
    playing.clear();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);

  async function play(name: string, rate = 1) {
    if (off || document.hidden || !ctx) return;
    const at = performance.now(), ticket = generation;
    await ready;
    const buffer = await clips.get(name);
    if (ctx.state !== 'running') await resumed;
    if (!buffer || ctx.state !== 'running' || ticket !== generation || performance.now() - at > 250) return;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.playbackRate.value = rate;
    node.connect(ctx.destination);
    track(node);
    node.start();
  }
  function track(node: AudioScheduledSourceNode) {
    node.onended = () => { playing.delete(node); node.disconnect(); };
    playing.add(node);
  }
  function tone(hz: number, end: number, length: number, volume = 0.05, delay = 0, shape: OscillatorType = 'sine') {
    if (!ctx || ctx.state === 'closed' || off || document.hidden) return;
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
    track(o);
    o.start(at);
    o.stop(at + length + 0.02);
  }
  return {
    play, tone,
    get context() { return off || document.hidden ? undefined : ctx; },
    mute(on: boolean) { if (on && !off) stop(); off = on; },
    get active() { return playing.size; },
  };
}
