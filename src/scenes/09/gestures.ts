import * as T from 'three';
import { meshes } from '../../kit/assets';
import { guidance } from '../../kit/guidance';
import { glow, group, oval, put } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { clamp, smooth, tip, type Point } from '../../sim/grow';
import { screen, soil } from './space';
import { bud, type CloseUp } from './take';

export function gestures(stage: Stage, parent: T.Group, drip: T.Group, hud: HTMLElement) {
  const guide = guidance(hud, () => false);
  guide.say('');
  const glass = group(parent);
  const drop = put(glass, drip.clone(), 0, -0.42, 0);
  for (const m of meshes(drop)) {
    const mat = (m.material = (m.material as T.MeshStandardMaterial).clone());
    if (mat.name === 'drop09') {
      mat.color.set(0x079ee1);
      mat.emissive.set(0x096eac);
      mat.opacity = 0.98;
    }
  }
  const trail = document.createElement('div');
  trail.className = 'plant-stroke';
  trail.hidden = true;
  const lead = trail.cloneNode() as HTMLDivElement;
  lead.classList.add('plant-lead');
  hud.append(lead, trail);
  function line(el: HTMLElement, from: Point, to: Point, opacity: number) {
    el.hidden = false;
    el.style.left = from.x + 'px';
    el.style.top = from.y + 'px';
    el.style.width = Math.hypot(to.x - from.x, to.y - from.y) + 'px';
    el.style.transform = 'rotate(' + Math.atan2(to.y - from.y, to.x - from.x) + 'rad)';
    el.style.opacity = String(opacity);
  }
  const kernel = group(glass);
  const amber = new T.MeshStandardMaterial({
    color: 0xffb429,
    emissive: 0xd46706,
    emissiveIntensity: 0.54,
    roughness: 0.28,
  });
  oval(kernel, amber, 0, 0, 0, 0.56, 0.79, 0.41);
  oval(kernel, 0xfff4a3, -0.17, 0.2, 0.36, 0.16, 0.23, 0.062);
  kernel.rotation.z = -0.59;
  glow(kernel, 0xffac14, 0, 0, -0.05, 3.34).material.opacity = 0.48;
  const wet = glow(glass, 0x60defa, 0, 0, -0.08, 2.25);
  wet.material.opacity = 0.41;
  function rootTip() {
    const cap = group(parent);
    const skin = oval(cap, 0xffde86, 0, 0, 0, 0.408, 0.53, 0.217);
    (skin.material as T.MeshStandardMaterial).emissive.set(0x66351b);
    oval(cap, 0xfff1bb, -0.071, 0.075, 0.18, 0.188, 0.27, 0.13);
    const edge = glow(cap, 0xffb837, 0, 0, 0.11, 3.6);
    return { cap, edge };
  }
  const groupTips: ReturnType<typeof rootTip>[] = [];
  const shoot = rootTip();
  const fork = oval(shoot.cap, 0xddf078, -0.34, 0.28, 0.01, 0.22, 0.45, 0.19);
  fork.rotation.z = 0.78;
  let last = -1;

  return (
    c: CloseUp,
    reduced: boolean,
    marks: {
      stem: Point;
      frame: Point;
      stalk: Point;
      leaves: Point[];
      sun: Point;
      card: Point;
      routes: Point[];
      kink: Point;
      slate: Point;
    }
  ) => {
    const p = c.plant;
    shoot.cap.position.copy(soil(bud(p), 0.32));
    shoot.cap.rotation.z = -0.91;
    shoot.cap.scale.setScalar(1.55);
    shoot.cap.visible = !c.heat && !c.testing;
    shoot.edge.material.opacity = 0.33 + 0.11 * Math.cos(c.time * 3.2);
    const demo = c.demo;
    guide.clear();
    lead.hidden = trail.hidden = true;
    const pick = c.routeHint;
    const tap = pick?.time ?? c.boardTap;
    if (tap !== undefined) {
      const t = tap;
      const on = smooth((t - 0.19) / 0.51) * (1 - smooth((t - 1.08) / 0.4));
      const alpha = smooth(t / 0.15) * (1 - smooth((t - 1.42) / 0.23));
      const tip = pick ? marks.routes[pick.route - 1] : marks.slate;
      const lift = reduced ? 0 : 0.049 * stage.renderer.domElement.clientHeight;
      guide.point(tip, { x: tip.x, y: tip.y - lift }, 1 - on, alpha);
    } else if (demo) {
      const a = reduced ? 1 : 0.78 + 0.22 * smooth(demo.age / 0.13) * (1 - smooth((demo.age - 3.58) / 0.23));
      const h = stage.renderer.domElement.clientHeight;
      const f = smooth((demo.age - 0.49) / 2.42);
      const part = demo.part;
      const blade = c.heat?.suggest(p) ?? 0;
      const from =
        part === 'slate'
          ? marks.slate
          : part === 'root'
            ? screen(stage, soil(demo.from))
            : part === 'stem'
              ? marks.stem
              : part === 'kink'
                ? marks.kink
                : part === 'fold'
                  ? marks.leaves[Math.max(0, blade)]
                  : part === 'card'
                    ? marks.card
                    : part === 'leaf'
                      ? marks.leaves[0]
                      : part === 'shade'
                        ? marks.sun
                        : marks.stalk;
      const to =
        part === 'root'
          ? screen(stage, soil(demo.to))
          : part === 'stem'
            ? { x: from.x, y: Math.max(h * 0.09, Math.min(marks.frame.y, from.y - h * 0.139)) }
            : part === 'leaf' || part === 'kink'
              ? { x: from.x - (part === 'leaf' ? 0.172 : 0.093) * h, y: from.y - (part === 'leaf' ? 0.067 : 0.018) * h }
              : { x: from.x, y: from.y - h * 0.027 };
      const press = ['slate', 'shade', 'fold', 'card'].includes(part);
      if (demo.via) {
        const via = screen(stage, soil(demo.via));
        line(lead, from, via, a);
        line(trail, via, to, a);
        const leg = f <= 0.5 ? from : via;
        const end = f <= 0.5 ? via : to;
        const k = f <= 0.5 ? 2 * f : 2 * f - 1;
        guide.point(from, { x: leg.x + (end.x - leg.x) * k, y: leg.y + (end.y - leg.y) * k }, 1, a);
      } else {
        if (!press) line(trail, from, to, a);
        guide.point(from, to, press ? Math.cos(f * 2 * Math.PI) ** 2 : f, a);
      }
    }
    const g = c.grip;
    if (g && c.press !== last) {
      last = c.press;
      if (g.role === 'table' || g.role === 'soil' || g.role === 'root' || g.role === 'card') guide.ping(g.at);
    }
    while (groupTips.length < p.roots.length) groupTips.push(rootTip());
    for (const [i, { cap, edge }] of groupTips.entries()) {
      const root = p.roots[i];
      cap.visible = !!root && (!c.heat || c.testing || (i >= c.heat.oldCount && c.heat.oldCount >= 0));
      if (!root) continue;
      const q = tip(root.path);
      const drooped =
        c.wiltedTip && Math.hypot(q.x - c.wiltedTip.x, q.y - c.wiltedTip.y) < 4
          ? smooth((c.time - c.wiltedTip.at) / 0.27) * (1 - smooth((c.time - c.wiltedTip.at - 3.28) / 0.55))
          : 0;
      cap.position.copy(soil(q, 0.035));
      const prev = root.path[root.path.length - 2];
      cap.rotation.z = Math.atan2(prev.x - q.x, q.y - prev.y);
      const flick = c.plucked?.point === q ? c.time - c.plucked.at : 100;
      cap.rotation.z += Math.sin(18 * flick) * Math.exp(-3 * flick) * 1.02;
      cap.position.x += Math.sin(18 * flick) * Math.exp(-3 * flick) * 1.72;
      cap.position.y -= 1.32 * drooped;
      cap.rotation.z = cap.rotation.z * (1 - drooped) + 0.23 * drooped;
      // A blunt impact kicks the live cap sideways, away from the rock.
      const rock = p.flash?.rock;
      const hit =
        rock && c.bump?.kind === 'stone' && Math.hypot(q.x - rock.x, q.y - rock.y) < rock.rx + 15
          ? smooth((c.time - c.bump.at) / 0.13) * (1 - smooth((c.time - c.bump.at - 3.28) / 0.53))
          : 0;
      if (rock && hit) {
        const sign = q.x < rock.x ? 1 : -1;
        cap.rotation.z += sign * 1.24 * hit;
        cap.position.x += sign * hit * 0.66;
        cap.position.y += hit * 0.29;
      }
      const active = p.drag?.root === root;
      const pluck = g?.anchor === q ? smooth(1 - (c.time - c.press) * 2) : 0;
      const wet = p.water.some((w) => w.stock > 0 && w.route && Math.hypot(q.x - w.x, q.y - w.y) < w.rx);
      const size = wet ? 1.52 : 2.52;
      cap.scale.setScalar(size + (active ? 0.23 : 0) + pluck * 0.36);
      edge.material.color.set(wet ? 0x37d7ff : 0xffb837);
      edge.material.opacity = active ? 0.68 : wet ? 0.28 : 0.45 + 0.38 * smooth(1 - flick / 0.52);
    }
    const bump = c.bump;
    const elapsed = bump ? c.time - bump.at : Infinity;
    const food = bump?.kind === 'empty';
    glass.visible = !!bump && elapsed < 3.86 && (food || bump.kind === 'water') && !c.night?.afterDark;
    kernel.visible = bump?.kind === 'empty';
    wet.visible = drop.visible = !food;
    if (glass.visible && bump) {
      // An unsuccessful tug produces a sign that shrivels and bursts at the hand.
      const r = boardSize(stage),
        f = clamp(elapsed / 3.85);
      const dry = c.wiltedTip && c.time - c.wiltedTip.at < 3.85 && bump.kind === 'empty';
      const base = dry ? screen(stage, soil(c.wiltedTip!)) : bump;
      const at = stage.frontPoint(
        clamp(base.x + (dry ? 0.26 : 0.93) * r, r, innerWidth - r),
        clamp(base.y - r * (0.68 + 0.3 * f), r, innerHeight - r),
        49
      );
      glass.position.copy(at);
      glass.scale.setScalar((2.6 + 0.53 * Math.sin(f * 6)) * (1 - smooth((f - 0.82) / 0.17)));
      glass.rotation.z = reduced ? 0 : Math.sin(f * 16) * 0.24;
    }
  };
}
const boardSize = (stage: Stage) => clamp(stage.renderer.domElement.clientHeight * 0.076, 34, 76);
