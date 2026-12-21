// The expansion rules from feat/elements (expand, expansion-pair,
// fluids). The camera props supply the actual bore and tube scales
// instead of the exaggerated travel used in a demonstration.
import { ambient, gas, type Field } from './materials';

export const expanded = (t: number, increase: number, range: number) => 1 + increase * ((t - ambient) / range);

export const column = (t: number, start: number, height: number, rise: number, span: number) =>
  height + rise * ((t - start) / span);

export function pressure(f: Field, i: number) {
  return gas(f.material[i]) ? (f.amount[i] * (273.15 + f.temperature[i])) / 293.15 : 0;
}
