import * as THREE from 'three';
import type { Lane } from '../../sim/mail';
import { hook, mount } from './rig';
import { lettering, type Stock } from './postOffice';

export function rollBlind(tank: THREE.Object3D, stock: Stock) {
  const blind = mount(hook(tank, 'BlindCentre'), stock('blind'), 'Centre');
  const sheet = hook(blind, 'Sheet'), handle = hook(blind, 'Handle');
  const rest = handle.position.y;
  const briefs = hook(blind, 'Briefs'), undo = hook(briefs, 'QuestionCase');
  lettering(briefs, 'Question', 3.92, 3.59)('↺');
  const tags = ['A', 'B'].map(name => {
    const sample = mount(hook(briefs, name), stock('sample'), 'LowerEdge');
    lettering(sample, 'LetterID', 2.68, 2.89)(name);
    const thread = hook(sample, 'Thread'), locked = hook(sample, 'Locked');
    const y = sample.position.y;
    return { press: hook(sample, 'Action'),
      set(lane: Lane, sealed: boolean) {
        const height = lane * 2.645;
        sample.position.y = y + height;
        thread.scale.y = 10.018 - 6.046 - height;
        locked.visible = sealed;
      },
    };
  });
  return {
    blind, undo, tags,
    set(r: number, lanes: Lane[], seals: number) {
      blind.visible = r > 0;
      sheet.scale.y = r;
      handle.position.y = rest + (1 - r) * 24.794;
      briefs.visible = r === 1;
      if (briefs.visible) tags.forEach((tag, i) => tag.set(lanes[i], i < seals));
    },
  };
}
