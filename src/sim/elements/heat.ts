import { dt, Field, k, source } from './materials';

// Harmonic mean of two half-cell conductances. The worse conductor
// limits the contact in either direction. No heat crosses a vacuum.
const stride = k.length,
  substeps = 16;
const contact = new Float64Array(stride * stride);
for (let a = 0; a < stride; a++)
  for (let b = 0; b < stride; b++) {
    const sum = k[a] + k[b];
    if (sum) contact[a * stride + b] = (dt * 2 * k[a] * k[b]) / sum;
  }

export class Heat {
  private readonly a: Int32Array;
  private readonly b: Int32Array;
  private readonly rate: Float64Array;
  private count = 0;
  constructor(readonly field: Field) {
    const n = 2 * field.size;
    this.a = new Int32Array(n);
    this.b = new Int32Array(n);
    this.rate = new Float64Array(n);
  }
  private pair(i: number, j: number) {
    const f = this.field,
      mi = f.material[i],
      mj = f.material[j];
    const speed = contact[mi * stride + mj];
    if (!speed || (source(mi) && source(mj))) return;
    const inverse = f.inverse[i] + f.inverse[j];
    // Limit a transfer to an equal temperature, even when one cell
    // contains only a trace of liquid. A phase change slows it further.
    if (speed > 0.08) {
      const n = this.count++;
      this.a[n] = i;
      this.b[n] = j;
      this.rate[n] = Math.min(1 / inverse, speed / substeps);
    } else if (f.temperature[i] !== f.temperature[j]) transfer(f, i, j, Math.min(1 / inverse, speed));
  }
  step(reverse = false) {
    const f = this.field,
      w = f.width;
    this.count = 0;
    // Visit each shared edge once. Only a metal or water network pays
    // for small time steps. The rest of the picture uses the full step.
    for (let y = 0; y < f.height; y++)
      for (let x = 0, i = y * w; x < w; x++, i++) {
        if (x + 1 < w) this.pair(i, i + 1);
        if (i + w < f.size) this.pair(i, i + w);
      }
    for (let pass = 0; pass < substeps; pass++) {
      const backwards = Boolean(pass % 2) !== reverse;
      const offset = backwards ? -1 : 1;
      let n = backwards ? this.count - 1 : 0;
      for (let e = 0; e < this.count; e++, n += offset) {
        transfer(f, this.a[n], this.b[n], this.rate[n]);
      }
    }
  }
}

function transfer(f: Field, i: number, j: number, rate: number) {
  const q = (f.temperature[i] - f.temperature[j]) * rate;
  if (q) {
    f.heat(i, -q);
    f.heat(j, q);
  }
}
