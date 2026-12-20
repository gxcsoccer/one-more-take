import { Field, M, gas, liquid, open, type Material } from './materials';

// Move a portion with its own energy. An emptied cell becomes either
// a vacuum in a closed vessel or open space in a landscape.
function shift(f: Field, i: number, j: number, n: number, empty: Material) {
  const kind = f.material[i] as Material;
  const previous = f.amount[i],
    all = n >= previous - 1e-12;
  if (all) n = previous;
  const energy = all ? f.energy[i] : (f.energy[i] * n) / previous;
  const same = f.material[j] === kind;
  f.assign(j, kind, (same ? f.amount[j] : 0) + n, (same ? f.energy[j] : 0) + energy);
  if (all) f.put(i, empty);
  else f.assign(i, kind, previous - n, f.energy[i] - energy);
}

// Gravity first, then spread sideways toward a free surface. The only
// legal destinations are free volume and unfilled cells of the same
// liquid. A pocket of explicitly trapped gas is neither.
function pour(f: Field, i: number, j: number, side: boolean) {
  const m = f.material[i],
    other = f.material[j];
  if (!liquid(m) || (!open(other) && other !== m)) return;
  const here = f.amount[i],
    there = m === other ? f.amount[j] : 0;
  const n = side ? (here - there) * 0.5 : Math.min(here, 1 - there);
  if (n < 1e-8) return;
  shift(f, i, j, n, other === M.Room ? M.Room : M.Vacuum);
}

export function pressure(f: Field, i: number) {
  return gas(f.material[i]) ? (f.amount[i] * (273.15 + f.temperature[i])) / 293.15 : 0;
}
function expand(f: Field, i: number, j: number) {
  const a = f.material[i],
    b = f.material[j];
  if ((a !== M.Vacuum && !gas(a)) || (b !== M.Vacuum && !gas(b)) || (a !== b && a !== M.Vacuum && b !== M.Vacuum))
    return;
  const diff = pressure(f, i) - pressure(f, j);
  if (Math.abs(diff) < 1e-10) return;
  const from = diff > 0 ? i : j,
    to = diff > 0 ? j : i;
  const n = (Math.abs(diff) * 293.15) / (546.3 + f.temperature[i] + f.temperature[j]);
  shift(f, from, to, Math.min(n, 0.5 * f.amount[from]), M.Vacuum);
}

export function flow(f: Field, reverse = false) {
  const w = f.width;
  const dx = reverse ? -1 : 1;
  for (let y = f.height - 1; y >= 0; y--) {
    for (let x = 0, i = y * w + (reverse ? w - 1 : 0); x < w; x++, i += dx) {
      const m = f.material[i];
      if (liquid(m)) {
        if (i + w < f.size) pour(f, i, i + w, false);
        if (x + 1 < w) pour(f, i, i + dx, true);
        if (x > 0) pour(f, i, i - dx, true);
      }
    }
  }
  for (let y = 0; y < f.height; y++) {
    for (let x = 0, i = y * w + (reverse ? w - 1 : 0); x < w; x++, i += dx) {
      const a = f.material[i];
      if (a !== M.Vacuum && !gas(a)) continue;
      // Scan upwards-moving steam from the top, so each parcel rises
      // at most one cell in a tick. Its mass remains on the grid.
      if (a === M.Steam && i >= w && f.material[i - w] === M.Room) {
        f.swap(i, i - w);
        continue;
      }
      if (x + 1 < w) expand(f, i, i + dx);
      if (i + w < f.size) expand(f, i, i + w);
    }
  }
}

// A sealed piston moves by one row at a time. Check the whole face
// before changing a single cell, so a blocked stroke is atomic.
export function compress(f: Field, x: number, y: number, width: number) {
  if (width <= 0 || !f.inside(x, y) || !f.inside(x + width - 1, y + 1)) return false;
  for (let j = 0; j < width; j++) {
    const i = f.at(x + j, y),
      m = f.material[i],
      b = f.material[i + f.width];
    if (m !== M.Vacuum && !gas(m)) return false;
    if (b !== M.Vacuum && (!gas(b) || (m !== M.Vacuum && m !== b))) return false;
  }
  for (let j = 0; j < width; j++) {
    const i = f.at(x + j, y);
    if (gas(f.material[i])) shift(f, i, i + f.width, f.amount[i], M.Vacuum);
    f.put(i, M.Glass);
  }
  return true;
}

// Opening a valve makes only the connected pocket atmospheric. Report
// the measured air it released, so a balance can account for the change.
export function vent(f: Field, i: number) {
  let released = 0;
  const queue = [i];
  while (queue.length) {
    const j = queue.pop()!;
    if (f.material[j] !== M.Air && f.material[j] !== M.Vacuum) continue;
    released += f.amount[j];
    f.put(j, M.Room, f.temperature[j]);
    if (j % f.width) queue.push(j - 1);
    if (j % f.width < f.width - 1) queue.push(j + 1);
    if (j >= f.width) queue.push(j - f.width);
    if (j + f.width < f.size) queue.push(j + f.width);
  }
  return released;
}
