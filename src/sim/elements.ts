import { Field, M, type Material } from './elements/materials';
import { Heat } from './elements/heat';
import { flow } from './elements/fluids';

export * from './elements/materials';
export { compress, pressure, vent } from './elements/fluids';

/** One tick, two conservative operations. Rendering never drives a phase
 * change or a transfer. Use a back-and-forth sweep to avoid a preferred side. */
export class Elements extends Field {
  ticks = 0;
  private readonly thermal: Heat;
  constructor(width = 160, height = 120, background: Material = M.Room) {
    super(width, height, background);
    this.thermal = new Heat(this);
  }
  step() {
    const reverse = !!(this.ticks++ & 1);
    this.thermal.step(reverse);
    flow(this, reverse);
  }
}
