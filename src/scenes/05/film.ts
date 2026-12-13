import { t } from '../../i18n';
import { film, frames, type Save } from './progress';

const reel = (x: number) => `<g transform="translate(${x} 15)">
  <circle r="12" fill="#213f49" stroke="#ffe8b4" stroke-width="2.4"/>
  <g class="ice-reel" fill="#b9e3df">
    <circle cy="-6.4" r="2.55"/><circle cy="6.4" r="2.55"/><circle cx="-6.4" r="2.55"/><circle cx="6.4" r="2.55"/>
  </g></g>`;

// The strip slides behind the camera. A retake always gets fresh film.
// Only the player's tap advances it, never a demo or a restored burn.
export function cameraRoll(hud: HTMLElement) {
  const camera = document.createElement('button');
  camera.id = 'ice-camera';
  camera.innerHTML = `<svg viewBox="0 0 76 58" aria-hidden="true">
    ${reel(30)}${reel(56)}
    <g stroke="#fff1c7" stroke-width="2.6" stroke-linejoin="round">
      <path fill="#125363" d="M21 31L4 24v29l17-7z"/>
      <rect x="19" y="23" width="53" height="32" rx="7" fill="#174752"/>
    </g>
    <path fill="#336c72" d="M22 30q0-4 5-4h36q6 0 6 5v4H22z"/>
    <circle cx="32" cy="39" r="6" fill="#f55840" stroke="#ffe6c0" stroke-width="1.7"/>
    <path d="M45 36h17m-17 6h11" stroke="#b9e3df" stroke-width="3" stroke-linecap="round"/>
    </svg><span class="ice-magazine" aria-hidden="true"></span>`;
  const magazine = camera.querySelector('span')!;
  hud.append(camera);
  function load(s: Save, ignite: boolean) {
    camera.hidden = s.phase === 'album' || s.phase === 'photo';
    camera.disabled = s.phase !== 'arrange';
    const remaining = film(s);
    const available = remaining + Number(ignite);
    const spare = s.burns >= frames(s.level);
    camera.classList.toggle('retake', spare);
    camera.classList.toggle('rolling', ignite);
    magazine.replaceChildren();
    if (camera.hidden) return;
    const strip = document.createElement('span');
    strip.className = 'ice-strip';
    const count = spare && s.phase === 'arrange' ? 1 : available;
    for (let i = 0; i < count; i++) strip.append(document.createElement('i'));
    magazine.append(strip);
  }
  return { load, camera };
}

export function goldPrint() {
  const seal = document.createElement('span');
  seal.className = 'ice-gold';
  seal.setAttribute('role', 'img');
  seal.setAttribute('aria-label', t('ice.clean'));
  seal.innerHTML = `<svg viewBox="0 0 72 72" aria-hidden="true">
    <path d="M36 2l7 5 9-1 4 8 8 4-1 9 6 8-5 8 1 9-9 4-4 9-9-1-7 6-8-6-9 1-4-9-8-4 1-9-6-8 6-8-1-9 8-4 4-8 9 1Z" fill="#f4ac24" stroke="#fff7c8" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="36" cy="36" r="25" fill="#ffde68" stroke="#c67316" stroke-width="2.3"/>
    <path d="M36 15l6 13 15 2-11 11 3 14-13-7-14 7 3-14-10-11 15-2Z" fill="#a74a11" stroke="#fff7ae" stroke-linejoin="round" stroke-width="2.4"/>
    <path d="M20 21q4-6 15-8" stroke="#fff8cc" fill="none" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  return seal;
}
