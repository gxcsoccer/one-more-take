import { audioBus } from './audio';
import { settings } from './save';

const events = ['grip', 'hop', 'wake', 'wrap'] as const;
export type Cue = (name: (typeof events)[number], rate?: number) => void;

// Each world owns one page. Unlock on the first gesture, even if the
// first sound is only played later, at a physics or scoring event.
const bus = typeof window === 'undefined' ? undefined : audioBus(events);
if (bus) {
  const sync = () => bus.mute(!settings().sound);
  sync();
  window.addEventListener('storage', sync);
  window.addEventListener('pageshow', sync);
}

export const cue: Cue = (name, rate) => void bus?.play(name, rate);
