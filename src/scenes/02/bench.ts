import * as THREE from 'three';
import type { Stage } from '../../kit/stage';
import { windUpDuck } from '../../kit/props/duck';
import { bulb, candle, exitPanel, fireflies, mirrorBall, paperStar, silverMoon } from '../../kit/props/lanterns';
import { lightBoxes } from '../../kit/props/lightbox';
import { handMirror } from '../../kit/props/searchlight';
import { ticket } from '../../kit/props/ticket';
import { answer, word } from './hud';
import { guided, type Save } from './progress';
import { box, group, hoop, oval, spool } from '../../kit/props/workshop';
import { emits, pool, result, type Prop } from './rules';

export function sample(parent: THREE.Group, item: Prop) {
  const body = group(parent);
  switch (item) {
    case 'bulb': bulb(body); break;
    case 'candle': body.scale.x = -1; return candle(body);
    case 'jar': body.scale.setScalar(.86); return fireflies(body);
    case 'ball': return mirrorBall(body);
    case 'star': body.scale.setScalar(1.53); body.position.y = .9; paperStar(body); break;
    case 'moon': body.position.set(.67, .4, 0); silverMoon(body); break;
    case 'exit': body.position.y = 2.87; body.scale.setScalar(1.3); exitPanel(body); break;
    case 'mirror': {
      body.position.y = 4.62;
      const disc = handMirror(body);
      return (t: number) => { disc.rotation.y = Math.sin(t * 1.35) * .48; };
    }
    case 'duck': {
      const duck = windUpDuck(false).body;
      duck.scale.setScalar(.52);
      duck.rotation.y = -2.7;
      body.add(duck);
      break;
    }
  }
}

export const colour = (item: Prop) => emits(item) ? item === 'exit' ? 0x65ffbc : 0xffc55b : 0;

/** Fly the cabinet into the same room. Its five tags hang on the frame.
 * All five openings share one shutter release, with no feedback before it. */
export function bench(stage: Stage) {
  const boxes = lightBoxes(stage, 5);
  boxes.curtain.visible = false;
  const brass = new THREE.MeshBasicMaterial({ color: 0xb77b38 });
  const wood = new THREE.MeshBasicMaterial({ color: 0x502719 });
  const hang = boxes.slots.map(({ casing }, i) => {
    for (const sign of [-1, 1]) {
      spool(casing, brass, sign * 4.5, 22.4, 0, .071, 19.5);
      hoop(casing, brass, sign * 4.5, 13.38, 0, .38, .095);
      oval(casing, brass, sign * 5.66, -1.49, 3.16, .2, .2, .15);
    }
    box(casing, wood, 0, -1.22, 0, 12.36, 2.14, 6, .2);
    return ticket(casing, i);
  });
  const models = new Map(pool.map(item => {
    const body = new THREE.Group();
    return [item, { body, animate: sample(body, item) }] as const;
  }));
  const last = windUpDuck(false).body;
  last.rotation.y = -2.5;
  last.scale.setScalar(.255);
  let source = 0;
  return {
    get duck() {
      return { visible: boxes.frame.visible && last.visible, item: source, x: last.position.x, z: last.position.z };
    },
    hide() { boxes.frame.visible = false; },
    show(items: Prop[]) {
      boxes.frame.visible = true;
      last.visible = false;
      for (const [i, slot] of boxes.slots.entries()) {
        slot.mount.clear();
        slot.mount.add(models.get(items[i])!.body);
      }
      source = items.findIndex(emits);
      boxes.slots[source].mount.add(last);
    },
    /** The hit area includes the prop and its hanging tag. */
    areas() {
      return boxes.slots.map(({ casing }) => {
        const corner = (x: number, y: number) => {
          const p = casing.localToWorld(new THREE.Vector3(x, y, 3.3));
          return stage.toClient(p.x, p.y, p.z);
        };
        return { a: corner(-6.12, 14), b: corner(6.12, -7.55) };
      });
    },
    update(s: Save, time: number, age: number, rescued: boolean, compare: boolean) {
      const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
      boxes.place(.5, .511, Math.min(.88 * w, 1.26 * h), 49);
      const closed = s.exposed ? age / .72 : 0;
      stage.houseLights = 1;
      boxes.light(closed, i => colour(s.lineup[i]));
      const results = result(s.lineup, s.picks);
      results.forEach(({ item, choice, lit, correct }, i) => {
        const model = models.get(item)!;
        model.animate?.(time);
        // The lit prop draws back to make room for the duck on the lip.
        const clear = rescued && i === source ? THREE.MathUtils.smoothstep(age, .2, .85) : 0;
        model.body.position.set(-.65 * clear, 0, -1.4 * clear);
        const note = compare ? (correct ? '✓ ' : '× ') + word('actual') + ' · ' + answer(lit)
          : guided(s) ? word('clue') + ' · ' + answer(s.observed[item]!) : '';
        hang[i](time, word(item), choice, answer(choice), note, compare ? correct : undefined);
      });
      // Walk down the gap to the right of the prop, then across the front ledge.
      const f = rescued ? THREE.MathUtils.smoothstep(age, .72, 2.43) : 0;
      const step = Math.sin(f * Math.PI * 9);
      const across = THREE.MathUtils.smoothstep(f, .4, 1);
      last.position.set(3.9 - 6.16 * across, .03 + .25 * Math.abs(step), -6.56 + 9.12 * Math.min(1, f / .48));
      last.rotation.y = -1.57 - 1.42 * THREE.MathUtils.smoothstep(f, .32, .62) + .44 * across;
      last.rotation.z = step * .23 + Math.sin(time * 5) * .034;
      last.visible = f > 0;
      return last.getWorldPosition(new THREE.Vector3());
    },
  };
}
