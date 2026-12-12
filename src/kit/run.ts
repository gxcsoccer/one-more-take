/** The sequence of a live shoot. It knows when a result can count.
 * The scene decides what constitutes a clean result. All times are seconds. */
export type Phase = 'intro' | 'live' | 'blind' | 'shot' | 'cheer' | 'wrap' | 'quiz';
type Transition = 'hit' | 'miss' | 'retry' | 'target' | 'wrap' | undefined;
export interface Wave { targets: readonly { blind?: boolean }[] }

/** A cut counts as complete at the start of the cheer, including on reload. */
export function cursor(waves: readonly Wave[], done: number) {
  for (const [wave, w] of waves.entries()) {
    if (done < w.targets.length) return { wave, target: done, blind: !!w.targets[done].blind };
    done -= w.targets.length;
  }
  return null;
}

const CHEER = 1.05;

export class Run {
  waveIx = 0;
  targetIx = 0;
  phase: Phase = 'intro';
  paused = false;
  readiness: 'title' | 'waiting' | 'moved' = 'waiting';
  progress = 0;
  age = 0;
  private revealed = false;

  constructor(private waves: readonly Wave[], private hold: number) {}

  get cheer() { return this.phase === 'cheer' ? this.age / CHEER : undefined; }
  get canMove() { return !this.paused && (this.phase === 'live' || this.phase === 'blind'); }
  get playing() { return ['live', 'blind', 'shot', 'cheer'].includes(this.phase); }
  get timing() { return this.canMove && this.readiness !== 'title'; }

  open(wave: number, target: number, pending = false) {
    this.waveIx = wave;
    this.targetIx = target;
    this.phase = pending ? 'shot' : this.waves[wave].targets[target].blind ? 'blind' : 'live';
    this.age = this.progress = 0;
    this.readiness = !target && !pending ? 'title' : 'waiting';
    this.revealed = false;
  }

  move() {
    if (this.canMove) this.readiness = 'moved';
  }

  submit() {
    if (this.paused || this.phase !== 'blind' || this.readiness !== 'moved') return false;
    this.phase = 'shot';
    this.age = 0;
    this.revealed = false;
    return true;
  }

  tick(dt: number, clean?: boolean): Transition {
    if (this.paused || !this.playing) return;
    this.age += dt;
    if (this.readiness === 'title' && this.age >= 2.6) this.readiness = 'waiting';
    if (this.phase === 'cheer') {
      if (this.age < CHEER) return;
      if (this.targetIx + 1 < this.waves[this.waveIx].targets.length) this.open(this.waveIx, this.targetIx + 1);
      else if (this.waveIx + 1 < this.waves.length) this.open(this.waveIx + 1, 0);
      else { this.phase = 'wrap'; return 'wrap'; }
      return 'target';
    }
    if (this.phase === 'live' && this.readiness === 'moved') {
      this.progress = Math.max(0, Math.min(1, this.progress + dt / this.hold * (clean ? 1 : -2)));
      if (this.progress < 1) return;
    } else if (this.phase === 'shot') {
      // An interactive reveal can keep the shutter open until the player continues.
      if (this.age < .8 || clean === undefined) return;
      if (this.revealed) {
        if (this.age < 3) return;
        this.phase = 'blind';
        this.readiness = 'waiting';
        return 'retry';
      }
      this.revealed = true;
      if (!clean) return 'miss';
    } else return;
    this.phase = 'cheer';
    this.age = 0;
    return 'hit';
  }
}
