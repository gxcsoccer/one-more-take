import { span, type Board } from '../../sim/ice';

const far = -29.5,
  near = 13,
  mid = -8,
  back = -35.5,
  centre = -2,
  front = 18;
export const total = 8;

export function layout(n: number, original = false) {
  const board: Board = { nodes: [], links: [], stoves: [], actors: [], start: [] };
  const { nodes, links, stoves, actors, start } = board;
  const node = (x: number, z: number) => nodes.push({ x, z }) - 1;
  function hob(x: number, z: number) {
    const p = node(x, z);
    stoves.push(p);
    return p;
  }
  function connect(a: number, b: number) {
    const length = Math.hypot(nodes[a].x - nodes[b].x, (nodes[a].z - nodes[b].z) * 0.66) / span;
    links.push({ a, b, length, slot: -1 });
  }
  function pipe(a: number, x: number, z: number) {
    const b = node(x, z);
    connect(a, b);
    return b;
  }
  function row(a: number, code: string) {
    for (const m of code) {
      const b = node(nodes[a].x + span, nodes[a].z);
      const slot = start.push(m === 's' ? 'steel' : 'wood') - 1;
      links.push({ a, b, length: 1, slot });
      a = b;
    }
    return a;
  }
  const queen = (at: number) => actors.push({ at, thaw: false });
  const baby = (at: number) => actors.push({ at, thaw: true });
  // Finish an existing shoot on its own boards, including earned
  // negatives and a burn interrupted before the update.
  if (original && n >= 5) {
    switch (n) {
      case 5: {
        // A metal spoon sealed in the upper ice comes out with the duckling.
        board.gift = 0;
        baby(row(hob(-26.25, far), 'w'));
        baby(row(hob(-26.25, near), 'sww'));
        start.push('steel', 'steel');
        break;
      }
      case 6: {
        // Two burners. The long bridge cannot be completed before the first
        // rescue. When it is completed the side branch will be hot too.
        board.gift = 0;
        baby(row(hob(-35, far), 'ww'));
        const split = row(hob(-35, 20.4), 'ss');
        queen(row(pipe(split, 0, -4.7), 's'));
        baby(row(split, 'ww'));
        start.push('wood', 'steel');
        break;
      }
      case 7: {
        // Either inlet can heat the central bridge. The queen is exposed
        // at the join. The longer outlet needs the spoon from the middle ice.
        board.gift = 1;
        const source = hob(-35, -4.7);
        const neck = row(source, 's');
        queen(row(pipe(neck, -17.5, far), 's'));
        baby(row(neck, 'ww'));
        const low = row(pipe(source, -35, 20.4), 'w');
        connect(neck, low);
        baby(row(low, 'sww'));
        start.push('wood', 'steel');
        break;
      }
      default:
        throw new Error('Missing original layout');
    }
    return board;
  }
  switch (n) {
    case 0:
      queen(row(hob(-26.25, mid), 'sss'));
      start.push('wood');
      break;
    case 1: {
      if (original) baby(row(hob(-26.25, mid), 'sws'));
      else {
        // Silver on the upper rail bypasses the first spoon only.
        // Both paths still meet the wooden link beside the duckling.
        const source = hob(-26.25, 7);
        const join = row(source, 's');
        baby(row(join, 'ws'));
        connect(row(pipe(source, -26.25, -20), 'w'), join);
      }
      start.push('steel');
      break;
    }
    case 2: {
      // Two inlets share a single spoon at the crossing.
      const a = row(hob(-35.5, far), 's');
      const b = row(hob(-35.5, near), 's');
      const neck = pipe(a, -8.75, mid);
      connect(b, neck);
      const split = row(neck, 'w');
      baby(row(pipe(split, 18, far), 'w'));
      queen(row(pipe(split, 18, near), 's'));
      start.push('wood');
      break;
    }
    case 3: {
      // The same pulse can traverse the direct bridge, but not the loop.
      // The fourth spoon sits above the stove, in full view.
      const x = original ? -35 : -24.5;
      const source = hob(x, near);
      const high = row(pipe(source, original ? x : x - span, far), 'ssss');
      const low = row(source, original ? 'ssws' : 'sws');
      connect(high, low);
      baby(low);
      start.push('wood');
      break;
    }
    case 4: {
      // A hot lower line can also climb to the queen at the central join.
      const source = hob(-35, near);
      const high = row(pipe(source, -35, far), 'ss');
      const low = row(source, 'sw');
      connect(high, low);
      queen(row(high, 's'));
      baby(row(low, 'sw'));
      start.push('wood');
      break;
    }
    case 5: {
      // One hot stem feeds all three plates. Blocking the stem saves
      // the Queen but strands both ducklings. The guard goes on her arm.
      board.gift = 0;
      const fork = row(hob(-35, centre), 's');
      baby(row(pipe(fork, -12.5, back), 'ww'));
      queen(row(pipe(fork, -11.75, centre), 's'));
      baby(row(pipe(fork, -17.5, front), 'sww'));
      start.push('wood', 'steel');
      break;
    }
    case 6: {
      // Two stoves share a side arm. Either inlet can rescue the lower
      // duck, but the trip up the whole crossbar takes too long for the top.
      board.gift = 2;
      const high = row(hob(-35, back), 's');
      const low = row(hob(-35, front), 's');
      const crossing = pipe(high, -17.5, centre);
      connect(low, crossing);
      baby(row(high, 'www'));
      queen(row(crossing, 's'));
      baby(row(low, 'ww'));
      start.push('wood', 'steel');
      break;
    }
    case 7: {
      // A hairpin. Heat flows out to the right along the middle row,
      // then back to the left along the handle of the bottom spoon.
      // The upper path still reaches the elbow but runs out of fuel.
      board.gift = 1;
      const turn = row(hob(-24, -8.5), 's');
      const guard = node(-24, back);
      const fork = row(guard, 's');
      queen(guard);
      connect(turn, fork);
      const high = row(fork, 'w');
      baby(row(high, 'w'));
      const crossing = row(turn, 'w');
      connect(high, crossing);
      const elbow = row(crossing, 's');
      const home = node(11, 20);
      connect(elbow, row(home, 'w'));
      baby(home);
      start.push('wood', 'steel');
      break;
    }
    default:
      throw new Error('Missing layout');
  }
  return board;
}
