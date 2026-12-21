import { dist, dt, release, step, wetHeight, type Plant } from '../../sim/grow';
import { matchedProngs } from './noon';
import type { CloseUp } from './take';

// One negative and one positive take, with the same plant, light, camera,
// time of day and water stocks. Open just one of the two recorded routes.
export type Route = 1 | 2;
export function fromNegative(negative: Plant, route: Route) {
  const p = structuredClone(negative);
  p.water.forEach((w, i) => {
    if (i !== route) w.route = undefined;
    w.since = p.age;
  });
  return p;
}
function negativeOf(p: Plant) {
  const copy = structuredClone(p);
  release(copy);
  copy.gold = [];
  copy.income = -1;
  copy.leaves.forEach((l) => {
    l.wet = false;
    l.made = 0;
  });
  return copy;
}
export type Proof = { route: Route; reached: boolean; fed: boolean; seconds: number };
export class MatchCut {
  readonly negative: Plant;
  readonly live: Plant;
  choice?: Route;
  current?: Route;
  queued?: Route;
  // A second pick stays visible on the loupe. Let both measurements
  // finish before running the queued correction on the same negative.
  queue(route: Route) {
    if (this.current) this.queued = route === this.choice ? undefined : route;
  }
  elapsed = 0;
  results: Proof[] = [];
  attempts = 0;
  correct = false;
  missed = false;
  private remaining = 0;
  constructor(p: Plant, springRight = false) {
    this.live = structuredClone(p);
    release(this.live);
    this.negative = matchedProngs(negativeOf(p), springRight);
  }
  // After a dry prediction, first show the motionless tip, then its
  // verdict. Keep the reminder on that tip while the child chooses again.
  get dryChoice() {
    return this.choice === 1 && ((this.current === 1 && this.elapsed >= 1.29) || this.missed);
  }
  get choosing() {
    return !this.current && !this.correct;
  }
  choose(route: Route) {
    if (!this.choosing) return;
    this.queued = undefined;
    this.choice = route;
    this.results = [];
    this.attempts++;
    this.missed = false;
    return this.start(route);
  }
  private start(route: Route) {
    this.elapsed = 0;
    this.remaining = 0;
    this.current = route;
    return fromNegative(this.negative, route);
  }
  // The lens runs each exposure for exactly the same 174 fixed steps.
  tick(p: Plant, seconds: number) {
    if (!this.current) return;
    this.elapsed += seconds;
    this.remaining += seconds * 0.66;
    const end = this.negative.ticks + 174;
    while (this.remaining >= dt && p.ticks < end) {
      step(p);
      this.remaining -= dt;
    }
    if (p.ticks < end || this.elapsed < 4.8) return;
    this.results.push({
      route: this.current,
      reached: wetHeight(p) >= p.leaves[0].joint.s,
      fed: p.income >= 0,
      seconds: 174 * dt,
    });
    if (this.results.length === 1) return this.start(this.current === 1 ? 2 : 1);
    this.current = undefined;
    const [a, b] = this.results;
    this.correct = a.reached && a.fed && !b.reached && !b.fed;
    this.missed = !this.correct;
    if (this.correct) this.queued = undefined;
    return structuredClone(this.correct ? this.live : this.negative);
  }
}

// During the comparison the real plant stays off camera. A queued
// second choice does not shorten either of the fixed-length exposures.
export function compareRoots(c: CloseUp, seconds: number) {
  const proof = c.proof;
  if (!proof) return false;
  if (proof.choosing && proof.queued) {
    c.plant = proof.choose(proof.queued)!;
    c.clap = c.time;
    return false;
  }
  const next = proof.tick(c.plant, seconds);
  if (!next) return false;
  c.plant = next;
  if (proof.correct) {
    const w = next.water[2];
    if (w.contact) c.sip = { ...w.contact, at: c.time };
    return true;
  }
  if (proof.missed) c.miss = c.time;
  return false;
}

export function directHeat(c: CloseUp, g: NonNullable<CloseUp['grip']>, springRight: boolean) {
  if (!c.heat || c.photo !== undefined) return false;
  if (g.role === 'route' && !g.moved && c.proof && (g.turn === 1 || g.turn === 2)) {
    if (c.proof.current) c.proof.queue(g.turn);
    else if (c.proof.choosing) {
      c.plant = c.proof.choose(g.turn)!;
      c.clap = c.time;
    }
    return true;
  }
  if (c.testing) return false;
  const shade = g.role === 'shade' || g.role === 'sun';
  if (g.moved && !shade && !(g.role === 'leaf' && dist(g.start, g.at) > 28)) return false;
  if (g.role === 'card' && c.predictionReady) {
    c.proof = new MatchCut(c.plant, springRight);
    c.plant = structuredClone(c.proof.negative);
    c.payments.length = 0;
    c.clap = c.time;
    return true;
  }
  if (g.role === 'leaf') {
    c.heat.swap(g.blade);
    c.swing = c.time;
    return true;
  }
  if (shade || g.role === 'duck') {
    c.heat.shade(c.time);
    c.duck = c.time;
    return true;
  }
  return false;
}
