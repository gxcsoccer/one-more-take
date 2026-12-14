import { band, paper, penReading, start, trace, waiting, type Board, type Frame, type Take } from './model';
import { say } from './copy';

// The graph is printed on a fixed grid. Time continues along the same
// horizontal scale after the second clap, even on an early decision.
export function stripChart(button: HTMLButtonElement) {
  const sheet = button.querySelector('canvas')!;
  const ink = sheet.getContext('2d')!;
  const x = (sec: number) => 49 + sec * 26.4;
  const y = (c: number) => 169 - (c - 25) * 6.95;
  ink.scale(2, 2);
  let last = '';
  function show(b: Board, f?: Frame, t?: Take) {
    button.hidden = b.level !== 6;
    if (button.hidden) return;
    const data = f?.ink ?? paper(b)!;
    const mark = t?.evidence.early ? t.evidence.recorded : undefined;
    const live = !f && waiting(b);
    button.disabled = !live;
    const rising = f ? f.toe || f.phase !== 'result' && f.phase !== 'react' : live;
    const line = say('浴缸水温', 'Bath log');
    const value = data.reading.toFixed(1) + '°C' + (rising ? '…' : '');
    const name = line + ' ' + value + (live ? say('，点纸带快进', ', tap to fast-forward') : '');
    const key = [name, data.pen, data.elapsed, data.first, data.after, mark?.pen, live].join(',');
    if (key === last) return;
    last = key;
    button.setAttribute('aria-label', name);
    ink.fillStyle = '#fff5d4';
    ink.fillRect(0, 0, 295, 213);
    ink.fillStyle = '#46d38c';
    ink.fillRect(34, y(band.high), 254, y(band.low) - y(band.high));
    ink.fillStyle = '#ac856633';
    for (let i = 0; i <= 18; i++) ink.fillRect(x(i * .5), 27, 1, 143);
    for (let i = 25; i <= 45; i++) {
      ink.fillStyle = i % 5 ? '#8f6e4b24' : '#986f4582';
      ink.fillRect(34, y(i), 254, 1);
      if (i % 5 === 0) {
        ink.fillStyle = '#40504a';
        ink.font = 'bold 17px system-ui';
        ink.textAlign = 'right';
        ink.fillText(String(i), 30, y(i) + 5);
      }
    }
    ink.fillStyle = '#184052';
    ink.fillRect(34, 22, 2, 149);
    ink.fillRect(34, 170, 254, 2);
    ink.font = 'bold 17px system-ui';
    ink.textAlign = 'left';
    ink.fillText(line, 12, 202);
    ink.textAlign = 'right';
    ink.fillText(live ? say('快进 ▸▸', 'Wait ▸▸') : say('时间 →', 'Time →'), 282, 202);
    ink.strokeStyle = '#bf2c21';
    ink.lineJoin = ink.lineCap = 'round';
    ink.lineWidth = 4;
    ink.beginPath();
    ink.moveTo(37, y(start[6]));
    for (let i = 0; i < data.pen; i += .067) ink.lineTo(x(i), y(penReading(data.first, i)));
    ink.lineTo(x(data.pen), y(data.atTurn));
    if (data.elapsed) {
      const span = data.length - 1.27;
      for (let i = .06; i < data.elapsed; i += .06) {
        const v = trace(data.first, data.after, data.pen, i, span).reading;
        ink.lineTo(x(data.pen + i), y(v));
      }
    }
    const px = x(data.pen + data.elapsed), py = y(data.reading);
    ink.lineTo(px, py);
    ink.stroke();
    if (mark) {
      const mx = x(mark.pen), my = y(mark.atClap);
      ink.setLineDash([4, 5]);
      ink.strokeStyle = '#153469';
      ink.lineWidth = 2;
      ink.beginPath();
      ink.moveTo(mx, 21);
      ink.lineTo(mx, 170);
      ink.stroke();
      ink.setLineDash([]);
      ink.fillStyle = '#153469';
      ink.font = '900 16px system-ui';
      ink.textAlign = 'center';
      ink.fillText('②', mx, 18);
      ink.beginPath();
      ink.arc(mx, my, 6, 0, 2 * Math.PI);
      ink.fill();
    }
    // Brass nib, with its tip exactly on the end of the red stroke.
    ink.save();
    ink.translate(px, py);
    ink.rotate(px > 245 ? -.64 : .64);
    ink.fillStyle = '#113a47';
    ink.fillRect(-6, -29, 12, 18);
    ink.fillStyle = '#d98227';
    ink.beginPath();
    ink.moveTo(-7, -13);
    ink.lineTo(7, -13);
    ink.lineTo(0, 0);
    ink.fill();
    ink.restore();
    ink.fillStyle = '#ac261e';
    ink.beginPath();
    ink.arc(px, py, 4, 0, 2 * Math.PI);
    ink.fill();
    ink.font = '900 21px system-ui';
    ink.textAlign = 'center';
    ink.fillText(value, 151, 203);
  }
  return { show };
}
