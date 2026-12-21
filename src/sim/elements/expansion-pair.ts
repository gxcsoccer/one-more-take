import { Elements, M, ambient, pressure } from '../elements';
import { clamp } from './lab';

// Identical sealed samples, starting together on different hot plates.
// Compare their motion for exactly the same heating and cooling times.
export class ExpansionPair {
  readonly samples: Elements;
  readonly baths: readonly number[];
  guess = -1;
  higher = -1;
  constructor(readonly gas: boolean) {
    this.samples = new Elements(2, 1, gas ? M.Air : M.Water);
    this.baths = gas ? [95, 48] : [48, 92];
  }
  get asking() {
    return this.guess < 0;
  }
  get reached() {
    return this.higher >= 0;
  }
  get target() {
    return this.gas ? 84 : 162;
  }
  get back() {
    return this.gas ? 16 : 78;
  }
  get ready() {
    return this.reached && this.top <= this.back;
  }
  get top() {
    return Math.max(this.height(0), this.height(1));
  }
  height(i: number) {
    if (!this.gas) return 3 + 200 * clamp((this.samples.temperature[i] - 15) / 80);
    // At fixed ambient pressure, the increase in volume fills a
    // spherical cap of height h: V = pi h (3r^2 + h^2) / 6.
    const r = 35,
      flaskVolumeOverPi = 847960;
    const increase = flaskVolumeOverPi * Math.max(0, pressure(this.samples, i) - 1);
    return 2 * r * Math.sinh(Math.asinh((3 * increase) / r ** 3) / 3);
  }
  step(heating: boolean, cooling: boolean, boost: number) {
    if (this.asking) return;
    for (let i = 0; i < 2; i++) {
      if (heating) this.samples.exchange(i, this.baths[i], (0.35 + 0.65 * boost) * (this.gas ? 0.78 : 0.86));
      else if (cooling) this.samples.exchange(i, ambient, this.gas ? 3.32 : 2.15);
      else this.samples.exchange(i, ambient, 0.062);
    }
    if (!this.reached && this.top >= this.target) this.higher = this.height(0) > this.height(1) ? 0 : 1;
  }
}
