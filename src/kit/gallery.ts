import './gallery.css';
import { t } from '../i18n';

// A swipe may generate a second, synthetic click at the end of the drag.
// Do not let it dismiss a print or toggle the whole newspaper.
function swipe(surface: HTMLElement, turn: (delta: number, origin: EventTarget | null) => void) {
  let down: PointerEvent | undefined;
  let moved = false;
  surface.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    moved = false;
    down = e;
    if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId);
  };
  surface.onpointercancel = () => { down = undefined; };
  surface.onpointerup = e => {
    const start = down;
    if (!start || e.pointerId !== start.pointerId) return;
    down = undefined;
    const dx = e.clientX - start.clientX;
    if (Math.abs(dx) < Math.max(32, 1.4 * Math.abs(e.clientY - start.clientY))) return;
    moved = true;
    turn(dx < 0 ? 1 : -1, start.target);
  };
  surface.addEventListener('click', e => {
    if (!moved || !e.detail) return;
    moved = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
}

export function gallery(sheet: HTMLElement) {
  const photos = [
    ...sheet.querySelectorAll<HTMLImageElement>('.contact-prints img'),
    ...sheet.querySelectorAll<HTMLImageElement>('.newspaper img'),
  ];
  if (!photos.length) return;

  function open(origin: HTMLImageElement, offset = 0) {
    if (document.querySelector('.album-zoom[open]')) return;
    let index = photos.indexOf(origin);
    const panel = document.createElement('dialog'), image = new Image();
    panel.className = 'album-zoom';
    image.draggable = false;
    const caption = document.createElement('span');
    caption.setAttribute('aria-live', 'polite');
    const turn = (delta: number) => {
      index = (index + delta + photos.length) % photos.length;
      const photo = photos[index];
      image.src = photo.src;
      image.alt = panel.ariaLabel = photo.alt;
      caption.textContent = photo.alt + ' · ' + (index + 1) + ' / ' + photos.length;
    };
    function button(name: string, symbol: string, act: () => void) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'album-' + name;
      b.ariaLabel = t('album.' + name);
      b.textContent = symbol;
      b.onclick = act;
      return b;
    }
    const close = button('close', '×', () => panel.close());
    panel.append(image, caption, close);
    if (photos.length > 1) {
      panel.append(button('previous', '‹', () => turn(-1)), button('next', '›', () => turn(1)));
    }
    panel.onkeydown = e => {
      e.stopPropagation();
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -1 : 1);
    };
    panel.onclick = e => { if (e.target === panel || e.target === image) panel.close(); };
    panel.onclose = () => { panel.remove(); origin.focus({ preventScroll: true }); };
    swipe(panel, turn);
    turn(offset);
    document.body.append(panel);
    panel.showModal();
  }

  photos.forEach(photo => {
    photo.draggable = false;
    photo.tabIndex = 0;
    photo.setAttribute('role', 'button');
    photo.onclick = () => open(photo);
    photo.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      open(photo);
    };
  });
  sheet.querySelectorAll<HTMLElement>('.contact-prints, .newspaper').forEach(row => {
    swipe(row, (delta, origin) => { if (origin instanceof HTMLImageElement) open(origin, delta); });
  });
}
