import { angle, armMove, clamp, ease, elbow, ends, knee, mix, p, pieStart, side, swing,
  type Board, type Move, type Pin, type Point, type Tube } from './model';

export type Limb = 'arm' | 'leg';
export type Reason = 'loose' | 'away' | 'stuckHigh' | 'stuckLow' | 'wrongKick' | 'wrongBack' |
  'noArm' | 'noLeg' | 'noBloodArm' | 'noBloodLeg' | 'return' | 'air' | 'noFood' | 'stomach' | 'both' |
  'bone' | 'armBone' | 'fork';
export type Miss = { reason: Reason; limb: Limb; at?: Point; muscle?: number };
export type Beat = { moves: Move[]; arm: number; leg: number; miss: Miss | null };
export const span = 1.92;
export const limbOf = (move: Move): Limb => armMove(move) ? 'arm' : 'leg';

/** In this suit the two coloured arrivals make a muscle available.
 * Only a cue from the storyboard calls for a pull. */
export function circuit(b: Board) {
  const fitted = (gap: Tube) => b.parts.some(q => q.kind === 'tube' && q.site === gap);
  const joined = (gap: Tube) => !b.gaps.includes(gap) || fitted(gap);
  const oxygen = joined('air'), nutrients = joined('gut');
  const split = !!b.split, fork = split && joined('fork');
  function limb(id: Limb) {
    const out = split ? fork : joined(id), back = joined(id === 'arm' ? 'armBack' : 'legBack');
    return { out, back, round: out && back, ready: out && back && oxygen && nutrients };
  }
  const arm = limb('arm'), leg = limb('leg'), stomach = fitted('stomach');
  return { oxygen, nutrients, split, fork, stomach, arm, leg, complete: arm.ready && leg.ready && !stomach };
}
export type Flow = ReturnType<typeof circuit>;
const opposite: Record<Move, Move> = { high: 'low', low: 'high', kick: 'back', back: 'kick' };
const reversed: Record<Move, Reason> = {
  high: 'away', low: 'stuckHigh', kick: 'wrongKick', back: 'wrongBack',
};
export function muscles(b: Board, move: Move) {
  return b.parts.flatMap((part, i) =>
    part.kind === 'muscle' && part.site && side(part.site as Pin) === move ? [i] : []);
}

function command(b: Board, flow: Flow, move: Move, from: number) {
  const limb = limbOf(move);
  const correct = muscles(b, move), wrong = muscles(b, opposite[move]);
  const first = correct[0] ?? wrong[0];
  const fail = (reason: Reason, at?: Point, muscle?: number, to = from) =>
    ({ to, miss: { reason, limb, at, muscle } as Miss });
  // The hand on a repeat miss touches a muscle or the actual upstream
  // stop. It must never jump to the centre of an empty socket.
  if (!flow.oxygen) return fail(flow.nutrients ? 'air' : 'both', ends('air')[0]);
  if (!flow.nutrients) return fail(flow.stomach ? 'stomach' : 'noFood', ends('gut')[0]);
  if (flow.split && !flow.fork) return fail('fork', ends('fork')[0]);
  if (!flow[limb].out)
    return fail(limb === 'arm' ? 'noBloodArm' : 'noBloodLeg', first == null ? ends(limb)[0] : undefined, first);
  if (!flow[limb].back) return fail('return', ends(limb === 'arm' ? 'armBack' : 'legBack')[0]);
  // A quiet limb also needs its outward and return route. Never award
  // a take on the strength of the cued muscle alone.
  if (!flow.complete) {
    const other = limb === 'arm' ? 'leg' : 'arm';
    if (flow.stomach) return fail('stomach', ends('stomach')[0]);
    if (!flow[other].out) return fail(other === 'arm' ? 'noBloodArm' : 'noBloodLeg', ends(other)[0]);
    return fail('return', ends(other === 'arm' ? 'armBack' : 'legBack')[0]);
  }
  const bone = b.parts.find(q => q.kind === 'bone');
  if (limb === 'leg' && bone?.site === null && first != null) return fail('bone', undefined, first);
  if (limb === 'arm' && b.missingArm) return fail('armBone', undefined, first);
  if (correct.length) return { to: angle[move], miss: null };
  if (wrong.length) {
    const reason = move === 'high' && from === angle.low ? 'stuckLow' : reversed[move];
    return fail(reason, undefined, wrong[0], angle[opposite[move]]);
  }
  const off = b.parts.findIndex(q => q.kind === 'muscle' && !q.site);
  if (off >= 0) return fail('loose', undefined, off);
  const extra = b.parts.findIndex(q => q.kind === 'muscle' && !q.fixed && q.site &&
    muscles(b, side(q.site as Pin)).length > 1);
  const other = b.parts.findIndex(q => q.kind === 'muscle' && !q.fixed);
  return fail(limb === 'arm' ? 'noArm' : 'noLeg', undefined, extra >= 0 ? extra : other);
}

export function plan(b: Board) {
  const flow = circuit(b);
  const beats: Beat[] = [];
  const start = b.take === 2 ? angle.high : 0;
  let arm = start, leg = 0;
  for (const moves of b.beats) {
    let miss: Miss | null = null;
    for (const move of moves) {
      const id = limbOf(move);
      const result = command(b, flow, move, id === 'arm' ? arm : leg);
      if (id === 'arm') arm = result.to;
      else leg = result.to;
      miss ??= result.miss;
    }
    beats.push({ moves, arm, leg, miss });
    if (miss) break;
  }
  const miss = beats.at(-1)!.miss, curtain = b.take === 7 && !miss;
  return { flow, start, beats, miss, curtain, duration: span * beats.length + (curtain ? 2.45 : 0) };
}
export type Script = ReturnType<typeof plan>;
export const intake = 4.95, closeUp = 10.4;
export const supplyTime = (b: Board, seen: boolean) =>
  b.take < 4 ? 0 : b.take >= 6 || seen ? 1.85 : b.take === 5 ? closeUp : intake;

const hand = (r: number) => swing(elbow, 216, 0, r);
const resting = (w: Point) => p(w.x, w.y - 44);
const contact = resting(hand(angle.high));
const splat = p(285, 151);
const meet = (pieStart.x - contact.x) / (pieStart.x - splat.x);
const arc = (mix(pieStart, splat, meet).y - contact.y) / (meet * (1 - meet));
const launch = 0.46, airTime = 1.13;
export const caughtAt = launch + meet * airTime;
export const hitAt = launch + airTime;

/** The second take starts with the pie in hand. On an extra upward
 * pull that same pie slips off the glove and lands on the visor. */
export function pose(script: Script, time: number) {
  const index = Math.min(script.beats.length - 1, Math.floor(Math.max(0, time) / span));
  const beat = script.beats[index], previous = script.beats[index - 1];
  const t = Math.min(span, time - index * span), active = time >= 0;
  const high = beat.moves.includes('high'), low = beat.moves.includes('low');
  const kick = beat.moves.includes('kick'), back = beat.moves.includes('back');
  const startArm = previous?.arm ?? script.start;
  const serving = low && startArm === angle.high;
  const pieMiss = (high && beat.arm !== angle.high) || (serving && beat.arm !== angle.low);
  const pull = ease(t, 0.1, 0.54);
  function rotate(from: number, to: number) { return from + (to - from) * pull; }
  const caught = high && !pieMiss && t >= caughtAt;
  const served = serving && !pieMiss && t >= 0.78;
  const hit = pieMiss && t >= hitAt;
  const bounce = caught ? Math.sin(Math.PI * ease(t, caughtAt, 0.36)) : 0;
  const arm = rotate(startArm, beat.arm) + 0.07 * bounce;
  const leg = rotate(previous?.leg ?? 0, beat.leg);
  const wrist = hand(arm);
  const flight = clamp((t - launch) / airTime);
  const pie = mix(serving ? contact : pieStart, splat, flight);
  pie.y -= (serving ? 167 : arc) * flight * (1 - flight);
  const holding = !low && !high && startArm === angle.high;
  const carried = caught || holding || (serving && !pieMiss);
  const pieAt = carried ? resting(wrist) : pie;
  const armBadge = swing(elbow, 151, 0, arm);
  const legBadge = swing(knee, 0, 31, leg);
  const curtain = script.curtain ? Math.max(0, time - script.beats.length * span) : 0;
  const burp = Math.sin(Math.PI * ease(curtain, 0.11, 0.57));
  const bow = ease(curtain, 0.69, 0.57) * (1 - ease(curtain, 1.67, 0.6));
  return { curtain, burp, bow, index, t, beat, active, high, low, kick, back, pull, arm, leg, wrist,
    flight: carried ? 0 : flight, caught, served, serving, hit, pie: pieAt,
    armBadge, legBadge, showPie: high || serving || holding, pieMiss,
    bootHit: kick && beat.leg === angle.kick && t >= 0.6,
    bellHit: back && beat.leg === angle.back && t >= 0.6,
    duckHit: low && beat.arm === angle.low && t >= 0.61 };
}
export type Pose = ReturnType<typeof pose>;
