import { t } from '../../i18n';
import { cleanPrint, film, type Save } from './progress';
import { layout } from './layout';

const reel = (x: number) => `<g transform="translate(${x} 15)">
  <circle r="12" fill="#213f49" stroke="#ffe8b4" stroke-width="2.4"/>
  <g class="ice-reel" fill="#b9e3df">
    <circle cy="-6.4" r="2.55"/><circle cy="6.4" r="2.55"/><circle cx="-6.4" r="2.55"/><circle cx="6.4" r="2.55"/>
  </g></g>`;

// Use the same faces and order as the prints. No colour code or score.
function portrait(thaw: boolean, gift: boolean) {
  return `<svg viewBox="0 0 52 50" aria-hidden="true">
    <rect width="52" height="50" rx="3" fill="${thaw ? '#256675' : '#21506c'}"/>
    <circle cx="26" cy="32" r="17" fill="${thaw ? '#ffda63' : '#95eaff'}" stroke="${thaw ? '#fff5bb' : '#d6fdff'}" stroke-width="2"/>
    ${thaw ? '<path fill="#ffdd56" d="M18 18Q14 7 26 15Q26 5 34 16l-5 7z"/>' : '<path fill="#ffcb4b" stroke="#fff4ba" stroke-width="1.25" d="M15 19L11 6l10 6 5-10 6 10 10-6-5 13z"/><circle cx="26" cy="13" r="2.75" fill="#ff552d"/>'}
    <g fill="#152844"><ellipse cx="19" cy="30" rx="2.4" ry="3.4"/><ellipse cx="33" cy="30" rx="2.4" ry="3.4"/></g>
    <path d="M18 37q8-6 16 0q-8 9-16 0" fill="#f77b27" stroke="#a44420" stroke-width="1.3"/>
    ${gift ? '<g fill="#e5f7ff" stroke="#173e58" stroke-width="1.4" transform="translate(42 11) rotate(26)"><rect x="-2.4" y="2" width="4.8" height="20" rx="2.4"/><ellipse rx="5.8" ry="7.5"/></g>' : ''}
    </svg>`;
}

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
    </svg><span class="ice-strip" aria-hidden="true"></span>
    <span class="ice-seal" aria-hidden="true"></span>`;
  const strip = camera.querySelector('.ice-strip')!;
  const seal = camera.querySelector('.ice-seal')!;
  const invite = document.createElement('span');
  invite.id = 'ice-invite';
  invite.append(goldPrint().firstElementChild!, document.createElement('span'));
  hud.append(camera, invite);
  function load(s: Save, ignite: boolean) {
    camera.hidden = s.phase === 'album' || s.phase === 'wrap';
    camera.disabled = s.phase !== 'arrange';
    camera.classList.toggle('rolling', ignite);
    const first = s.level === 0 && s.phase === 'arrange' && film(s) && !s.wins.length && !s.stats.shots;
    const missed = s.phase === 'photo' && s.misses > 0 && s.stats.misses === 1;
    invite.classList.toggle('missed', missed);
    invite.hidden = !first && !missed;
    strip.replaceChildren();
    seal.replaceChildren();
    if (camera.hidden) return;
    const board = layout(s.level);
    // A low burner occupies the space above the prints.
    invite.classList.toggle('by-camera', missed && board.stoves.some((n) => board.nodes[n].z > 0));
    for (const [i, friend] of board.actors.entries()) {
      const frame = document.createElement('i');
      const bearer = i === board.gift;
      frame.innerHTML = portrait(friend.thaw, bearer);
      if (bearer && (s.released || s.phase === 'reward')) frame.classList.add('exposed');
      if (ignite && (board.gift === undefined || bearer !== s.released)) frame.classList.add('shooting');
      strip.append(frame);
    }
    const earned = cleanPrint(s) && s.stamped[s.level];
    seal.classList.toggle('earned', !!earned);
    if (earned) seal.append(goldPrint().firstElementChild!);
    else
      seal.innerHTML = `<svg viewBox="0 0 72 72">
      <circle cx="36" cy="36" r="32" fill="#183746" stroke="#ffd479" stroke-dasharray="5 4" stroke-width="3.6"/>
      <path d="M36 13l7 15 16 2-12 12 3 16-14-8-15 8 3-16-12-12 17-2Z" stroke-width="3.8" fill="#574c39" stroke="#ffe6a3" stroke-linejoin="round"/>
    </svg>`;
  }
  function develop(shots: HTMLCanvasElement[], right: (boolean | undefined)[]) {
    for (const [i, source] of shots.entries()) {
      if (right[i] === undefined) continue;
      const frame = strip.children[i];
      const photo = document.createElement('canvas');
      photo.width = photo.height = 108;
      const ctx = photo.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, 108, 108);
      frame.replaceChildren(photo);
      frame.classList.toggle('exposed', right[i]);
    }
  }
  return { load, camera, develop, invite };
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
