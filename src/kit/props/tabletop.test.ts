import { it, expect } from 'vitest';
import { Group } from 'three';
import { align, node, prop, v } from './tabletop';

it('places the named joint in the parent’s coordinates, even after a turn', () => {
  const arm = new Group(),
    model = new Group(),
    pin = new Group();
  pin.name = 'Hinge';
  pin.position.set(2, 4, 1);
  model.add(pin);
  arm.rotation.y = 0.6;
  arm.position.z = 7;
  model.scale.setScalar(1.8);
  const at = v(3, 1, 8);
  expect(prop(arm, model, 'Hinge', at)).toBe(model);
  expect(node(model, 'Hinge').getWorldPosition(v()).distanceTo(arm.localToWorld(at.clone()))).toBeLessThan(1e-8);
  model.rotation.x = 0.27;
  align(model, 'Hinge', at);
  expect(arm.worldToLocal(pin.getWorldPosition(v())).distanceTo(at)).toBeLessThan(1e-8);
});

it('rejects a missing required anchor so the shell can offer a retry', () => {
  const empty = new Group();
  empty.name = 'Ring';
  expect(() => prop(new Group(), empty, 'Collar', v())).toThrow('Missing stage anchor Collar on Ring');
});
