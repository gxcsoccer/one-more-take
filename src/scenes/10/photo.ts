import type { Stage } from '../../kit/stage';
import { t } from '../../i18n';
import { showScenes } from '../../kit/hud';
import type { Film, Exposure } from './film';
import { order, type Part } from './meal';
import type { SetProps, Places } from './set';

type Check = { part: Part; quote: string; image: string };
type Print = Exposure & { image: string };
const cyan = '#152b2e';
const paperKey = 'omt.cookie.notes.v1';

function notes(): Check[] {
  try {
    const data: Check[] = JSON.parse(localStorage.getItem(paperKey) ?? '[]');
    return Array.isArray(data)
      ? data.filter(
          (x) =>
            x && typeof x.quote === 'string' && typeof x.image === 'string' && x.image.startsWith('data:image/jpeg;')
        )
      : [];
  } catch {
    return [];
  }
}

// Read the frame with the actual glass, after the GPU draws and before
// the shutter flash. HUD, hints and fingers are on a different layer.
function frame(stage: Stage, set: SetProps, wide = false) {
  return stage.nextFrame((canvas) => {
    const { glass, radius: r, duck, eye } = set.points();
    const box = canvas.getBoundingClientRect();
    const scale = canvas.width / box.width;
    const half = wide ? Math.abs(eye.x - duck.x) * 0.95 : r * 1.038;
    const mid = wide ? { x: duck.x + (eye.x - duck.x) * 0.47, y: eye.y + (duck.y - eye.y) * 0.23 } : glass;
    const h = wide ? half * 0.74 : half;
    const paper = document.createElement('canvas');
    paper.width = wide ? 700 : 512;
    paper.height = wide ? 518 : 512;
    const c = paper.getContext('2d')!;
    c.fillStyle = cyan;
    c.fillRect(0, 0, paper.width, paper.height);
    c.drawImage(
      canvas,
      (mid.x - half - box.left) * scale,
      (mid.y - h - box.top) * scale,
      half * 2 * scale,
      h * 2 * scale,
      0,
      0,
      paper.width,
      paper.height
    );
    return paper;
  });
}
function jpeg(canvas: HTMLCanvasElement) {
  return canvas.toDataURL('image/jpeg', 0.93);
}
function figure(url: string, string: string) {
  const leaf = document.createElement('figure'),
    img = document.createElement('img'),
    caption = document.createElement('figcaption');
  img.src = url;
  img.alt = string;
  caption.textContent = string;
  leaf.append(img, caption);
  return leaf;
}
function button(key: string, callback: () => void) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = t(key);
  el.onclick = callback;
  return el;
}

export function darkroom(stage: Stage, set: SetProps, get: () => Film) {
  const mask = document.createElement('div');
  mask.hidden = true;
  mask.className = 'cookie-room';
  mask.role = 'dialog';
  mask.setAttribute('aria-modal', 'true');
  document.body.appendChild(mask);
  const scraps = notes();
  // Independent of the rolling film, a note keeps the child's exact
  // question and a still from its organ. It never spends a frame.
  const pins = new Map<Part, HTMLButtonElement>();
  const offsets = [
    [-111, 5],
    [70, -33],
    [-104, 1],
    [-68, 104],
    [58, 48],
  ];
  function locate(f: Film, q: Places) {
    for (const item of scraps) {
      const i = order(item.part);
      if (i < 0) continue;
      let pin = pins.get(item.part);
      if (!pin) {
        const target = item.part;
        pin = button('cookie.question', () => {
          if (get().play && mask.hidden) void note(target);
        });
        pin.className = 'cookie-pin';
        pin.textContent = '?';
        pins.set(item.part, pin);
        document.getElementById('hud')!.appendChild(pin);
      }
      pin.hidden = !f.play || !!f.grab || !mask.hidden;
      pin.setAttribute('aria-label', item.quote);
      const p = q.organs[i],
        u = q.radius / 160;
      pin.style.left = p.x + offsets[i][0] * u + 'px';
      pin.style.top = p.y + offsets[i][1] * u + 'px';
    }
  }
  let outtake = '',
    developing = false;
  const roll: Print[] = [];
  const sheet = (cls: string) => {
    const page = document.createElement('section');
    page.className = cls;
    mask.replaceChildren(page);
    mask.hidden = false;
    return page;
  };
  function close() {
    mask.hidden = true;
    mask.replaceChildren();
  }
  function reset() {
    roll.length = 0;
    outtake = '';
    developing = false;
    set.camera.clear();
    close();
  }
  const print = async () => {
    const f = get(),
      exposure = f.expose();
    if (!exposure) return;
    const image = await frame(stage, set);
    if (f !== get()) return;
    set.camera.develop(image, exposure.number - 1);
    roll.push({ ...exposure, image: jpeg(image) });
    f.develop();
  };
  const issue = (peek = false) => {
    if (!roll.length) return;
    const f = get(),
      photo = roll.at(-1)!;
    const cover = sheet('cookie-cover');
    const line = document.createElement('header');
    line.textContent = t('cookie.title');
    const title = document.createElement('h1');
    title.textContent = t(photo.hit ? 'cookie.headline' : 'cookie.extra');
    const row = document.createElement('div');
    row.className = 'cookie-prints';
    for (const frame of roll) {
      row.append(figure(frame.image, '0' + frame.number + '  ·  ' + t('cookie.print')));
    }
    if (!photo.hit && outtake) row.append(figure(outtake, t('cookie.extra')));
    const actions = document.createElement('footer');
    const go = button(peek ? 'cookie.back' : photo.hit ? 'cookie.more' : 'cookie.retake', () => {
      close();
      if (!peek) f.dismiss();
    });
    actions.append(go, button('scenes', showScenes));
    cover.append(line, title, row, actions);
    go.focus({ preventScroll: true });
  };
  async function note(part: Part) {
    const f = get();
    if (f.frozen || !f.play) return;
    f.choose(part);
    f.frozen = true;
    const current = await frame(stage, set);
    if (f !== get()) return;
    const existing = scraps.find((n) => n.part === part);
    const page = sheet('cookie-note');
    const item = figure(existing?.image ?? jpeg(current), t('cookie.question'));
    const input = document.createElement('textarea');
    input.value = existing?.quote ?? '';
    input.placeholder = t('cookie.question');
    input.maxLength = 360;
    input.setAttribute('aria-label', input.placeholder);
    const footer = document.createElement('footer');
    const back = () => {
      close();
      f.frozen = false;
      f.sound('knock');
    };
    const save = button('cookie.pin', () => {
      const val = input.value.trim();
      if (val) {
        const index = scraps.findIndex((n) => n.part === part);
        const next = { part, quote: val, image: existing?.image ?? jpeg(current) };
        if (index >= 0) scraps[index] = next;
        else scraps.push(next);
        try {
          localStorage.setItem(paperKey, JSON.stringify(scraps));
        } catch {
          /* This copy stays on the puppet until the tab closes. */
        }
      }
      back();
    });
    save.disabled = !input.value.trim();
    input.oninput = () => {
      save.disabled = !input.value.trim();
    };
    footer.append(save, button('cookie.back', back));
    page.append(item, input, footer);
    input.focus({ preventScroll: true });
  }
  function tick(f: Film) {
    if (f.mode === 'flash' && !f.shot?.hit && f.age > 1.49 && !outtake && !developing) {
      developing = true;
      void frame(stage, set, true).then((canvas) => {
        if (f === get()) outtake = jpeg(canvas);
        developing = false;
      });
    }
    if (f.mode === 'page' && mask.hidden) issue();
  }
  return {
    reset,
    tick,
    locate,
    print,
    note,
    peek: () => issue(true),
    get count() {
      return roll.length;
    },
    get open() {
      return !mask.hidden;
    },
  };
}
