import * as T from 'three';
import { meshes } from '../../kit/assets';
import { below, clamp, rotate, type Point } from '../../sim/van/geometry';
import { pour } from '../../sim/measure';
import { rainML, cylinder } from '../../sim/van/packing';
import { mix, smooth, type Loading } from './load';
import { cup, scale, type Lorry } from './van';
import { lettering, part, v, world, type Hang } from './props';

// Clip the 48 facets of the glass at the solver's dry chord.
function movingSurface(l: Lorry) {
  const ring = Array.from({ length: 48 }, (_, i) => rotate({ x: 0, y: cylinder.radius }, (Math.PI * i) / 24));
  const rest = l.water;
  function layer(id: string) {
    const geometry = new T.BufferGeometry();
    // A clipped regular 48-gon has at most 49 vertices. Two side triangles
    // and one bottom triangle per edge, or one top triangle per edge.
    const attribute = new T.BufferAttribute(new Float32Array(50 * 27), 3);
    attribute.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position', attribute);
    const sample = meshes(part(rest, id))[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    const material = sample.material.clone();
    material.side = T.DoubleSide;
    material.forceSinglePass = true;
    const mesh = new T.Mesh(geometry, material);
    mesh.renderOrder = sample.renderOrder;
    mesh.frustumCulled = false;
    rest.parent!.add(mesh);
    mesh.position.copy(rest.position);
    mesh.visible = false;
    let cursor = 0;
    return {
      vertex(q: Point, y: number) {
        attribute.setXYZ(cursor++, q.y, y, q.x);
      },
      finish() {
        mesh.visible = cursor > 0;
        geometry.setDrawRange(0, cursor);
        if (cursor) {
          attribute.needsUpdate = true;
          geometry.computeVertexNormals();
        }
        cursor = 0;
      },
    };
  }
  const basin = layer('Water'),
    lid = layer('Meniscus');
  let last = -1,
    remaining = -1;
  return (amount: number, tilt: number) => {
    if (last === tilt && remaining === amount) return;
    last = tilt;
    remaining = amount;
    rest.visible = tilt === 0 && amount === rainML;
    if (!rest.visible && amount > 0.0001) {
      const { edge, depth } = pour(tilt, amount, cylinder);
      const base = below(ring, edge);
      const h = (q: Point) => depth(q.y);
      for (let i = 0; i < base.length; i++) {
        const a = base[i],
          b = base[(i + 1) % base.length];
        if (i > 0 && i + 1 < base.length) {
          lid.vertex(base[0], h(base[0]));
          lid.vertex(a, h(a));
          lid.vertex(b, h(b));
          basin.vertex(base[0], 0);
          basin.vertex(b, 0);
          basin.vertex(a, 0);
        }
        basin.vertex(a, 0);
        basin.vertex(b, 0);
        basin.vertex(b, h(b));
        basin.vertex(a, 0);
        basin.vertex(b, h(b));
        basin.vertex(a, h(a));
      }
    }
    basin.finish();
    lid.finish();
  };
}

// The driver sets the child's ticket on the chosen tank. At the end of
// a pour compare that prediction with the real, calibrated water line.
function delivery(l: Lorry, c: Loading, hang: Hang) {
  const root = l.jug.parent!;
  const order = hang(root, 'slip', 'Pin'),
    actual = hang(root, 'slip', 'Pin');
  const print = lettering(order, 'Print', '');
  lettering(actual, 'Print', rainML + ' mL');
  return () => {
    const r = c.pouring;
    actual.visible = order.visible = false;
    // A loose prediction slip only belongs to the free reading.
    // The first van has already shown the marked line on the jug.
    if (
      c.lesson ||
      c.demo !== undefined ||
      c.planning ||
      c.reading ||
      c.eye > 0 ||
      c.shooting ||
      c.returning ||
      !c.read
    )
      return;
    if (!r || r.target === 'duck') return;
    const bay = r.target;
    const dest = l.tanks[bay].tank;
    const stamp = world(dest, 'Inlet').add(bay === 0 ? v(-4.67, -3.09, 4) : v(8.28, -0.78, 3.16));
    const from = cup.clone().add(v(3.67, 12, 3.46));
    const travel = smooth(r.time / 0.65);
    const mismatch = r.finished && c.read !== rainML && r.received >= rainML - 0.001;
    if (r.finished && !mismatch) return;
    order.visible = true;
    print(c.read + ' mL');
    order.position.copy(from).lerp(stamp, travel);
    order.position.y += 8 * Math.sin(Math.PI * travel);
    order.scale.setScalar(1.16);
    order.rotation.z = mismatch ? -0.18 + 0.05 * Math.sin(8 * c.time) : 0.09;
    if (mismatch) {
      const base = world(dest, 'Base'),
        top = world(dest, 'Full');
      const line = base.lerp(top, r.received / r.capacity).add(v(0, 0, 6.24));
      actual.visible = true;
      actual.scale.setScalar(1.23);
      actual.position.copy(line);
      order.position.copy(line).add(v(0, c.read > rainML ? 4.89 : -4.89, 0.14));
    }
  };
}

export function plumbing(l: Lorry, c: Loading, hang: Hang) {
  const slip = delivery(l, c, hang);
  const surface = movingSurface(l);
  const black = new T.Mesh(
    new T.PlaneGeometry(180, 85),
    new T.MeshBasicMaterial({ color: 0x07191e, transparent: true, depthWrite: false })
  );
  l.jug.parent!.add(black);
  black.position.copy(cup).add(v(0, 7, -8));
  black.renderOrder = 1;
  const runners = l.tanks.map((b) => ['Left', 'Right'].map((id) => part(b.rails, id)));
  const { jet, jug } = l;
  const start = v();
  const bead = new T.SphereGeometry(0.44, 8, 6);
  const ink = new T.MeshPhysicalMaterial({ color: 0x45c5e7, emissive: 0x046f95, clearcoat: 1 });
  const arc = Array.from({ length: 28 }, () => {
    const m = new T.Mesh(bead, ink);
    l.jug.parent!.add(m);
    return m;
  });
  const dropped = v();
  const placed = new T.Quaternion();
  const down = new T.Quaternion();
  let previous = undefined as typeof c.pouring;
  function tanksOut(dt: number) {
    const r = c.pouring;
    l.tanks.forEach(({ tank, fill, home, span, depth }, i) => {
      const use = r?.target === i;
      const pressing = c.planning && c.air === 'out' && c.bagBay === i;
      // The tray only comes forward once the receiving tank is chosen.
      const extend = use && !r?.finished;
      const f = pressing ? 0.85 : extend ? 1 : use ? smooth(1 - (c.time - c.landed - 0.6) / 0.65) : 0;
      tank.position.z = mix(tank.position.z, home.z + 8.1 * f, 1 - Math.exp(-dt * 13));
      if (Math.abs(tank.position.z - home.z) < 0.001) tank.position.z = home.z;
      for (const rail of runners[i]) rail.position.z = tank.position.z - home.z;
      const amount = use ? c.water : 0;
      fill.visible = amount > 0.001;
      if (fill.visible) fill.scale.set(span, (c.tanks[i].height * amount) / c.tanks[i].capacity, depth);
    });
  }
  return (dt: number) => {
    tanksOut(dt);
    slip();
    black.visible = c.eye > 0.54;
    black.material.opacity = smooth((c.eye - 0.54) / 0.4);
    // Beyond the end of the push-in even the other transparent objects
    // (tank sides and gauge ticks) must stay behind the reading card.
    black.material.depthWrite = c.eye > 0.91;
    const r = c.pouring;
    const since = c.time - c.readAt;
    l.labels.forEach((label, i) => {
      const chosen = c.read === 150 + 50 * i;
      label.visible = !r && c.level === 1 && ((c.eye > 0.85 && c.reading) || chosen);
      label.scale.setScalar(chosen && !c.reading ? 1 + 0.08 * Math.sin(Math.PI * clamp(since / 0.48)) : 0.904);
    });
    jug.visible = !c.planning || (!!c.run && c.run.cue !== 'wind' && c.run.cue !== 'door');
    if (c.shooting && !c.onDock) jug.visible = false;
    for (const drop of arc) drop.visible = false;
    jet.visible = false;
    if (!r) {
      previous = undefined;
      surface(rainML, 0);
      jug.rotation.set(0, 0, 0);
      jug.scale.setScalar(1);
      return;
    }
    if (r.finished) {
      const home = smooth((c.time - c.landed) / 0.72);
      surface(c.cylinder, 0);
      jug.scale.setScalar(mix(scale, 1, home));
      jug.quaternion.copy(placed).slerp(down, home);
      if (home < 1) jug.position.copy(dropped).lerp(c.demo === 1 ? v(-16.91, 9.17, 35) : cup, home);
      if (c.returning && r.received > 0.001 && r.target !== 'duck') {
        const end = world(jug, 'Centre');
        const lip = world(l.tanks[r.target].tank, 'Inlet');
        arc.forEach((m, i) => {
          const k = (c.time - c.returned - (i / 28) * 0.91) / 0.56;
          if (k < 0 || k > 1) return;
          m.visible = true;
          m.position.copy(lip).lerp(end, k);
          m.position.y += Math.sin(k * Math.PI) * 11.7;
          m.scale.setScalar(1.09 + 0.27 * Math.cos(k * 8 + i * 4.83));
        });
      }
      return;
    }
    if (!previous) {
      start.copy(jug.position);
      if (start.distanceTo(cup) > 70) start.copy(cup);
    }
    previous = r;
    const rise = smooth(r.time / 0.51);
    const angle = r.tilt;
    surface(r.amount, angle);
    jug.scale.setScalar(mix(1, scale, rise));
    jug.rotation.set(0, Math.PI * rise, angle, 'ZXY');
    const lift = Math.max(8.377, 15.337 * Math.cos(angle) + 0.828 * Math.sin(angle) + 0.844);
    const aim = r.target === 'duck' ? world(l.hat, 'Rain') : world(l.tanks[r.target].tank, 'Inlet');
    // Rotate about the actual low lip. Leave room for the bottom of the
    // cylinder to clear the whole funnel at every intermediate angle.
    const lip = aim.add(v(0, lift * scale, 0));
    jug.position.set(0, 0, 0);
    lip.sub(world(jug, 'Lip'));
    jug.position.copy(start).lerp(lip, rise);
    dropped.copy(jug.position);
    placed.copy(jug.quaternion);
    if (r.stream.length) {
      jet.visible = true;
      jet.scale.set(scale, scale * (lift + 1.956), scale);
      jet.position.copy(world(jug, 'Lip'));
    }
  };
}
