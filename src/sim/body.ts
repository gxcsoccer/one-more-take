// Fixed-step motion for the cookie puppet. All times are in seconds.
export const dt = 1 / 60;
export interface Point {
  x: number;
  y: number;
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(x, a));
export const ease = (x: number) => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
export const between = (a: Point, b: Point, u: number) => ({ x: mix(a.x, b.x, u), y: mix(a.y, b.y, u) });

export abstract class Organ {
  age = 0;
  private finishedAt = -1;
  get settled() {
    return this.finishedAt < 0 ? 0 : this.age - this.finishedAt;
  }
  protected finish() {
    this.finishedAt = this.age;
  }
  protected abstract advance(): void;
  step() {
    this.age += dt;
    if (this.finishedAt < 0) this.advance();
  }
}
