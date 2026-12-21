import type { Brief } from './film';
// The drawing on the desk and the art sent to the compositor are the
// same two plates. They show material, never the address of an organ.
export function sample(which: Brief) {
  const paper = document.createElement('canvas');
  paper.width = 690;
  paper.height = 291;
  const ink = paper.getContext('2d')!;
  ink.fillStyle = '#fae8ba';
  ink.fillRect(0, 0, 690, 291);
  ink.fillStyle = '#17323a';
  ink.beginPath();
  ink.roundRect(6, 6, 678, 279, 32);
  ink.fill();
  ink.fillStyle = '#6e1528';
  ink.beginPath();
  ink.roundRect(28, 159, 634, 104, 34);
  ink.fill();
  ink.fillStyle = '#c72b29';
  ink.beginPath();
  ink.roundRect(28, 154, 634, 92, 34);
  ink.fill();
  ink.fillStyle = '#fb7564';
  ink.beginPath();
  ink.roundRect(37, 157, 613, 13, 5);
  ink.fill();
  for (let i = 0; i < 4; i++) {
    ink.beginPath();
    ink.ellipse([87, 179, 456, 589][i], 205, 33, 20, ((i % 2) - 0.5) * 1.19, 0, Math.PI * 2);
    ink.fillStyle = '#6f0920';
    ink.fill();
    ink.strokeStyle = '#fa7955';
    ink.lineWidth = 8;
    ink.stroke();
  }
  if (which === 'gold')
    for (let i = 0; i < 6; i++) {
      const x = [124, 214, 326, 326, 326, 388][i],
        y = [88, 52, 54, 119, 202, 202][i];
      ink.beginPath();
      ink.arc(x, y, i === 3 ? 17 : 24, 0, Math.PI * 2);
      ink.fillStyle = '#ffca33';
      ink.fill();
      ink.lineWidth = 5;
      ink.strokeStyle = '#fff386';
      ink.stroke();
      ink.beginPath();
      ink.arc(x - 6, y - 6, 8, 0, Math.PI * 2);
      ink.fillStyle = '#fffdec';
      ink.fill();
    }

  if (which === 'water') {
    ink.lineWidth = 8;
    ink.strokeStyle = '#ffd7a3';
    ink.fillStyle = '#e4ba83';
    ink.beginPath();
    ink.roundRect(407, 42, 178, 87, 38);
    ink.fill();
    ink.stroke();
    for (let i = 0; i < 5; i++) {
      ink.fillStyle = '#a87742';
      ink.beginPath();
      ink.ellipse(448 + i * 24, 74 + (i % 2) * 27, 8, 6, -0.61, 0, 2 * Math.PI);
      ink.fill();
    }
    for (const [x, y] of [
      [114, 87],
      [199, 67],
      [266, 121],
      [311, 205],
      [379, 205],
    ]) {
      ink.save();
      ink.translate(x, y);
      ink.fillStyle = '#25c4fa';
      ink.strokeStyle = '#a5f6ff';
      ink.lineWidth = 5;
      ink.beginPath();
      ink.moveTo(0, -35);
      ink.bezierCurveTo(-7, -24, -24, -4, -24, 5);
      ink.arc(0, 5, 24, Math.PI, 0, true);
      ink.quadraticCurveTo(23, -8, 0, -35);
      ink.fill();
      ink.stroke();
      ink.restore();
    }
  }
  return paper;
}
