import { lang, t } from '../i18n';
import { base, manifest } from './manifest';
import { photoKey } from './save';
import { gallery } from './gallery';

function restore(images: string[], saved: unknown) {
  if (!Array.isArray(saved)) return;
  saved.slice(0, images.length).forEach((s: unknown, i: number) => {
    if (typeof s === 'string' && s.length < 120000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(s)) images[i] = s;
  });
}

/** Three interview prints and up to three stills from the shoot share one
 * optional storage key. Dropping the album frees both for a checkpoint. */
export class Album {
  readonly prints = ['', '', ''];
  readonly takes = ['', '', ''];
  private key: string;
  constructor(level: string, private run: number, readonly backLabel = 'press.back') {
    this.key = photoKey(level);
    try {
      const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null');
      if (saved?.run !== run) return;
      restore(this.prints, saved.prints);
      restore(this.takes, saved.takes);
    } catch { /* The current tab can still collect prints. */ }
  }

  add(i: number, image: string, strip: 'prints' | 'takes' = 'prints') {
    if (!Number.isInteger(i) || i < 0 || i >= this[strip].length) return;
    this[strip][i] = image;
    const takes = this.takes.some(Boolean) ? this.takes : undefined;
    try { localStorage.setItem(this.key, JSON.stringify({ run: this.run, prints: this.prints, takes })); }
    catch { /* Photos are optional and never block a checkpoint. */ }
  }

  mount(sheet: HTMLElement, captions: readonly string[]) {
    if (this.takes.some(Boolean)) {
      const row = document.createElement('div');
      row.className = 'contact-prints';
      this.takes.forEach((src, i) => {
        if (!src) return;
        const figure = document.createElement('figure'), picture = new Image();
        picture.src = src;
        picture.alt = captions[i] || t('press.photo', { n: i + 1 });
        const caption = document.createElement('figcaption');
        caption.textContent = picture.alt;
        figure.append(picture, caption);
        row.append(figure);
      });
      sheet.querySelector('.wrap-lead > div')!.append(row);
    }
    gallery(sheet);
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
      img.alt = captions[i] || t('press.photo', { n: i + 1 });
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
    page.onclick = e => {
      if (!(e.target instanceof HTMLImageElement)) enlarge(!page.classList.contains('reading'));
    };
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
