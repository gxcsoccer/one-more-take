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
export const ready = (c: Care) => c.scheduled.every(Boolean);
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
  if (target === 'tray' || (target === 'off' && tool === 'lamp')) delete c.fit[tool];
  else if (choices(tool).includes(target)) c.fit[tool] = target;
  else return false;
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

export const dayLength = 4.75,
  gustAt = dayLength * 2 + 2.81;
export const verdictAt = gustAt + 2.09,
  portraitAt = verdictAt + 1.72,
  bowAt = portraitAt + 1.18;
export type CareMiss = 'parched' | 'dark' | 'gust';
export function observe(c: Care) {
  if (!ready(c)) return;
  const plan = c.plan.map(p => ({ ...p }));
  const notes: Note[] = [];
  for (const d of days) notes.push(record(d, plan[d - 1], notes.at(-1)));
  const last = notes[2];
  const misses: { reason: CareMiss; tool: Tool; day: Day }[] = [];
  if (last.dry >= 2 || last.recovering) {
    const firstDry = notes.find(n => n.dry > 0)!;
    misses.push({ reason: 'parched', tool: 'can', day: firstDry.day });
  }
  if (last.dim >= 2) misses.push({ reason: 'dark', tool: 'lamp', day: 2 });
  if (last.wind === 'exposed') misses.push({ reason: 'gust', tool: 'screen', day: 3 });
  const first = misses.at(0),
    passed = !first;
  const verdict: CareMiss | 'star' = first?.reason ?? 'star';
  const entry = {
    level: 7 as const,
    notes,
    plan,
    passed,
    verdict,
    fault: first?.tool,
    problemDay: first?.day,
    more: misses.length > 1,
  };
  const end = passed ? bowAt + 3.62 : verdictAt + 2.86;
  function frame(seconds: number) {
    const t = Math.max(0, Math.min(end, seconds));
    const day: Day = t < dayLength ? 1 : t < dayLength * 2 ? 2 : 3;
    const local = t - (day - 1) * dayLength;
    const prev = notes[day - 2],
      note = notes[day - 1],
      aim = plan[day - 1];
    const phase =
      t >= end ? 'result' : t >= bowAt && passed ? 'bow' : t >= verdictAt ? 'react' : t >= gustAt ? 'wind' : 'day';
    const progress = smooth(local, 1.31, 4.35);
    const old = prev?.water === 'soil';
    const soak = old ? 1 : note.water === 'soil' ? smooth(local, 0.86, 1.85) : 0;
    const dry = (n?: Note) => (n?.recovering ? 0.52 : n?.dry === 1 ? 0.18 : n?.dry === 2 ? 0.74 : n?.dry ? 1 : 0);
    const mix = (start: number, target: number) => start + (target - start) * progress;
    const reaction = smooth(t, verdictAt, verdictAt + 1.24);
    const close = passed
      ? windowed(t, verdictAt + 0.07, bowAt + 0.56, 1.16)
      : 0.49 * windowed(t, verdictAt + 0.07, end - 0.12, 0.84);
    const bow = passed ? windowed(t, bowAt + 0.61, end - 0.32, 0.86) : 0;
    const parade = passed ? smooth(t, bowAt, bowAt + 1.35) : 0;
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
      dry: mix(dry(prev), dry(note)),
      pale: mix((prev?.dim ?? 0) / 2, note.dim / 2),
      wind: windowed(t, gustAt, gustAt + 2.54, 0.62),
      pour: aim.can ? windowed(local, 0.17, 1.91, 0.31) : 0,
      reaction,
      close,
      bow,
      parade,
      curtain: passed ? smooth(t, bowAt + 0.89, end - 0.49) : 0,
      // No day is marked until its action has actually been shown.
      recorded: t >= verdictAt ? 3 : day - 1 + Number(day < 3 && local >= 4.04),
    };
  }
  return { kind: 'care' as const, entry, passed, verdict, reactAt: verdictAt, end, frame };
}
export type CareTake = NonNullable<ReturnType<typeof observe>>;
export type CareFrame = ReturnType<CareTake['frame']>;
