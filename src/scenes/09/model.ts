// The director tests the particular model in front of this fan. The sizes
// below are properties of the props, not universal rules about plant species.
export type DoubleLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type Level = DoubleLevel | 7;
export const slots = ['foot', 'trunk', 'crown'] as const;
export type Slot = (typeof slots)[number];
export const parts = {
  cup: 'foot',
  roots: 'foot',
  sponge: 'foot',
  shallow: 'foot',
  steel: 'trunk',
  hose: 'trunk',
  stem: 'trunk',
  short: 'trunk',
  plastic: 'crown',
  leaves: 'crown',
  fan: 'crown',
  small: 'crown',
} as const;
export type Part = keyof typeof parts;
export type Build = Partial<Record<Slot, Part>>;
export interface Board {
  level: DoubleLevel;
  fit: Build;
  tray: Part[];
}
export interface Point {
  x: number;
  y: number;
}
export const all = Object.keys(parts) as Part[];
const fixture = { foot: 'roots', trunk: 'stem', crown: 'leaves' } as const;
const sizes: Part[] = ['shallow', 'roots', 'short', 'stem', 'small', 'leaves'];
const trays: Record<DoubleLevel, Part[]> = {
  1: ['cup', 'roots', 'sponge'],
  2: ['steel', 'hose', 'stem'],
  3: ['plastic', 'leaves', 'fan'],
  4: [...sizes, 'sponge', 'hose', 'plastic'],
  5: [...sizes, 'cup', 'steel', 'fan'],
  6: ['cup', 'shallow', 'roots', 'steel', 'short', 'stem'],
};
export const open = (level: DoubleLevel, slot: Slot) => trays[level].some(id => parts[id] === slot);
export const complete = (b: Board) => slots.every(s => b.fit[s] && parts[b.fit[s]!] === s);
export const mounted = (b: Board, id: Part) => b.fit[parts[id]] === id;

export function setup(level: DoubleLevel, random: () => number = Math.random): Board {
  const fit: Build = {};
  for (const s of slots) if (!open(level, s)) fit[s] = fixture[s];
  const tray = trays[level].slice();
  if (level >= 4)
    for (let i = tray.length - 1; i > 0; --i) {
      const j = Math.floor(random() * (i + 1));
      [tray[i], tray[j]] = [tray[j], tray[i]];
    }
  return { level, fit, tray };
}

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

export type Miss =
  | 'loose'
  | 'toppled'
  | 'sail'
  | 'sealed'
  | 'stranded'
  | 'blocked'
  | 'floppy'
  | 'covered'
  | 'shiny'
  | 'counterfeit';
export type Verdict = Miss | 'bloom';
export type Phase = 'wind' | 'day' | 'food' | 'react' | 'result';
export const dayAt = 2.22,
  foodAt = 5.52;
export const storm = (level: Level) => level === 4 || level === 5;
export const green = (id: Part) => id === 'leaves' || id === 'small';

// Independent faults are counted once each, in the order we can film them.
// Losing the anchor doesn't also count as losing delivery and making food.
function diagnose(level: DoubleLevel, { foot, trunk, crown }: Required<Build>) {
  const faults: { reason: Miss; site: Slot; test: 0 | 1 | 2 }[] = [];
  if (foot === 'sponge') faults.push({ reason: 'loose', site: 'foot', test: 0 });
  if (foot === 'shallow' && storm(level)) {
    if (trunk === 'stem' || trunk === 'steel') faults.push({ reason: 'toppled', site: 'foot', test: 0 });
    else if (level === 4 && trunk === 'short' && crown === 'leaves') faults.push({ reason: 'sail', site: 'foot', test: 0 });
  }
  if (trunk === 'hose') faults.push({ reason: 'floppy', site: 'trunk', test: 0 });
  if (foot === 'cup') faults.push({ reason: 'sealed', site: 'foot', test: 1 });
  if (level === 6 && foot === 'shallow') faults.push({ reason: 'stranded', site: 'foot', test: 1 });
  if (trunk === 'steel') faults.push({ reason: 'blocked', site: 'trunk', test: 1 });
  if (level === 5 && trunk === 'short') faults.push({ reason: 'covered', site: 'trunk', test: 2 });
  if (crown === 'fan') faults.push({ reason: 'shiny', site: 'crown', test: 2 });
  if (crown === 'plastic') faults.push({ reason: 'counterfeit', site: 'crown', test: 2 });
  return faults;
}

export function take(b: Board) {
  if (!complete(b)) return;
  const { foot, trunk, crown } = b.fit as Required<Build>;
  const faults = diagnose(b.level, { foot, trunk, crown });
  const first = faults.at(0),
    passed = faults.length === 0;
  const verdict: Verdict = first?.reason ?? 'bloom';
  const held = !(first?.test === 0 && first.site === 'foot');
  const absorbed = held && (foot === 'roots' || (foot === 'shallow' && b.level !== 6));
  const carried = absorbed && trunk !== 'steel';
  const supported = trunk !== 'hose';
  const lit = b.level !== 5 || trunk !== 'short';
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
    fault: first?.site,
    test: first?.test,
    more: faults.length > 1,
    passed,
  };
  const reactAt = !held ? 1.06 : !carried ? 5.1 : !supported ? 5.04 : passed ? 9.12 : 7.65;
  const end = reactAt + (passed ? 1.52 : held ? 1.55 : 2.18);
  const stop = !absorbed ? 0 : !carried ? 0.33 : 1;

  function frame(seconds: number) {
    const t = Math.max(0, Math.min(end, seconds));
    const phase: Phase = t >= end ? 'result' : t >= reactAt ? 'react' : t >= foodAt ? 'food' : t >= dayAt ? 'day' : 'wind';
    const wind = windowed(t, 0.15, dayAt, 0.56);
    const day = held ? smooth(t, dayAt, dayAt + 0.49) : 0;
    const date = !held || t < dayAt ? 0 : t < 3.49 ? 1 : t < 4.67 ? 2 : t < 7.24 ? 3 : 4;
    const lift = held ? 0 : smooth(t, 1.05, 1.98);
    const crash = held ? 0 : ramp(t, 1.87, 3.11);
    const fall = held && !supported ? smooth(t, 0.81, 2.14) : 0;
    const water = Math.min(stop, ramp(t, dayAt + 0.27, dayAt + 2.48));
    const reaction = smooth(t, reactAt, reactAt + 1.13);
    const dry = held && !carried ? smooth(t, 4.67, reactAt + 1.14) : 0;
    const pale = verdict === 'covered' ? smooth(t, foodAt, reactAt + 1.14) : 0;
    const leaves = carried && supported;
    const lesson: Slot | undefined = !held ? undefined : leaves ? 'crown' : first?.site;
    const lensStart = lesson === 'foot' ? 2.65 : lesson === 'trunk' ? 3.02 : 5.29;
    const lens = lesson ? windowed(t, lensStart, reactAt + 0.67, 0.38) : 0;
    const light = leaves ? smooth(t, foodAt - 0.18, foodAt + 0.35) : 0;
    const food = passed ? ramp(t, foodAt + 1.19, reactAt) : 0;
    const bloom = passed ? reaction : 0;
    const gasp = !held ? windowed(t, 0.86, end, 0.3) : !passed ? smooth(t, reactAt - 0.22, reactAt + 0.16) : 0;
    return {
      kind: 'double' as const,
      t,
      phase,
      wind,
      day,
      date,
      lift,
      crash,
      fall,
      water,
      reaction,
      dry,
      pale,
      lesson,
      lens,
      light,
      food,
      bloom,
      gasp,
      entry,
    };
  }
  return { kind: 'double' as const, entry, passed, verdict, reactAt, end, frame };
}
export type Take = NonNullable<ReturnType<typeof take>>;
export type Frame = ReturnType<Take['frame']>;

// The new hazard gets a full screening even if the verdict repeats.
export function segment(f: Frame) {
  const e = f.entry;
  if (f.phase === 'wind') return !e.held || !e.supported ? e.verdict : storm(e.level) ? 'storm' : 'wind';
  if (f.phase === 'day') return !e.carried || !e.supported ? 'day-' + e.verdict : e.level === 6 ? 'deep' : 'day';
  if (f.phase === 'food') return e.level === 3 || e.level === 5 ? 'leaf-' + e.level + '-' + e.verdict : 'leaf-' + e.verdict;
  return f.phase + '-' + e.verdict;
}
