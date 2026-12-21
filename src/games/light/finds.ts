import { arc, type Brush } from '../../kit/sprites';
import type { WorldFind } from '../../kit/world-finds';
import { Trial } from '../../sim/light/trial';
import { Sight } from '../../sim/light/sight';
import { at, path, stroke, type Art } from './art';
import { mark } from './badges';
import { Control } from './control';
import { SightControl } from './seeing';
import { projector, source } from './projector';
import { pairOutline } from './pair';

function location(p: Trial | Sight) {
  if (p instanceof Sight) return p.room.flower ?? p.targets.find((q) => q.kind === 'vessel');
  if (p.stage.axis === 'slide') return source(p.frame.lamp);
  if (p.stage.axis === 'distance') return p.active ? at(p.frame.screen) : at(p.frame.pieces[0].d, 0, 72);
  if (p.stage.axis === 'pair') return { x: 512, y: 200 };
  const part = p.shadows[p.pane].shadow;
  return at(
    p.frame.screen,
    part.reduce((sum, v) => sum + v.x, 0) / part.length,
    Math.max(...part.map((v) => v.y)) * 0.64
  );
}

// Snapshot a separate room once on release. This renderer has no input,
// clock, book or audio and never substitutes its model into the live lab.
function sample(game: Trial | Sight, i: number, art: Art) {
  const p = game.example(i);
  const ctl = p instanceof Trial ? new Control(p, () => {}) : new SightControl(p, () => {});
  if (p instanceof Sight) p.predict(p.prediction.key);
  return (c: Brush) => {
    c.fillStyle = '#102b46f7';
    c.fillRect(-3000, -3200, 7000, 7600);
    if (ctl instanceof Control) projector(c, art, ctl.game, ctl, true);
    if (ctl instanceof SightControl) ctl.draw(c, art, true);
    else ctl.draw(c, art);
    c.setLineDash([10, 8]);
    const mint = '#adffed';
    if (p instanceof Trial) {
      if (p.stage.axis === 'pair') pairOutline(c, p);
      else {
        for (const cast of p.shadows)
          stroke(c, path(cast.shadow.map((q) => at(p.frame.screen, q.x, Math.max(0, q.y)))), mint, 4);
        if (p.stage.axis === 'rise' || p.stage.axis === 'lamp') {
          const l = source(p.frame.lamp);
          arc(c, l.x, l.y, 49, mint, 4);
        } else if (p.stage.axis !== 'slide') {
          p.shadows.forEach((s, j) =>
            stroke(c, path(s.shape.map((q) => at(p.frame.pieces[j].d, q.x, q.y))), mint, 3.6)
          );
        }
      }
      if (ctl instanceof Control) {
        for (let j = 0; j < (p.stage.second || p.material ? 2 : 1); j++) {
          const q = ctl.handle(j);
          arc(c, q.x, q.y, 42, mint, 3);
        }
      }
    } else {
      for (const tool of p.stage.tools) {
        const focus = p.handle(tool);
        arc(c, focus.x, focus.y, 54, mint, 4);
        if (tool === 'lamp' && ctl instanceof SightControl) {
          const grip = ctl.grip(tool);
          arc(c, grip.x, grip.y, 37, mint, 3);
        }
      }
      const q = location(p)!;
      arc(c, q.x, q.y, 61, mint, 4);
    }
    c.setLineDash([]);
    c.translate(512, 769);
    c.scale(2.1, 2.1);
    arc(c, 0, 0, 24, mint, 1.8);
    mark(c, p.comparison[i], mint);
  };
}

export function finds(game: Trial | Sight, art: Art, inspect?: (i: number) => void): WorldFind[] {
  const all: WorldFind[] = game.comparison.map((symbol, i) => ({
    id: symbol,
    found: game.observed[i],
    progress: game.dwell[i] * 2,
    drawIcon(c, filled) {
      if (!filled && game.returning(i)) {
        c.save();
        c.setLineDash([3, 3]);
        arc(c, 0, 0, 16, '#ffdf90', 1.8, 0.84);
        c.restore();
        stroke(c, new Path2D('M-13 -9L-14 -2L-7 -3'), '#ffdf90', 2);
        c.scale(0.65, 0.65);
      } else c.scale(0.88, 0.88);
      mark(c, symbol, filled ? '#b7ffe9' : '#fff0c7');
    },
    onPreview: () => {
      inspect?.(i);
      return sample(game, i, art);
    },
    mark: game.observed[i] ? location(game) : undefined,
  }));
  return game instanceof Sight && !game.result ? all.filter((_, i) => game.stage.examples[i]) : all;
}
