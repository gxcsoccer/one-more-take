// The heat scale is deliberately accelerated. The fixed points are °C, the
// heat capacities and conductances are in game units, not a lab data table.
export const M = {
  Room: 0,
  Vacuum: 1,
  Air: 2,
  Metal: 3,
  Wood: 4,
  Plastic: 5,
  Rubber: 6,
  Glass: 7,
  Stone: 8,
  Ice: 9,
  Water: 10,
  Steam: 11,
  Wax: 12,
  Melt: 13,
  Blanket: 14,
  Mirror: 15,
  Cork: 16,
  Flame: 17,
  Plate: 18,
  Sun: 19,
  Freezer: 20,
} as const;
export type Material = (typeof M)[keyof typeof M];
export const dt = 1 / 60;
export const source = (m: number) => m === M.Room || m >= M.Flame;
export const gas = (m: number) => m === M.Air || m === M.Steam;
export const liquid = (m: number) => m === M.Water || m === M.Melt;
export const h2o = (m: number) => m >= M.Ice && m <= M.Steam;
export const wax = (m: number) => m === M.Wax || m === M.Melt;
export const open = (m: number) => m === M.Room || m === M.Vacuum;
export const fusion = 27,
  boiling = 156,
  softening = 19;
export const ambient = 20;
export const k = new Float64Array([
  0.0045, 0, 0.0007, 210, 1.25, 0.28, 0.19, 0.51, 1.5, 62, 81, 0.12, 0.36, 0.36, 0.065, 0.51, 0.12, 480, 355, 3.2,
  200,
]);
// Two half-cell resistances in series. Both the grid and an exposed
// isothermal sample see the same reservoir at the same temperature.
export function conductance(a: number, b: number) {
  const sum = k[a] + k[b];
  return sum ? (2 * k[a] * k[b]) / sum : 0;
}
export const capacity = new Float64Array([
  0.026, 0, 0.026, 1, 0.85, 0.94, 1, 0.95, 1.6, 1, 1, 1, 1, 1, 0.7, 0.95, 0.82, 1, 1, 1, 1,
]);

// Open atmosphere is held at room temperature. Its small conductance
// includes exchange with circulating air. A sealed sample of Air instead
// keeps its own energy and mass. Vacuum transfers no heat.
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class Field {
  readonly size: number;
  readonly material: Uint8Array;
  readonly amount: Float64Array;
  readonly energy: Float64Array;
  readonly temperature: Float64Array;
  readonly inverse: Float64Array;
  constructor(
    readonly width: number,
    readonly height: number,
    background: Material = M.Room
  ) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
      throw RangeError('Invalid grid');
    this.size = width * height;
    this.material = new Uint8Array(this.size);
    this.amount = new Float64Array(this.size);
    this.energy = new Float64Array(this.size);
    this.temperature = new Float64Array(this.size);
    this.inverse = new Float64Array(this.size);
    for (let i = 0; i < this.size; i++) this.put(i, background);
  }
  at(x: number, y: number) {
    return x + this.width * y;
  }
  inside(x: number, y: number) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }
  fill(b: Box, m: Material, t = ambient, n = 1) {
    if (!this.inside(b.x, b.y) || !this.inside(b.x + b.w - 1, b.y + b.h - 1) || b.w < 1 || b.h < 1)
      throw RangeError('Outside grid');
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) this.put(this.at(x, y), m, t, n);
  }
  put(i: number, m: Material, t = ambient, n = 1) {
    if (m === M.Room) t = ambient;
    if (m === M.Vacuum) n = 0;
    if (i < 0 || i >= this.size || !Number.isFinite(t + n) || (m !== M.Vacuum && n <= 0) || (!gas(m) && n > 1))
      throw RangeError('Invalid cell');
    const latent = m === M.Water ? fusion : m === M.Steam ? fusion + boiling : m === M.Melt ? softening : 0;
    this.assign(i, m, n, n * (capacity[m] * t + latent));
    if (source(m)) this.temperature[i] = t;
  }
  assign(i: number, m: Material, n: number, e: number) {
    this.material[i] = m;
    this.amount[i] = n;
    this.inverse[i] = source(m) || !capacity[m] ? 0 : 1 / (n * capacity[m]);
    this.energy[i] = e;
    this.read(i);
  }
  // One conserved quantity carries both sensible and latent heat. Across
  // a plateau the same function also works in reverse when cooling.
  read(i: number) {
    const m = this.material[i];
    if (m === M.Vacuum) {
      this.temperature[i] = ambient;
      return;
    }
    if (source(m)) return;
    const e = this.energy[i] * this.inverse[i];
    if (h2o(m)) {
      if (e < fusion) {
        this.material[i] = M.Ice;
        this.temperature[i] = Math.min(0, e);
      } else if (e < fusion + 100 + boiling) {
        this.material[i] = M.Water;
        this.temperature[i] = Math.min(100, e - fusion);
      } else {
        this.material[i] = M.Steam;
        this.temperature[i] = e - fusion - boiling;
      }
    } else if (wax(m)) {
      this.material[i] = e < 60 + softening ? M.Wax : M.Melt;
      this.temperature[i] = e < 60 + softening ? Math.min(60, e) : e - softening;
    } else this.temperature[i] = e;
  }
  heat(i: number, add: number) {
    if (!this.inverse[i]) return;
    this.energy[i] += add;
    this.read(i);
  }
  // A lumped body (e.g. a ring) can touch a bath across its whole surface.
  exchange(i: number, bath: number, rate: number) {
    if (this.inverse[i]) this.heat(i, ((bath - this.temperature[i]) * (1 - Math.exp(-rate * dt))) / this.inverse[i]);
  }
  expose(i: number, area: number) {
    this.exchange(i, ambient, conductance(this.material[i], M.Room) * area * this.inverse[i]);
  }
  solid(i: number) {
    const m = this.material[i],
      e = this.energy[i] * this.inverse[i];
    if (m === M.Ice) return Math.max(0, Math.min(1, 1 - e / fusion));
    if (m === M.Wax) return Math.max(0, Math.min(1, 1 - (e - 60) / softening));
    return +(m !== M.Room && m !== M.Vacuum && !gas(m) && !liquid(m));
  }
  // A moving object and its heat travel together.
  swap(i: number, j: number) {
    const m = this.material[i],
      n = this.amount[i],
      e = this.energy[i],
      t = this.temperature[i],
      c = this.inverse[i];
    this.material[i] = this.material[j];
    this.amount[i] = this.amount[j];
    this.energy[i] = this.energy[j];
    this.temperature[i] = this.temperature[j];
    this.inverse[i] = this.inverse[j];
    this.material[j] = m;
    this.amount[j] = n;
    this.energy[j] = e;
    this.temperature[j] = t;
    this.inverse[j] = c;
  }
}
