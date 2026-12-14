import { smooth, windowed } from './model';

export const tools = ['can', 'lamp', 'screen'] as const;
export type Tool = (typeof tools)[number];
export const targets = ['leaf', 'soil', 'floor', 'face', 'off', 'left', 'right'] as const;
export type Target = (typeof targets)[number];
export const days = [1, 2, 3] as const;
export type Day = (typeof days)[number];
export type Aim = Partial<Record<Tool, Target>>;
export interface Care {
  level: 7;
  day: Day;
  plan: Aim[];
  scheduled: boolean[];
  readonly tray: Tool[];
  readonly fit: Aim;
}
export function planDays(): Care {
  return {
    level: 7,
    day: 1,
    plan: days.map(() => ({})),
    scheduled: days.map(() => false),
    tray: [...tools],
    get fit() {
      return this.plan[this.day - 1];
    },
  };
}
export const owner = (c: Care, k: Tool) => days.find(d => c.plan[d - 1][k] !== undefined);
export const ready = (c: Care) =>
  c.scheduled.every(Boolean) &&
  tools.every(k => {
    const using = c.plan.filter(p => p[k] !== undefined);
    return using.length === 0 || (using.length === 1 && choices(k).includes(using[0][k]!) && using[0][k] !== 'off');
  });
const allowed: Record<Tool, Target[]> = {
  can: ['leaf', 'soil', 'floor'],
  lamp: ['leaf', 'soil', 'face', 'off'],
  screen: ['left', 'right'],
};
export const choices = (tool: Tool) => allowed[tool];
export function noTools(c: Care) {
  c.plan[c.day - 1] = {};
  c.scheduled[c.day - 1] = true;
}
export function aim(c: Care, tool: Tool, target?: Target | 'tray') {
  if (!target || !c.tray.includes(tool)) return false;
  if (target !== 'tray' && !choices(tool).includes(target)) return false;
  // There is only one physical prop. Moving it to a new day also
  // updates the previous day card. Emptying a day keeps it scheduled.
  for (const p of c.plan) delete p[tool];
  if (target !== 'tray' && target !== 'off') c.fit[tool] = target;
  c.scheduled[c.day - 1] = true;
  return true;
}

export interface Note {
  day: Day;
  water: 'soil' | 'runoff' | 'floor' | 'none';
  light: 'window' | 'leaf' | 'face' | 'pot' | 'off';
  wind: 'calm' | 'sheltered' | 'exposed';
  wet: boolean;
  dry: number;
  dim: number;
  recovering: boolean;
}

// In this pot a soak is still evident the next morning. A single dim
// afternoon changes the pose, not the outcome. Daily cards are observations.
function record(day: Day, aim: Aim, last?: Note): Note {
  const water = aim.can === 'soil' ? 'soil' : aim.can === 'leaf' ? 'runoff' : aim.can === 'floor' ? 'floor' : 'none';
  const light =
    day === 1
      ? 'window'
      : aim.lamp === 'leaf'
        ? 'leaf'
        : aim.lamp === 'soil'
          ? 'pot'
          : aim.lamp === 'face'
            ? 'face'
            : 'off';
  const wind = day < 3 ? 'calm' : aim.screen === 'left' ? 'sheltered' : 'exposed';
  const wet = water === 'soil' || last?.water === 'soil';
  const dry = wet ? 0 : (last?.dry ?? 0) + 1;
  const dim = light === 'window' || light === 'leaf' ? 0 : (last?.dim ?? 0) + 1;
  return { day, water, light, wind, wet, dry, dim, recovering: wet && (last?.dry ?? 0) >= 2 };
}

export const dayLength = 3.22,
  gustAt = dayLength * 2 + 2.44;
export const verdictAt = gustAt + 1.86,
  portraitAt = verdictAt + 1.02,
  bowAt = portraitAt + 0.68;
export type CareMiss = 'parched' | 'dark' | 'gust';
export function observe(c: Care) {
  if (!ready(c)) return;
  const plan = c.plan.map(p => ({ ...p }));
  const notes: Note[] = [];
  for (const d of days) notes.push(record(d, plan[d - 1], notes.at(-1)));
  const last = notes[2];
  const spill = notes.find(n => n.water === 'runoff' || n.water === 'floor')?.day;
  const misses: { reason: CareMiss; tool: Tool; day: Day }[] = [];
  if (last.dry >= 2 || last.recovering) {
    const firstDry = notes.find(n => n.dry > 0)!;
    misses.push({ reason: 'parched', tool: 'can', day: spill ?? firstDry.day });
  }
  if (last.dim >= 2) misses.push({ reason: 'dark', tool: 'lamp', day: owner(c, 'lamp') ?? 2 });
  if (last.wind === 'exposed') misses.push({ reason: 'gust', tool: 'screen', day: 3 });
  const first = misses.at(0),
    passed = !first;
  const verdict: CareMiss | 'star' = first?.reason ?? 'star';
  const entry = {
    level: 7 as const,
    notes,
    spill,
    plan,
    passed,
    verdict,
    fault: first?.tool,
    problemDay: first?.day,
    more: misses.length > 1,
  };
  const end = passed ? bowAt + 2.54 : verdictAt + 2.37;
  function frame(seconds: number) {
    const t = Math.max(0, Math.min(end, seconds));
    const day: Day = t < dayLength ? 1 : t < dayLength * 2 ? 2 : 3;
    const local = t - (day - 1) * dayLength;
    const prev = notes[day - 2],
      note = notes[day - 1],
      aim = plan[day - 1];
    const phase =
      t >= end ? 'result' : t >= bowAt && passed ? 'bow' : t >= verdictAt ? 'react' : t >= gustAt ? 'wind' : 'day';
    // A wet second morning lets the leaves recover in the shot. A
    // day-three soak arrives too late to erase two dry days.
    const progress = smooth(local, note.water === 'soil' ? 1.08 : 0.56, dayLength - 0.14);
    const old = prev?.water === 'soil';
    const soak = old ? 1 : note.water === 'soil' ? smooth(local, 0.86, 1.85) : 0;
    const dry = (n?: Note) => (n?.recovering ? 0.46 : n?.dry === 1 ? 0.29 : n?.dry === 2 ? 0.88 : n?.dry ? 1 : 0);
    const mix = (start: number, target: number) => start + (target - start) * progress;
    const reaction = smooth(t, verdictAt, verdictAt + 1.24);
    const close = passed
      ? windowed(t, verdictAt + 0.07, bowAt + 0.33, 0.68)
      : 0.49 * windowed(t, verdictAt + 0.07, end - 0.12, 0.84);
    const bow = passed ? windowed(t, bowAt + 0.37, end - 0.16, 0.59) : 0;
    const parade = passed ? smooth(t, bowAt, bowAt + 0.92) : 0;
    return {
      kind: 'care' as const,
      t,
      local,
      day,
      phase,
      entry,
      note,
      aim,
      soak,
      drain: old && note.water === 'soil' ? windowed(local, 1.22, 3.19, 0.37) : 0,
      slip: spill === day ? windowed(local, note.water === 'floor' ? 0.95 : 1.69, dayLength - 0.02, 0.53) : 0,
      dry: mix(dry(prev), dry(note)),
      pale: mix((prev?.dim ?? 0) / 2, note.dim / 2),
      wind: windowed(t, gustAt, gustAt + 2.09, 0.49),
      pour: aim.can ? windowed(local, 0.17, 1.91, 0.31) : 0,
      reaction,
      close,
      bow,
      parade,
      curtain: passed ? smooth(t, bowAt + 0.65, end - 0.31) : 0,
      // No day is marked until its action has actually been shown.
      recorded: t >= verdictAt ? 3 : day - 1 + Number(day < 3 && local >= dayLength - 0.33),
    };
  }
  return { kind: 'care' as const, entry, passed, verdict, reactAt: verdictAt, end, frame };
}
export type CareTake = NonNullable<ReturnType<typeof observe>>;
export type CareFrame = ReturnType<CareTake['frame']>;

// After a second miss put the offending prop back in the frame. Leave
// the end-of-take observations intact, including what happened later.
export function evidenceFrame(shot: CareTake) {
  const { fault, spill, problemDay } = shot.entry;
  if (!fault) return;
  if (fault === 'screen') return shot.frame(gustAt + 0.94);
  if (fault === 'lamp') return shot.frame((Math.max(problemDay ?? 2, 2) - 1) * dayLength + 1.85);
  if (spill) return shot.frame((spill - 1) * dayLength + 2.62);
  return shot.frame(shot.end);
}
