import { span, type Board } from '../../sim/ice';

const far = -29.5,
  near = 13,
  mid = -8;
export const total = 8;

export function layout(n: number) {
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
  switch (n) {
    case 0:
      queen(row(hob(-26.25, mid), 'sss'));
      start.push('wood');
      break;
    case 1:
      baby(row(hob(-26.25, mid), 'sws'));
      start.push('steel');
      break;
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
      const source = hob(-35, near);
      const high = row(pipe(source, -35, far), 'ssss');
      const low = row(source, 'ssws');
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
      throw new Error('Missing layout');
  }
  return board;
}
