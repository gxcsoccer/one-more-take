/** Called on completion. Retakes can never reduce the first-try score. */
export function stars(goal: { slips: number; first: number }, slips: number, first: number) {
  return slips > goal.slips ? 1 : first < goal.first ? 2 : 3;
}
