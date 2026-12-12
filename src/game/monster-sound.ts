import { audioBus } from '../kit/audio';
import type { newNoise } from './monster-noise';
import type { Stats } from './monster-progress';

interface Picture {
  phase: string;
  waveIx: number;
  scale: number;
  noise: ReturnType<typeof newNoise>;
  stats: Stats;
  advice: string;
  hopping: boolean;
  grips: number;
}

/** Sonify changes in the picture. The dark pose contributes no scale,
 * warning, pitch or hint until the clapperboard reveals the shadow. */
export function soundtrack(base: string) {
  const bus = audioBus(base);
  let phase = 'intro', wave = -1, scale = 0, cooldown = 0, grips = 0;
  let stirring = false, cat = false, woke = 0, miss = false, asked = 0, right = 0;
  function update(dt: number, p: Picture) {
    const live = p.phase === 'live', visible = live ? p.scale : 0;
    const beds = live && p.noise.beds.some(m => !m.woken && m.meter >= .2);
    const hiss = live && !p.noise.cat.woken && p.noise.cat.meter >= .2;
    const missed = p.phase === 'shot' && !!p.advice;
    if (live && (wave !== p.waveIx || phase === 'intro' || phase === 'wrap')) void bus.play('clap');
    if (p.phase === 'shot' && phase === 'blind') void bus.play('clap');
    if (p.grips > grips) void bus.play('grip');
    if (beds && !stirring) void bus.play('stir');
    if (hiss && !cat) void bus.play('hiss');
    if (live && phase === 'live' && p.stats.woke > woke) void bus.play('wake');
    if (missed && !miss) void bus.play('miss');
    if (p.phase === 'cheer' && phase !== 'cheer') {
      void bus.play('hit', Math.max(.72, Math.min(1.25, 2.6 / p.scale)));
      if (p.hopping) void bus.play('hop');
    }
    if (p.phase === 'wrap' && phase === 'cheer') void bus.play('wrap');
    if (phase === 'quiz' && p.stats.asked > asked) void bus.play(p.stats.right > right ? 'wrap' : 'miss');
    cooldown = Math.max(0, cooldown - dt);
    if (!visible || !scale) scale = visible;
    else if (!cooldown && Math.abs(Math.log(visible / scale)) > .08) {
      void bus.play(visible > scale ? 'grow' : 'shrink', Math.max(.7, Math.min(1.3, 2.5 / visible)));
      scale = visible;
      cooldown = .15;
    }
    wave = p.waveIx; phase = p.phase; grips = p.grips;
    stirring = beds; cat = hiss; woke = p.stats.woke; miss = missed;
    asked = p.stats.asked; right = p.stats.right;
  }
  return { update, mute: bus.mute, get active() { return bus.active; } };
}
