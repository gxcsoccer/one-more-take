import { advance, begin, dt, guide, move, release, sprout, type Point } from '../../sim/grow';
import { landscape, type View } from './land';
import { plant } from './paint';

document.title = 'Grow';
const canvas = document.createElement('canvas');
canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab;-webkit-touch-callout:none';
const c = canvas.getContext('2d', { alpha: false })!;
const prize = document.createElement('div');
prize.style.cssText = 'position:fixed;top:42%;left:50%;transform:translate(-50%,-50%);text-align:center;pointer-events:none';
const stars = document.createElement('div');
stars.style.cssText = 'display:flex;gap:5px;margin:0 auto 13px;filter:drop-shadow(0 2px 2px #68572655)';
const replay = document.createElement('button');
replay.setAttribute('aria-label', '↻');
replay.style.cssText = 'width:64px;height:64px;border-radius:50%;background:#fff9d7;box-shadow:0 4px #337e68;pointer-events:auto';
replay.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="#28745e" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 16a14 14 0 1 1 -2 13M13 6v11h11"/></svg>';
prize.append(stars, replay);
prize.hidden = true;
document.body.replaceChildren(canvas, prize);
let p = sprout();
let v: View, drawWorld: ReturnType<typeof landscape>;
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w === 0 || h === 0) return;
  const unit = Math.min(w / 846, h / 720);
  const res = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3280000 / (w * h)));
  canvas.width = Math.round(w * res); canvas.height = Math.round(h * res);
  v = { w: w / unit / 2, h: h / unit, scale: unit * res };
  c.setTransform(v.scale, 0, 0, v.scale, canvas.width / 2, canvas.height * 2 / 3);
  drawWorld = landscape(v);
}
size();
window.addEventListener('resize', size);

let contact: number | undefined;
function pos(e: PointerEvent) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width - 0.5) * 2 * v.w,
    y: ((e.clientY - r.top) / r.height - 2/3) * v.h };
}
function cancel() {
  if (contact !== undefined && canvas.hasPointerCapture(contact)) canvas.releasePointerCapture(contact);
  contact = undefined;
  release(p);
  canvas.style.cursor = 'grab';
}
canvas.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0 || contact !== undefined || p.won) return;
  if (!p.started) release(p);
  const radius = Math.min(55, Math.max(34, 22 * v.h / canvas.clientHeight));
  if (!begin(p, pos(e), radius)) return;
  contact = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
};
canvas.onpointermove = e => {
  if (e.pointerId === contact) move(p, pos(e));
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
  if (e.pointerId === contact) cancel();
};
canvas.oncontextmenu = e => e.preventDefault();
window.addEventListener('blur', cancel);
replay.onclick = () => {
  cancel(); p = sprout(); prize.hidden = true;
  last = performance.now(); carry = 0; requestAnimationFrame(tick);
};
function finish() {
  cancel();
  stars.innerHTML = p.won!.stars.map(on =>
    '<svg width="38" height="38" viewBox="0 0 40 40"><path stroke="#fffce5" stroke-width="2.7" stroke-linejoin="round" fill="' +
    (on ? '#ffbf0d' : '#688b94') + '" d="M20 3L25 14L38 16L29 25L31 37L20 31L9 37L11 25L2 16L15 14Z"/></svg>').join('');
  prize.hidden = false;
}

let last = performance.now(), carry = 0;
function tick(now: number) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  carry += Math.max(0, elapsed);
  while (carry >= dt) { advance(p); carry -= dt; }
  drawWorld(c, p);
  const hand: (Point & { alpha: number }) | undefined = !p.started && p.age < 2.89 ? guide(p.age) : undefined;
  plant(c, p, hand);
  if (p.won && p.age - p.won.age > 1.85) finish();
  else requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
