// A theatre model of a plant. Test the two jobs separately. A pole can
// hold the flower upright without carrying water, a hose can do the reverse.
export type Level = 1 | 2 | 3 | 4;
export const slots = ['foot', 'trunk', 'crown'] as const;
export type Slot = (typeof slots)[number];
export const parts = {
  cup: 'foot',
  roots: 'foot',
  sponge: 'foot',
  steel: 'trunk',
  hose: 'trunk',
  stem: 'trunk',
  shade: 'crown',
  leaves: 'crown',
  fan: 'crown',
} as const;
export type Part = keyof typeof parts;
export type Build = Partial<Record<Slot, Part>>;
export interface Board {
  level: Level;
  fit: Build;
  tray: Part[];
}
export interface Point {
  x: number;
  y: number;
}
export const all = Object.keys(parts) as Part[];
export const fixture = { foot: 'roots', trunk: 'stem', crown: 'leaves' } as const;
export const open = (level: Level, slot: Slot) => level === 4 || slots[level - 1] === slot;
export const complete = (b: Board) => slots.every(s => b.fit[s] && parts[b.fit[s]!] === s);
export const mounted = (b: Board, id: Part) => b.fit[parts[id]] === id;

export function setup(level: Level, random: () => number = Math.random): Board {
  const fit: Build = {};
  for (const s of slots) if (!open(level, s)) fit[s] = fixture[s];
  const tray = all.filter(id => open(level, parts[id]));
  if (level === 4)
    for (let i = tray.length - 1; i > 0; --i) {
      const j = Math.floor(random() * (i + 1));
      [tray[i], tray[j]] = [tray[j], tray[i]];
    }
  return { level, fit, tray };
}

// The tray is a set of physical places. Replacing a part returns the old
// part to its own place. Dropping it anywhere else cancels the gesture.
export function fit(b: Board, id: Part, site?: Slot | 'tray') {
  const slot = parts[id];
  if (!b.tray.includes(id)) return false;
  if (site === 'tray' && mounted(b, id)) delete b.fit[slot];
  else if (site === slot) b.fit[slot] = id;
  else return false;
  return true;
}

export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (t: number, a: number, b: number) => {
  const f = ramp(t, a, b);
  return f * f * (3 - 2 * f);
};
export const windowed = (t: number, a: number, b: number, edge = 0.25) =>
  smooth(t, a, a + edge) * (1 - smooth(t, b - edge, b));

export type Miss = 'loose' | 'sealed' | 'blocked' | 'floppy' | 'covered' | 'shiny';
export type Verdict = Miss | 'bloom';
export type Phase = 'wind' | 'day' | 'food' | 'react' | 'result';
export const dayAt = 2.22,
  foodAt = 5.52;

export function take(b: Board) {
  if (!complete(b)) return;
  const { foot, trunk, crown } = b.fit as Required<Build>;
  const held = foot !== 'sponge';
  const absorbed = held && foot === 'roots';
  const carried = absorbed && trunk !== 'steel';
  const supported = trunk !== 'hose';
  const upright = supported && held;
  const lit = crown !== 'shade';
  // The first failed shot ends this take. A folded hose still delivers
  // water, but the head has already sagged out of its mark for the close-up.
  const verdict: Verdict = !held
    ? 'loose'
    : !absorbed
      ? 'sealed'
      : !carried
        ? 'blocked'
        : !upright
          ? 'floppy'
          : !lit
            ? 'covered'
            : crown === 'fan'
              ? 'shiny'
              : 'bloom';
  const passed = verdict === 'bloom';
  const fault: Slot | undefined =
    !held || !absorbed ? 'foot' : !carried || !upright ? 'trunk' : !passed ? 'crown' : undefined;
  const entry = {
    level: b.level,
    foot,
    trunk,
    crown,
    held,
    absorbed,
    carried,
    supported,
    lit,
    madeFood: passed,
    verdict,
    fault,
    passed,
  };
  const reactAt = !held ? 1.06 : fault === 'foot' ? 3.98 : fault === 'trunk' ? 5.05 : passed ? 8.54 : 7.4;
  const end = reactAt + (passed ? 1.66 : held ? 1.56 : 2.18);
  const stop = !absorbed ? 0 : !carried ? 0.33 : 1;
  function frame(seconds: number) {
    const t = Math.max(0, Math.min(end, seconds));
    const phase: Phase = t >= end ? 'result' : t >= reactAt ? 'react' : t >= foodAt ? 'food' : t >= dayAt ? 'day' : 'wind';
    const wind = windowed(t, 0.15, dayAt, 0.56);
    const day = held ? smooth(t, dayAt, dayAt + 0.49) : 0;
    const lift = held ? 0 : smooth(t, 1.05, 1.98);
    const crash = held ? 0 : ramp(t, 1.87, 3.11);
    const fall = held && !supported ? smooth(t, 1.64, 2.84) : 0;
    const water = Math.min(stop, ramp(t, dayAt + 0.27, dayAt + 2.48));
    const reaction = smooth(t, reactAt, reactAt + 1.13);
    const dry = held && !carried ? reaction : 0;
    const leaves = carried && upright;
    const lesson = !held ? undefined : fault === 'foot' ? 'foot' : fault === 'trunk' ? 'trunk' : 'crown';
    const lensStart = lesson === 'foot' ? 2.62 : lesson === 'trunk' ? 3.42 : 5.36;
    const lens = lesson ? windowed(t, lensStart, reactAt + 0.52, 0.38) : 0;
    const light = leaves ? smooth(t, foodAt - 0.18, foodAt + 0.35) : 0;
    const food = passed ? ramp(t, foodAt + 1.18, reactAt) : 0;
    const bloom = passed ? reaction : 0;
    const gasp = !held ? windowed(t, 0.86, end, 0.3) : !passed ? smooth(t, reactAt - 0.22, reactAt + 0.16) : 0;
    return { t, phase, wind, day, lift, crash, fall, water, reaction, dry, lesson, lens, light, food, bloom, gasp, entry };
  }
  return { entry, passed, verdict, reactAt, end, frame };
}
export type Take = NonNullable<ReturnType<typeof take>>;
export type Frame = ReturnType<Take['frame']>;

// Shorten only the shots the child has actually seen. A first wind win,
// a new water failure and the first bloom always have a full screening.
export function segment(f: Frame) {
  const e = f.entry;
  if (f.phase === 'wind') return e.held ? 'wind' : 'flying';
  if (f.phase === 'day')
    return e.held && e.carried && e.supported ? (e.level === 2 ? 'support' : 'day') : 'day-' + e.verdict;
  if (e.level === 3 && f.phase === 'food') return 'leaf-' + e.verdict;
  return f.phase + '-' + e.verdict;
}
