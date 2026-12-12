import * as THREE from 'three';
import type { Stage } from '../../kit/stage';
import { windUpDuck } from '../../kit/props/duck';
import { bulb, candle, exitPanel, fireflies, mirrorBall, paperStar, silverMoon } from '../../kit/props/lanterns';
import { lightBoxes } from '../../kit/props/lightbox';
import { handMirror } from '../../kit/props/searchlight';
import { group } from '../../kit/props/workshop';
import { emits, pool, type Prop } from './rules';

export function sample(parent: THREE.Group, item: Prop) {
  const body = group(parent);
  switch (item) {
    case 'bulb': bulb(body); break;
    case 'candle': return candle(body);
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

export function bench(stage: Stage) {
  const boxes = lightBoxes(stage, 5);
  const models = new Map(pool.map(item => {
    const body = new THREE.Group();
    return [item, { body, animate: sample(body, item) }] as const;
  }));
  const last = windUpDuck(false).body;
  last.rotation.y = -2.72;
  return {
    hide() { boxes.frame.visible = false; },
    show(items: Prop[]) {
      boxes.frame.visible = true;
      for (const [i, slot] of boxes.slots.entries()) {
        slot.mount.clear();
        slot.mount.add(models.get(items[i])!.body);
      }
      boxes.slots[items.findIndex(emits)].mount.add(last);
    },
    update(items: Prop[], time: number, closed: number, rescued: boolean) {
      const { clientWidth: w, clientHeight: h } = stage.renderer.domElement;
      boxes.place(.5, .50, Math.min(.94 * w, 1.45 * h));
      stage.houseLights = 1;
      boxes.light(closed, i => colour(items[i]));
      items.forEach(item => models.get(item)!.animate?.(time));
      last.visible = rescued && closed > 1;
      const f = THREE.MathUtils.smoothstep(closed, 1, 1.68);
      last.scale.setScalar(f * .29);
      last.position.set(-1.44, .1 + 2.1 * Math.sin(f * Math.PI), 2.42);
      last.rotation.z = Math.sin(time * 4) * .08;
    },
  };
}
