import { arc, dot, type Brush, type Sprites } from './sprites';

export function liftCue(c: Brush, art: Pick<Sprites, 'draw'>, x: number, y: number, age: number) {
  const f = (age * 1.5) % 1;
  c.save();
  c.translate(x, y);
  dot(c, '#143b42ed', 0, 0, 54);
  arc(c, 0, 0, 53, '#9cffc0', 3);
  c.strokeStyle = '#afffcc';
  c.lineWidth = 5;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-15, -23 - 5 * f);
  c.lineTo(0, -37 - 5 * f);
  c.lineTo(15, -23 - 5 * f);
  c.stroke();
  art.draw(c, 'hand', -4, 5 - 18 * f, 0.56, 0.56, 1 - f * 0.4);
  c.restore();
}
