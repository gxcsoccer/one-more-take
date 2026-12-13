/** Model of the miniature set, in game time. Heat capacity of the tray is one.
 * The ice-water interface stays at 0°C. Each station is thermostatted. */
export const materials = ['steel', 'wood', 'plastic', 'rubber', 'air'] as const;
export type Material = typeof materials[number];
export const arrows = ['down', 'same', 'up'] as const;
export type Arrow = typeof arrows[number];
export type Liner = 'steel' | 'wood';
export type Station = 4 | 38;
export type Pair<T> = [T, T];
export type Load = { tray: number; melt: number };
export interface Leg { station: Station; liner: Liner; stop: boolean }
export const start: Load = { tray: 20, melt: 0 };
export const support = 2.88;
export const duration = (leg: Leg) => leg.stop ? 4 : 1;
const transfer = { steel: .30, wood: .04, plastic: .057, rubber: .035, air: .014 };
const intoIce = .02;

/** Integrate both T' = k(S − T) − .02T and melt' = .02T exactly. Never
 * feed a rounded thermometer value or a frame delta back into a trip. */
export function exchange(load: Load, time: number, material?: Material, station = 0): Load {
  const k = material ? transfer[material] : 0;
  const rate = k + intoIce, equilibrium = k * station / rate;
  const gap = load.tray - equilibrium, change = -Math.expm1(-rate * time);
  return {
    tray: load.tray - gap * change,
    melt: load.melt + intoIce * (equilibrium * time + gap * change / rate),
  };
}

export const visit = (load: Load, leg: Leg, fraction = 1) =>
  exchange(load, duration(leg) * fraction, leg.liner, leg.station);

export function deliver(legs: Pair<Leg>, rehearsal = false) {
  const first = visit(start, legs[0]), second = visit(first, legs[1]);
  const end = exchange(second, rehearsal ? 6 : 8);
  const stamps = Number(legs[0].stop) + Number(legs[1].stop);
  const result = stamps > 1 ? 'late' : !stamps && !rehearsal ? 'stamp' : end.melt > support ? 'slip' : 'right';
  return { first, second, end, result };
}

/** The five equal test cubes sit on identical little trays, all starting
 * at 0°C. Only the insulating layer changes. These are prop coefficients,
 * not a general ranking of plastics, woods and rubbers. */
export function melted(material: Material, time: number, station = 38, size = 1) {
  return Math.min(1, exchange({ tray: 0, melt: 0 }, time, material, station).melt / (.54 * size));
}

/** Isolated, identical empty trays. The second gains exactly what the
 * first loses. Ease out the final fraction of a degree to end the shot. */
export function couple(hotLeft: boolean, progress: number): Pair<number> {
  const difference = (hotLeft ? 17 : -17) * (1 - progress) ** 2;
  return [21 + difference, 21 - difference];
}
