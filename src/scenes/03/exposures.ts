import { canClap } from './evidence';
import { guided, type Save } from './progress';
import { materials } from './rules';
import type { buildSet } from './set';

type Set = Awaited<ReturnType<typeof buildSet>>;
type Prints = HTMLCanvasElement[];
const duration = 1.22;

// Run the rehearsal and the real exposures through exactly the same shutter.
export function exposures(set: Set, shutter: () => void, developed: () => void) {
  const photos: Prints = [], examples: Prints = [];
  return {
    photos, examples,
    reset() { photos.length = examples.length = 0; },
    show(s: Save, time: number, age: number, dt: number) {
      const assist = guided(s);
      const trial = !s.exposed && (assist ? age < duration * 3 : !s.moved && age < 1.85);
      const printing = s.exposed || assist && trial;
      const index = Math.min(2, Math.floor(age / duration));
      const choice = s.exposed ? s.picks[index]! : assist && trial ? materials[index] : 'gauze';
      const since = age - index * duration;
      const open = !printing ? trial : since >= .13 && (since < duration - .08 || index === 2);
      set.update(dt, time, { rig: s.rig, actor: 'bear', mask: choice, power: Number(open), showRack: true,
        ready: canClap(s) || photos.length === 3, selection: printing || trial ? choice : s.picks[s.slot] ?? undefined });
      const film = s.exposed ? photos : examples;
      if (printing && since >= .76 && film.length === index) {
        shutter();
        void set.photo().then(picture => {
          film.push(picture);
          if (s.exposed) {
            set.duck.print(picture, false);
            if (film.length === 3) developed();
          }
        });
      }
      return { index, trial, photos, examples };
    },
  };
}
