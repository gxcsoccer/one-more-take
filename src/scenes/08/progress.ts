import { count, counts, inside, openBook } from '../../kit/save';
import { airG, airML, pressedML } from '../../sim/van/units';
import { goods, isBay, type Address, type Ticket } from './tickets';
import type { Loading, Sample } from './load';

export const id = 'van';
const objectives = ['M02', 'M03', 'I02'];
export function fresh(run: number, deal = Math.floor(Math.random() * 12)) {
  return {
    run,
    deal,
    done: 0,
    stats: counts(),
    notes: [] as Sample[],
    fault: undefined as Ticket | undefined,
    slips: {} as Partial<Record<Ticket, Address>>,
  };
}
export type Shoot = ReturnType<typeof fresh>;
function validPair(pair: Sample[]) {
  const [before, after] = pair;
  return (
    pair.length === 2 &&
    before?.ml === airML &&
    after?.ml === pressedML &&
    before.grams === airG &&
    before.grams === after.grams
  );
}
export function checkpoint(raw: unknown): Shoot | null {
  const s = raw as Shoot;
  if (!s?.stats || !s.slips || !Array.isArray(s.notes)) return null;
  const { shots, first, right, asked, time } = s.stats;
  if (
    ![s.run, s.deal, s.done, shots, first, right, asked].every(count) ||
    !s.run ||
    s.done > 3 ||
    s.deal >= 12 ||
    !inside(time, 0, 1e8) ||
    right > asked ||
    asked > 3 ||
    first > 1 ||
    first > shots ||
    (s.done < 2 && shots) ||
    (s.done < 3 && asked) ||
    (s.done === 3 && !shots)
  )
    return null;
  if (s.done && !validPair(s.notes)) return null;
  if (s.fault !== undefined && !goods.includes(s.fault)) return null;
  const slips = Object.entries(s.slips);
  if (
    !slips.every(([k, v]) => goods.some((g) => g === k) && isBay(v)) ||
    new Set(Object.values(s.slips)).size !== slips.length
  )
    return null;
  return s;
}
export const book = openBook(id, checkpoint);
export const status = () => {
  const s = book.checkpoint;
  return s ? { done: s.stats.asked === 3 ? 4 : s.done, total: 4 } : null;
};
export function reserve(s: Shoot, c: Loading) {
  if (s.done !== 2 || !c.planning) return;
  if (c.booking.fault && !s.fault) recordPlan(s, c);
  s.slips = { ...c.booking.slips };
  s.fault = c.booking.fault;
  book.write(s);
}
// Count a plan only when the crew returns a ticket or reaches the quay.
// Reloading while they are still loading must not spend a take.
function recordPlan(s: Shoot, c: Loading) {
  s.stats.shots++;
  book.record({
    run: s.run,
    shot: 'van-order',
    kind: 'take',
    objectives,
    data: {
      attempt: s.stats.shots,
      ...c.booking.slips,
      tall: c.tanks[0].capacity,
      low: c.tanks[1].capacity,
    },
  });
}
export function crossed(s: Shoot, c: Loading) {
  if (s.done + 1 !== c.wave || !c.arrived) return false;
  const pair = c.planning ? s.notes : (c.firstPair ?? c.samples);
  if (!validPair(pair) || !c.pouring || !c.boot || c.read === undefined) return false;
  const [a, b] = pair;
  if (c.planning) {
    recordPlan(s, c);
    s.stats.first = Number(s.stats.shots === 1);
  } else if (c.wave === 1) s.notes = pair;
  s.done = c.wave;
  s.stats.time += c.time;
  book.record({
    run: s.run,
    shot: 'van-cross-' + c.wave,
    kind: 'got-shot',
    objectives,
    data: {
      total: c.grams,
      boot: c.boot,
      reading: c.firstRead ?? c.read,
      finalReading: c.read,
      water: Math.round(c.water),
      tank: c.pouring.target,
      beforeML: a.ml,
      afterML: b.ml,
      beforeG: a.grams,
      afterG: b.grams,
      retakes: c.takes.length - 1,
      seconds: c.time,
    },
  });
  book.write(s);
  return true;
}
