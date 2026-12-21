// Energy per sample, in accelerated stage units. The five stations only
// use brass, trapped air and water in its three phases.
export const M = { Metal: 0, Air: 1, Ice: 2, Water: 3, Steam: 4 } as const;
export type Material = (typeof M)[keyof typeof M];
export const dt = 1 / 60;
export const ambient = 20;
export const fusion = 27,
  boiling = 156;
export const gas = (m: number) => m === M.Air || m === M.Steam;

export class Field {
  readonly material: Uint8Array;
  readonly amount: Float64Array;
  readonly energy: Float64Array;
  readonly temperature: Float64Array;
  readonly inverse: Float64Array;

  constructor(size: number, initial: Material = M.Metal) {
    this.material = new Uint8Array(size);
    this.amount = new Float64Array(size);
    this.energy = new Float64Array(size);
    this.temperature = new Float64Array(size);
    this.inverse = new Float64Array(size);
    for (let i = 0; i < size; i++) this.put(i, initial);
  }
  put(i: number, m: Material, t = ambient, n = 1) {
    if (i < 0 || i >= this.material.length || !Number.isFinite(t + n) || n <= 0 || (!gas(m) && n > 1))
      throw RangeError('Invalid sample');
    const capacity = m === M.Air ? 0.026 : 1;
    const latent = m === M.Water ? fusion : m === M.Steam ? fusion + boiling : 0;
    this.material[i] = m;
    this.amount[i] = n;
    this.inverse[i] = 1 / (n * capacity);
    this.energy[i] = n * (capacity * t + latent);
    this.read(i);
  }
  // The same conserved energy drives heating and cooling through both plateaux.
  private read(i: number) {
    const m = this.material[i];
    const e = this.energy[i] * this.inverse[i];
    if (m === M.Air || m === M.Metal) {
      this.temperature[i] = e;
    } else if (e < fusion) {
      this.material[i] = M.Ice;
      this.temperature[i] = Math.min(0, e);
    } else if (e < fusion + 100 + boiling) {
      this.material[i] = M.Water;
      this.temperature[i] = Math.min(100, e - fusion);
    } else {
      this.material[i] = M.Steam;
      this.temperature[i] = e - fusion - boiling;
    }
  }
  heat(i: number, add: number) {
    this.energy[i] += add;
    this.read(i);
  }
  exchange(i: number, bath: number, rate: number) {
    this.heat(i, ((bath - this.temperature[i]) * (1 - Math.exp(-rate * dt))) / this.inverse[i]);
  }
  solid(i: number) {
    if (this.material[i] !== M.Ice) return 0;
    return Math.max(0, Math.min(1, 1 - (this.energy[i] * this.inverse[i]) / fusion));
  }
}
