import { type Solids } from '../../sim/elements/solids';
import { dot, glow, type Brush, type Art } from './art';

export function shapes(c: Brush, art: Art, p: Solids) {
  const { plate, blocks, slots } = p.level;
  const { draw } = art;
  // The top rail and springs sink in proportion to landed mass.
  const down = p.load;
  const floor = plate.y + (-54 + down * 28) * 1.56;
  if (down === 1) draw(c, 'plate-down', plate.x, plate.y, 1.56);
  else draw(c, 'plate', plate.x, plate.y, 1.56, ((54 - down * 28) * 1.56) / 54);
  c.save();
  c.fillStyle = '#f5af57';
  c.beginPath();
  c.roundRect(plate.x - 316, floor, 632, 11, 5);
  c.fill();
  c.fillStyle = '#ffe197';
  c.fillRect(plate.x - 308, floor, 616, 2);
  c.restore();
  c.save();
  c.beginPath();
  c.roundRect(182, 286, 660, 156, 29);
  c.fillStyle = '#0d364dd1';
  c.fill();
  c.strokeStyle = '#90e8de8a';
  c.lineWidth = 3;
  c.stroke();
  for (const x of [204, 820]) for (const y of [310, 418]) dot(c, '#74a8ab', x, y, 3.8);
  for (const [j, slot] of slots.entries()) {
    const { x, y } = slot.at;
    const i = p.where.indexOf(j);
    const over = p.hover === j;
    const good = over && p.match(Number(p.grip?.part), j);
    if (over || i >= 0) glow(c, x, y, 96, good || i >= 0 ? '114,244,174' : '255,120,59', 0.45);
    draw(c, 'gap-' + slot.id, x, y, 1.38, 1.38, i < 0 ? 1 : 0.4);
    if (i >= 0 && p.fall(i) === 1) dot(c, '#bff893', x, 431, 5);
  }
  c.restore();
  const piece = (i: number) => {
    const q = p.position(i);
    if (p.grip?.part === i) glow(c, q.x, q.y, 116, '255,224,135', 0.38);
    draw(c, blocks[i].id, q.x, q.y, 1.38);
  };
  for (let i = 0; i < blocks.length; i++) if (p.grip?.part !== i) piece(i);
  if (typeof p.grip?.part === 'number') piece(p.grip.part);
}
