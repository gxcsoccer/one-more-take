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
  if (which === 'water') {
    // Two frames of the same crumb, wet then dry. Blue in the
    // bloodstream is also possible in the small-intestine camera.
    crumb(ink, 171, 157, 1.22, true);
    ink.fillStyle = '#d7a76f';
    for (let i = 0; i < 6; i++) ink.fillRect(341, i * 43 + 31, 7, 18);
    crumb(ink, 513, 155, 0.76, false);
    return paper;
  }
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

  return paper;
}

function crumb(c: CanvasRenderingContext2D, x: number, y: number, r: number, wet: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.rotate(-0.12);
  c.strokeStyle = '#ffe4a1';
  c.fillStyle = '#d49a60';
  c.lineWidth = 8;
  c.beginPath();
  c.roundRect(-104, -40, 208, 89, 44);
  c.fill();
  c.stroke();
  for (let i = 0; i < 7; i++) {
    c.fillStyle = '#976037';
    c.beginPath();
    c.ellipse(-76 + i * 25, (i % 2) * 27 - 10, 9, 6, -0.65, 0, Math.PI * 2);
    c.fill();
  }
  if (wet)
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(-57 + i * 54, -28 + 16 * (i % 2));
      c.lineWidth = 5;
      c.fillStyle = '#28cafa';
      c.strokeStyle = '#b7fcff';
      c.beginPath();
      c.moveTo(0, -46);
      c.bezierCurveTo(-3, -32, -23, -12, -23, 5);
      c.arc(0, 5, 23, Math.PI, 0, true);
      c.quadraticCurveTo(23, -11, 0, -46);
      c.fill();
      c.stroke();
      c.restore();
    }
  c.restore();
}

// A wordless contact sheet. The top row is this biscuit, the lower
// one is the same biscuit broken into the finest pieces.
export function compareBites(supply: number) {
  const strip = document.createElement('canvas');
  strip.width = 532;
  strip.height = 134;
  strip.className = 'cookie-yield';
  const ink = strip.getContext('2d')!;
  ink.fillStyle = '#17333b';
  ink.beginPath();
  ink.roundRect(0, 0, 532, 134, 13);
  ink.fill();
  ink.fillStyle = '#cca871';
  ink.fillRect(18, 66, 496, 2);
  for (const [row, n] of [supply, 7].entries()) {
    const y = 34 + 66 * row;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        spread = Math.sqrt(i / n);
      const r = 8 + 2 * (7 - n);
      ink.fillStyle = '#d69b60';
      ink.strokeStyle = '#ffd39b';
      ink.lineWidth = 2;
      ink.beginPath();
      ink.arc(48 + 26 * Math.cos(a) * spread, y + 16 * Math.sin(a) * spread, r, 0, Math.PI * 2);
      ink.fill();
      ink.stroke();
    }
    ink.fillStyle = '#cca871';
    ink.fillRect(102, y - 20, 2, 40);
    for (let i = 0; i < 7; i++) {
      const x = 138 + 58 * i;
      if (i >= n) {
        crumb(ink, x, y, 0.17, false);
        continue;
      }
      ink.fillStyle = '#ffbd25';
      ink.strokeStyle = '#fff18b';
      ink.lineWidth = 4;
      ink.beginPath();
      ink.arc(x, y, 16, 0, Math.PI * 2);
      ink.fill();
      ink.stroke();
      ink.fillStyle = '#ffffdb';
      ink.beginPath();
      ink.arc(x - 4, y - 6, 5, 0, Math.PI * 2);
      ink.fill();
    }
  }
  return strip;
}
