import { caughtAt, hitAt, span, type Script } from './performance';

/** Short toy sounds. The microphone and network aren't used. */
export function foley(audible: () => boolean) {
  let context: AudioContext | undefined;
  const notes = new Set<OscillatorNode>();
  function unlock() {
    if (!audible() || !window.AudioContext) return;
    try {
      context ??= new AudioContext();
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch { /* Keep a silent take playable. */ }
  }
  function clear() {
    for (const note of notes) note.stop();
    notes.clear();
  }
  function sound(start: number, end: number, length: number, delay = 0, level = 0.07) {
    const ctx = context;
    if (!ctx || !audible()) return;
    const tone = ctx.createOscillator(), gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(start, now);
    tone.frequency.exponentialRampToValueAtTime(end, now + length);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    tone.connect(gain).connect(ctx.destination);
    notes.add(tone);
    tone.onended = () => { notes.delete(tone); tone.disconnect(); gain.disconnect(); };
    tone.start(now);
    tone.stop(now + length + 0.01);
  }
  function roll(before: number, now: number, intro: number, script: Script) {
    const crossed = (when: number) => before < when && now >= when;
    if (intro && crossed(intro * 0.26)) sound(680, 164, 0.21);
    if (intro && (crossed(intro * 0.5) || crossed(intro * 0.69))) {
      sound(152, 69, 0.17, 0, 0.12);
      sound(124, 96, 0.11, 0.15);
    }
    if (script.curtain && crossed(intro + script.beats.length * span + 0.18)) {
      sound(293, 93, 0.31, 0, 0.12);
      sound(130, 570, 0.16, 0.24);
      [523, 659, 784, 1047].forEach((n, k) => sound(n, n, 0.38, 0.72 + 0.13 * k));
    }
    for (const [i, beat] of script.beats.entries()) {
      const offset = intro + i * span;
      const at = (time: number) => crossed(offset + time);
      if (at(0.12)) sound(177, 410, 0.18);
      if (beat.miss) {
        if (at(hitAt)) {
          sound(370, 63, 0.32, 0, 0.12);
          sound(123, 292, 0.13, 0.16);
        }
        continue;
      }
      if (at(0.6)) {
        if (beat.moves.includes('back')) [1050, 1575].forEach(n => sound(n, n, 0.8));
        if (beat.moves.includes('kick')) sound(124, 49, 0.31, 0, 0.13);
        if (beat.moves.includes('low')) {
          sound(790, 424, 0.16);
          sound(690, 432, 0.23, 0.17);
        }
      }
      if (beat.moves.includes('high') && at(caughtAt)) sound(341, 944, 0.22);
      if (!script.curtain && i === script.beats.length - 1 && at(1.39))
        [523, 659, 784, 1047].forEach((n, k) => sound(n, n, 0.26, 0.11 * k));
    }
  }
  return { unlock, clear, roll, snap: () => sound(490, 792, 0.09), clap: () => sound(255, 75, 0.09, 0, 0.11) };
}
