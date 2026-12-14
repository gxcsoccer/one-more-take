import { smooth, windowed } from './model';

export const tools = ['can', 'lamp', 'screen'] as const;
export type Tool = (typeof tools)[number];
export const targets = ['leaf', 'soil', 'left', 'right'] as const;
export type Target = (typeof targets)[number];
type Aim = Partial<Record<Tool, Target>>;
type Day = 1 | 2 | 3;
export interface Note {
  day: Day;
  water: 'soil' | 'runoff' | 'moist';
  light: 'window' | 'leaf' | 'pot';
  wind: 'calm' | 'sheltered' | 'exposed';
  dry: number;
  dim: number;
}
export interface Care {
  level: 7;
  day: Day;
  notes: Note[];
  tray: Tool[];
  fit: Aim;
}

// A single pot moves from a sunny window to the studio to the wind set.
// Check this morning's soil. Yesterday's soak can still be felt today.
export function morning(notes: Note[] = []): Care {
  const day = (notes.length + 1) as Day;
  const tray: Tool[] = [],
    fit: Aim = {};
  const last = notes.at(-1);
  if (last?.water !== 'soil') tray.push('can');
  if (day >= 2) tray.push('lamp');
  if (day === 3) {
    fit.lamp = last?.light === 'leaf' ? 'leaf' : 'soil';
    tray.push('screen');
  }
  return { level: 7, day, notes, fit, tray };
}

export const choices = (tool: Tool): Target[] => (tool === 'screen' ? ['left', 'right'] : ['leaf', 'soil']);
export function aim(c: Care, tool: Tool, target?: Target | 'tray') {
  if (!c.tray.includes(tool) || !target) return false;
  if (target === 'tray') delete c.fit[tool];
  else if (choices(tool).includes(target)) c.fit[tool] = target;
  else return false;
  return true;
}

export function observe(c: Care) {
  if (!c.tray.every(k => c.fit[k])) return;
  const { day, fit } = c;
  const previous = c.notes.at(-1);
  const water = fit.can === 'leaf' ? 'runoff' : fit.can === 'soil' ? 'soil' : 'moist';
  const light = day === 1 ? 'window' : fit.lamp === 'leaf' ? 'leaf' : 'pot';
  const wind = day < 3 ? 'calm' : fit.screen === 'left' ? 'sheltered' : 'exposed';
  const startDry = previous?.dry ?? 1,
    startDim = previous?.dim ?? 0;
  const dry = water === 'runoff' ? startDry + 1 : 0;
  const dim = light === 'pot' ? startDim + 1 : 0;
  const note: Note = { day, water, light, wind, dry, dim };
  const misses: Tool[] = [];
  if (dry) misses.push('can');
  if (dim) misses.push('lamp');
  if (wind === 'exposed') misses.push('screen');
  const passed = misses.length === 0;
  const clean = passed && c.notes.every(n => !n.dry && !n.dim);
  const finale = passed && day === 3;
  const entry = {
    level: 7 as const,
    day,
    note,
    passed,
    clean,
    fault: misses.at(0),
    more: misses.length > 1,
    verdict: dry ? 'runoff' : dim ? 'dark' : !passed ? 'gust' : finale ? 'star' : 'cared',
  };
  const reactAt = day === 3 ? 4.1 : 3.35;
  const end = reactAt + (finale ? 2.47 : 1.22);
  function frame(seconds: number) {
    const t = Math.max(0, Math.min(end, seconds));
    const phase = t >= end ? 'result' : t >= reactAt ? 'react' : day === 3 && t > 2.38 ? 'wind' : 'day';
    const soak = water === 'moist' ? 1 : water === 'soil' ? smooth(t, 0.96, 1.86) : 0;
    const time = smooth(t, 1.48, reactAt + 0.69);
    const wind = day === 3 ? windowed(t, 2.39, 4.65, 0.59) : 0;
    return {
      kind: 'care' as const,
      t,
      phase,
      entry,
      soak,
      wind,
      dry: (startDry + (dry - startDry) * time) / 4,
      pale: (startDim + (dim - startDim) * time) / 2,
      pour: water === 'moist' ? 0 : windowed(t, 0.16, 1.71, 0.31),
      reaction: smooth(t, reactAt, reactAt + 0.93),
      close: finale ? smooth(t, reactAt + 0.28, end - 0.56) : 0,
    };
  }
  return { kind: 'care' as const, entry, passed, verdict: entry.verdict, reactAt, end, frame };
}
export type CareTake = NonNullable<ReturnType<typeof observe>>;
export type CareFrame = ReturnType<CareTake['frame']>;
