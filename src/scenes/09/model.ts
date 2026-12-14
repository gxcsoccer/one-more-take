// The director tests the particular model in front of this fan. The sizes
// below are properties of the props, not universal rules about plant species.
export type DoubleLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type Level = DoubleLevel | 7;
export const slots = ['foot', 'trunk', 'crown'] as const;
export type Slot = (typeof slots)[number];
export const parts = {
  bolt: 'foot', // The rehearsal uses its own anchored plate.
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
export const smallRig = { foot: 'shallow', trunk: 'short', crown: 'small' } as const;
const trays: Record<DoubleLevel, Part[]> = {
  1: ['cup', 'roots', 'sponge'],
  2: ['steel', 'hose', 'stem'],
  3: ['plastic', 'leaves', 'fan'],
  4: ['short', 'stem', 'small', 'leaves'],
  5: ['shallow', 'roots', 'short', 'stem', 'small', 'leaves'],
  6: ['shallow', 'roots', 'short', 'stem', 'small', 'leaves'],
};
export const open = (level: DoubleLevel, slot: Slot) => trays[level].some(id => parts[id] === slot);
export const complete = (b: Board) => slots.every(s => b.fit[s] && parts[b.fit[s]!] === s);
export const mounted = (b: Board, id: Part) => b.fit[parts[id]] === id;

// On the mixed trays each socket has its own group. Shuffle within a
// group, then check that taking the first prop from each isn't a solution.
export function setup(level: DoubleLevel, random: () => number = Math.random, previous?: Build): Board {
  const fit: Build =
    level === 5
      ? { ...smallRig }
      : level === 6
        ? { ...fixture, crown: previous?.crown === 'small' ? 'small' : 'leaves' }
        : {};
  const groups: Part[][] = [];
  for (const s of slots) {
    const row = trays[level].filter(id => parts[id] === s);
    if (!row.length) {
      fit[s] = level === 4 ? smallRig[s] : fixture[s];
      continue;
    }
    if (level >= 4)
      for (let i = row.length - 1; i > 0; --i) {
        const j = Math.floor(random() * (i + 1));
        [row[i], row[j]] = [row[j], row[i]];
      }
    groups.push(row);
  }
  if (level >= 4) {
    const first = { ...fit };
    for (const row of groups) first[parts[row[0]]] = row[0];
    if (!diagnose(level, first as Required<Build>).length) {
      const row = groups[level === 4 ? Math.floor(random() * 2) : 0];
      row.push(row.shift()!);
    }
  }
  return { level, fit, tray: groups.flat() };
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
  | 'buckled'
  | 'sealed'
  | 'stranded'
  | 'blocked'
  | 'floppy'
  | 'covered'
  | 'shiny'
  | 'counterfeit';
export type Verdict = Miss | 'bloom';
export type Phase = 'wind' | 'day' | 'food' | 'react' | 'result';
export const dayAt = 2.92,
  roofGust = 4.48,
  foodAt = 7.53,
  splitAt = foodAt + 2.61;
export const storm = (level: Level) => level === 4 || level === 5 || level === 6;
export const green = (id: Part) => id === 'leaves' || id === 'small';

// Independent faults are counted once each, in the order we can film them.
// Losing the anchor doesn't also count as losing delivery and making food.
function diagnose(level: DoubleLevel, { foot, trunk, crown }: Required<Build>) {
  const faults: { reason: Miss; site: Slot; test: 0 | 1 | 2 }[] = [];
  if (foot === 'sponge') faults.push({ reason: 'loose', site: 'foot', test: 0 });
  // On the exposed roof, water is filmed before the gust. The tall
  // articulated middle can fold while the stand-in remains anchored.
  if (level === 6) {
    if (foot === 'shallow') faults.push({ reason: 'stranded', site: 'foot', test: 1 });
    if (trunk === 'stem') faults.push({ reason: 'buckled', site: 'trunk', test: 0 });
    if (crown === 'leaves') faults.push({ reason: 'sail', site: 'crown', test: 0 });
    return faults;
  }
  if (foot === 'shallow' && storm(level)) {
    if (trunk === 'stem' || trunk === 'steel') faults.push({ reason: 'toppled', site: 'foot', test: 0 });
    if (level === 4 && crown === 'leaves') faults.push({ reason: 'sail', site: 'foot', test: 0 });
  }
  if (trunk === 'hose') faults.push({ reason: 'floppy', site: 'trunk', test: 0 });
  if (foot === 'cup' || foot === 'bolt') faults.push({ reason: 'sealed', site: 'foot', test: 1 });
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
  const roof = b.level === 6,
    folded = roof && first?.test === 0;
  const supported = trunk !== 'hose' && !folded;
  const lit = b.level !== 5 || trunk !== 'short';
  const entry = {
    level: b.level,
    roof,
    folded,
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
  const waterAt = roof ? 0 : dayAt,
    windAt = roof ? roofGust : 0;
  const reactAt = !held
    ? 1.06
    : !carried
      ? waterAt + 3.97
      : folded
        ? windAt + 1.96
        : !supported
          ? dayAt + 3.97
          : passed
            ? splitAt + 3.13
            : splitAt + 2.24;
  const end = reactAt + (passed ? 1.61 : held ? 1.68 : 2.52);
  const stop = !absorbed ? 0 : !carried ? 0.33 : 1;

  function frame(seconds: number) {
    const t = Math.max(0, Math.min(end, seconds));
    const trial: 'wind' | 'day' | 'food' =
      t >= foodAt && carried && supported
        ? 'food'
        : roof
          ? t < windAt || !carried
            ? 'day'
            : 'wind'
          : t < dayAt || !held
            ? 'wind'
            : 'day';
    const phase: Phase = t >= end ? 'result' : t >= reactAt ? 'react' : trial;
    const wind = roof && !carried ? 0 : windowed(t, windAt + 0.15, roof ? foodAt : dayAt, 0.6);
    const dayTime = t - waterAt;
    const day = held ? smooth(dayTime, 0, 0.49) : 0;
    const date = !held || dayTime < 0 ? 0 : dayTime < 1.38 ? 1 : dayTime < 2.88 ? 2 : t < splitAt + 0.57 ? 3 : 4;
    const lift = held ? 0 : smooth(t, 1.05, 1.98);
    const crash = held ? 0 : ramp(t, 1.87, 3.11);
    const fall = folded ? smooth(t, windAt + 0.52, windAt + 2.29) : trunk === 'hose' ? smooth(t, 0.89, 2.31) : 0;
    const water = Math.min(stop, ramp(dayTime, 0.27, 2.48));
    const reaction = smooth(t, reactAt, reactAt + 1.13);
    const dry = held && !carried ? smooth(dayTime, 2.81, reactAt - waterAt + 1.14) : 0;
    const pale = verdict === 'covered' ? smooth(t, foodAt, reactAt + 1.14) : 0;
    const leaves = carried && supported;
    const lesson: Slot | undefined = !held || folded ? undefined : leaves ? 'crown' : first?.site;
    const lensStart = lesson === 'crown' ? foodAt - 0.11 : waterAt;
    const lens = lesson ? windowed(t, lensStart, end - 0.13, 0.39) : 0;
    const light = leaves ? smooth(t, foodAt - 0.18, foodAt + 0.35) : 0;
    const sunshine = roof ? smooth(t, 0.91, 1.48) * (1 - fall) : light;
    // Same arrivals in the model and its close-up. In shade the light is
    // intercepted. A metal or plastic surface sheds the drops and bubbles.
    const arrive = smooth(t, foodAt + 0.21, splitAt - 0.22);
    const absorb = passed ? smooth(t, splitAt - 0.51, splitAt + 0.19) : 0;
    const bounce = leaves && lit && !green(crown) ? smooth(t, splitAt - 0.12, splitAt + 1.28) : 0;
    const food = passed ? ramp(t, splitAt, reactAt) : 0;
    const bloom = passed ? reaction : 0;
    const gasp = !held ? windowed(t, 0.86, end, 0.3) : !passed ? smooth(t, reactAt - 0.22, reactAt + 0.16) : 0;
    return {
      kind: 'double' as const,
      t,
      phase,
      trial,
      dayTime,
      sunshine,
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
      arrive,
      absorb,
      bounce,
      food,
      bloom,
      gasp,
      entry,
    };
  }
  return { kind: 'double' as const, entry, passed, verdict, reactAt, waterAt, windAt, end, frame };
}
export type Take = NonNullable<ReturnType<typeof take>>;
export type Frame = ReturnType<Take['frame']>;

// The new hazard gets a full screening even if the verdict repeats.
export function segment(f: Frame) {
  const e = f.entry;
  if (e.roof && (f.phase === 'wind' || f.phase === 'day'))
    return f.phase === 'day' ? (e.carried ? 'deep' : 'stranded') : 'roof-' + e.verdict;
  if (f.phase === 'wind') return !e.held || !e.supported ? e.verdict : storm(e.level) ? 'storm' + e.level : 'wind';
  if (f.phase === 'day') return !e.carried || !e.supported ? 'day-' + e.verdict : e.level === 6 ? 'deep' : 'day';
  if (f.phase === 'food') return e.level === 3 || e.level === 5 ? 'leaf-' + e.level + '-' + e.verdict : 'leaf-' + e.verdict;
  return f.phase + '-' + e.verdict;
}

export function playbackRate(section: string, seen: ReadonlySet<string>, replay: boolean) {
  if (replay || !seen.has(section)) return 1;
  return section === 'wind' ? 2.73 : section.startsWith('leaf') ? 2.19 : 2.41;
}
