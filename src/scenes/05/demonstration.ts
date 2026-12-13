import type { Stage } from '../../kit/stage';
import { photograph } from '../../kit/album';
import { canvasTexture } from '../../kit/assets';
import { group, plaque } from '../../kit/props/workshop';
import { utensil } from '../../kit/props/iceSpoon';
import { duckling, pedestal } from '../../kit/props/iceFriends';
import { type Get, stove } from '../../kit/props/iceKitchen';
import { rails } from '../../kit/props/iceRails';
import { advance, clamp, pulse, span, type Board, type Material } from '../../sim/ice';
import type { Experiment } from './questions';

function line(stage: Stage, get: Get, material: Material, length: number) {
  const root = group(stage.scene);
  const board: Board = {
    nodes: Array.from({ length: length + 1 }, (_, i) => ({ x: i * span, z: 0 })),
    links: Array.from({ length }, (_, i) => ({ a: i, b: i + 1, slot: i, length: 1 })),
    stoves: [0],
    actors: [{ at: length, thaw: true }],
    start: Array(length).fill(material),
  };
  const rest = rails(root, get, board, false),
    hob = stove(root, get);
  rest.root.visible = true;
  hob.place(-10.35, [0]);
  hob.knob.visible = false;
  const pieces = rest.slots.map((p) => {
    const piece = utensil(root, get, material);
    piece.body.position.copy(p);
    piece.contact(p);
    return piece;
  });
  const friend = group(root, length * span + 10.35);
  const baby = duckling(pedestal(friend, get).deck, get);
  // Keep the arrow in the photographed experiment. Flipping the whole
  // insert also flips the direction, including after an interrupted retry.
  const arrow = plaque(
    root,
    span / 2,
    15.1,
    0,
    23,
    7.3,
    canvasTexture(320, 102, (c) => {
      c.fillStyle = '#fff6b0';
      c.strokeStyle = '#ad440d';
      c.lineWidth = 8;
      c.lineJoin = 'round';
      const shape = new Path2D('M10 35H219V7L310 51 219 95V67H10Z');
      c.fill(shape);
      c.stroke(shape);
    })
  );
  const heat = pulse(board, board.start);
  return {
    root,
    draw(time: number, elapsed: number, direction: boolean) {
      arrow.visible = direction && elapsed > 0.12;
      arrow.scale.x = clamp(elapsed / 0.95);
      arrow.position.x = span / 2 - (1 - arrow.scale.x) * 11.5;
      advance(board, pieces, heat, elapsed);
      rest.show(heat);
      pieces.forEach((p) => p.colour());
      const on = elapsed > 0 && elapsed < 4.45;
      hob.turn(time, on ? 1 : 0, 0, false, false);
      const contact = elapsed - heat.hits[0];
      baby(time, clamp(contact / 0.78), clamp(contact / 0.27));
    },
  };
}

// These inserts run the same model as the boards. No change to the child's
// arrangement, photographs, or record of earlier choices.
export function demonstration(stage: Stage, get: Get, bank: Experiment[]) {
  const models = [
    line(stage, get, 'steel', 1),
    line(stage, get, 'steel', 3),
    line(stage, get, 'wood', 1),
    line(stage, get, 'wood', 1),
  ];
  const hide = () =>
    models.forEach((m) => {
      m.root.visible = false;
    });
  hide();
  let question: Experiment,
    choice = -1,
    elapsed = 0,
    fitted = '';
  let done: (() => void) | undefined;
  let rows: ReturnType<typeof line>[] = [];
  const trial = () => question.options[choice]?.trial;
  function fit() {
    fitted = stage.fitted;
    const direction = question.round === 'direction';
    const sign = question.topic === 'other' ? -1 : 1;
    const long = question.round === 'distance' || trial() === 'longer';
    // The two ice blocks need a clear gap even when both ducks stay frozen.
    const scale = direction ? 0.864 : long ? 0.623 : 0.738;
    const width = span * (long ? 3 : 1) + 43;
    const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
    rows.forEach((m, i) => {
      const centre = stage.tablePoint(w * 0.276, h * (direction ? 0.509 : i ? 0.648 : 0.349), 0);
      if (centre) {
        m.root.scale.set(sign * scale, scale, scale);
        m.root.position.copy(centre);
        m.root.position.x -= sign * scale * (width / 2 - 21.5);
      }
    });
  }
  function arrange() {
    hide();
    const [metal, long, wood, second] = models;
    rows =
      question.round === 'direction'
        ? [metal]
        : question.round === 'distance'
          ? [metal, long]
          : [trial() === 'bothWood' ? second : trial() === 'longer' ? long : metal, wood];
    rows.forEach((m) => {
      m.root.visible = true;
    });
    fit();
  }
  function begin(id: string, previous: number) {
    question = bank.find((q) => q.id === id)!;
    choice = previous;
    elapsed = previous < 0 ? 0 : 6;
    arrange();
  }
  function play(index: number) {
    choice = index;
    elapsed = 0;
    arrange();
    return new Promise<void>((resolve) => {
      done = resolve;
    });
  }
  function draw(time: number, dt: number) {
    if (fitted !== stage.fitted) fit();
    if (done) elapsed = Math.min(6, elapsed + dt * 1.86);
    rows.forEach((m, i) =>
      m.draw(time, Math.max(0, elapsed - (i && trial() === 'head' ? 1.24 : 0)), question.round === 'direction')
    );
    if (done && elapsed >= 6) {
      const finish = done;
      done = undefined;
      finish();
    }
  }
  return {
    begin,
    play,
    draw,
    hide,
    observation: () => question.options[choice]?.observation,
    photo: () =>
      stage.nextFrame((canvas) => photograph(canvas, 0.276, 0.435, question.round === 'direction' ? 0.49 : 0.606)),
    get trial() {
      return { topic: question.topic, choice: trial(), elapsed };
    },
  };
}
