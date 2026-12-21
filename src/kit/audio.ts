import { base, manifest } from './manifest';

/** One stage, one audio bus. A missing clip is silent. Unlock from the
 * gesture itself, including touchend on iPad, never from the render loop. */
export function audioBus(names?: readonly string[]) {
  const files = new Map<string, Promise<ArrayBuffer | null>>();
  const clips = new Map<string, Promise<AudioBuffer | null>>();
  const playing = new Set<AudioBufferSourceNode>();
  let ctx: AudioContext | undefined, off = false, generation = 0;
  let resumed: Promise<void> | undefined;
  const ready = manifest.then(filesByType => {
    for (const [name, path] of Object.entries(filesByType.audio ?? {})) {
      if (typeof path !== 'string' || (names && !names.includes(name))) continue;
      files.set(name, fetch(`${base}assets/${path}`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null));
    }
  }).catch(() => {});

  function unlock() {
    if (off || document.hidden) return;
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
    node.onended = () => { playing.delete(node); node.disconnect(); };
    playing.add(node);
    node.start();
  }
  return {
    play,
    mute(on: boolean) { if (on && !off) stop(); off = on; },
    get active() { return playing.size; },
  };
}
