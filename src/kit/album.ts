import { lang, t } from '../i18n';
import { base, manifest } from './manifest';
import { photoKey } from './save';

/** Keep at most three small local prints, outside the progress/evidence budget.
 * A previous shoot can never lend a print to the current one. */
export class Album {
  readonly prints = ['', '', ''];
  private key: string;
  constructor(level: string, private run: number, readonly backLabel = 'press.back') {
    this.key = photoKey(level);
    try {
      const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null');
      if (saved?.run !== run || !Array.isArray(saved.prints)) return;
      saved.prints.slice(0, 3).forEach((s: unknown, i: number) => {
        if (typeof s === 'string' && s.length < 120000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(s)) this.prints[i] = s;
      });
    } catch { /* The current tab can still collect prints. */ }
  }

  add(i: number, image: string) {
    this.prints[i] = image;
    try { localStorage.setItem(this.key, JSON.stringify({ run: this.run, prints: this.prints })); }
    catch { /* Photos are optional and never block a checkpoint. */ }
  }

  /** Both stock and fallback use the artist's 1536 × 1152 template. */
  paper(headline: string, captions: string[], reading: boolean) {
    const page = document.createElement('figure');
    page.className = 'newspaper';
    const edition = document.createElement('header'), title = document.createElement('h2');
    edition.textContent = t('press.masthead');
    title.textContent = headline;
    page.append(edition, title);
    this.prints.forEach((src, i) => {
      if (!src) return;
      const img = new Image();
      img.src = src;
      img.alt = t('press.photo', { n: i + 1 });
      img.style.left = (64 + 480 * i) / 1536 * 100 + '%';
      const fact = document.createElement('span');
      fact.className = 'photo-fact';
      fact.style.left = (148 + 480 * i) / 1536 * 100 + '%';
      fact.textContent = captions[i] ?? '';
      page.append(img, fact);
    });
    const line = document.createElement('figcaption');
    line.textContent = t('press.edition');
    const zoom = document.createElement('button');
    zoom.className = 'read-paper';
    const enlarge = (on: boolean) => {
      page.classList.toggle('reading', on);
      zoom.setAttribute('aria-expanded', String(on));
      zoom.setAttribute('aria-label', t(on ? this.backLabel : 'press.read'));
      zoom.textContent = on ? '×' : '↗';
    };
    zoom.onclick = () => enlarge(!page.classList.contains('reading'));
    enlarge(reading);
    page.append(line, zoom);
    const key = 'newspaper-' + lang;
    void manifest.then(files => {
      const file = files.props?.[key];
      if (!file) return;
      const stock = new Image();
      stock.onload = () => {
        page.style.backgroundImage = `url("${stock.src}")`;
        page.classList.add('printed');
      };
      stock.src = base + 'assets/' + file;
    });
    return page;
  }
}

/** Photograph only the rendered set. No HUD, page text or camera permission. */
export function photograph(canvas: HTMLCanvasElement, centreX: number, centreY: number, height: number) {
  const photo = document.createElement('canvas');
  photo.width = 448; photo.height = 336;
  const h = Math.min(height * canvas.height, canvas.width * .75), w = h * 4 / 3;
  const x = Math.max(0, Math.min(canvas.width - w, centreX * canvas.width - w / 2));
  const y = Math.max(0, Math.min(canvas.height - h, centreY * canvas.height - h / 2));
  const ctx = photo.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, x, y, w, h, 0, 0, photo.width, photo.height);
  return photo.toDataURL('image/jpeg', .8);
}
