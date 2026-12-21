import { M, ambient, capacity, dt, fusion, k, type Field, type Box } from '../elements';

// The long bars are thin. Group each cross-section at one temperature
// and integrate along the bar, even when its path is bent. Distance is
// in full-length straight bars. The thickness sets the mass per unit
// length and hence how much heat can remain in a disconnected bar.
export const span = 98;
const density = 102;

export class Conductor {
  readonly temperatures: Float64Array;
  private readonly upper: Float64Array;
  private readonly spacing: number;
  private readonly mass: number;
  private readonly material: typeof M.Metal | typeof M.Wood;
  constructor(
    readonly length: number,
    material: typeof M.Metal | typeof M.Wood = M.Metal
  ) {
    const n = Math.max(2, Math.round(length * span));
    this.temperatures = new Float64Array(n).fill(ambient);
    this.upper = new Float64Array(n);
    this.spacing = length / n;
    this.material = material;
    this.mass = this.spacing * density * capacity[material];
  }

  get tip() {
    return this.temperatures[this.temperatures.length - 1];
  }
  // Backward Euler for nearest-neighbour heat exchange. The same
  // contact flux leaves one slice and enters the next. A tridiagonal
  // solve is unconditionally stable, even with a one-cell bend.
  step(flame?: number, bath?: number, contact = 1) {
    const t = this.temperatures,
      u = this.upper,
      n = t.length;
    const ratio = k[this.material] / k[M.Metal];
    const scale = (dt * density) / this.mass;
    const joint = (scale * 0.46 * ratio) / this.spacing;
    // The growing flame touches more of the end face.
    const fire = flame === undefined ? 0 : scale * 6 * contact * contact;
    const sink = bath === undefined ? 0 : scale * 1.45;
    for (let i = 0; i < n; i++) {
      // Hot, exposed metal sheds heat to rising air. At rest only
      // the much smaller exchange with still room air remains.
      const air = dt * (0.004 + 0.88 * Math.min(1, Math.max(0, (t[i] - ambient) / 32)));
      const left = i ? joint * (1 + u[i - 1]) : fire;
      const right = i === n - 1 ? sink : joint;
      const diagonal = 1 + air + left + right;
      const input = (i ? joint * t[i - 1] : fire * (flame ?? 0)) + (i === n - 1 ? sink * (bath ?? 0) : 0);
      u[i] = -joint / diagonal;
      t[i] = (t[i] + input + air * ambient) / diagonal;
    }
    for (let i = n - 2; i >= 0; i--) t[i] -= u[i] * t[i + 1];
    return sink * this.mass * (this.tip - (bath ?? 0));
  }

  // A second small object touching a slice (the wax and its mat).
  contact(where: number, temperature: number, capacity: number, rate: number) {
    const start = Math.round((this.temperatures.length - 1) * where);
    const n = Math.min(16, this.temperatures.length - start);
    let transfer = 0;
    for (let i = start; i < start + n; i++) {
      const q =
        (this.temperatures[i] - temperature) *
        Math.min(1 / (1 / this.mass + n / capacity), (rate * dt * capacity) / n);
      this.temperatures[i] -= q / this.mass;
      transfer += q;
    }
    return transfer;
  }

  straight(f: Field, b: Box) {
    for (let x = 0; x < b.w; x++) {
      const t = this.temperatures[x];
      for (let y = 0; y < b.h; y++) f.put(f.at(b.x + x, b.y + y), this.material, t, (this.spacing * density) / b.h);
    }
  }
}

// A conductive tray spreads energy across the bottom face, under
// the entire block. Its melt stays in the tray. Pay the real latent
// heat of every row before moving upward. The field remains the
// source of truth for the key contacts, water mass and temperature.
export class IceTray {
  private row: number;
  constructor(
    private readonly f: Field,
    private readonly b: Box
  ) {
    this.row = b.y + b.h - 1;
  }
  get temperature() {
    return this.f.temperature[this.f.at(this.b.x, Math.max(this.b.y, this.row))];
  }
  supply(heat: number) {
    const { f, b } = this;
    const mass = b.w * b.h;
    // Slow, visible melting in a warm room, even without a source.
    heat += mass * dt * 0.00056 * (ambient - this.temperature);
    while (this.row >= b.y && heat > 0) {
      const i = f.at(b.x, this.row);
      const cost = Math.max(0, fusion - f.energy[i]);
      const each = Math.min(cost, heat / b.w);
      for (let x = 0; x < b.w; x++) f.heat(i + x, each);
      heat = Math.max(0, heat - each * b.w);
      if (each < cost) return;
      this.row--;
    }
    if (this.row < b.y && heat !== 0) {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) f.heat(f.at(x, y), heat / mass);
    }
  }
}
