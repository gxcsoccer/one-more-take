import type { Stage } from '../../kit/stage';
import { t } from '../../i18n';
import { showScenes } from '../../kit/hud';
import type { Film, Exposure, Brief } from './film';
import { validPhoto } from './progress';
import { sample } from './sample';
import { organs, order, type Part } from './meal';
import type { SetProps, Places } from './set';

export type Check = { part: Part; image: string };
export type Print = Exposure & { image: string };
const cyan = '#152b2e';
const paperKey = 'omt.cookie.notes.v1';

function notes(run: number): Check[] {
  try {
    const { owner, items } = JSON.parse(localStorage.getItem(paperKey) ?? '{}');
    return owner === run && Array.isArray(items)
      ? items.filter((x) => x && organs.includes(x.part) && validPhoto(x.image))
      : [];
  } catch {
    return [];
  }
}

// Read the frame with the actual glass, after the GPU draws and before
// the shutter flash. HUD, hints and fingers are on a different layer.
function frame(stage: Stage, set: SetProps) {
  return stage.nextFrame((canvas) => {
    const { glass: mid, radius: r } = set.points();
    const box = canvas.getBoundingClientRect();
    const scale = canvas.width / box.width;
    const half = r * 1.038,
      h = half;
    const paper = document.createElement('canvas');
    paper.width = paper.height = 448;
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

export function darkroom(
  stage: Stage,
  set: SetProps,
  get: () => Film,
  on: { change(): void; print(p: Print): void; pin(p: Part): void }
) {
  const mask = document.createElement('div');
  mask.hidden = true;
  mask.className = 'cookie-room';
  mask.role = 'dialog';
  mask.setAttribute('aria-modal', 'true');
  document.body.appendChild(mask);
  let owner: number;
  let scraps: Check[] = [];
  // Observation pins have their own paper. They never cost a frame.
  const pins = new Map<Part, HTMLButtonElement>();
  const offsets = [
    [-111, 5],
    [70, -33],
    [-153, 6],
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
          if (get().play && mask.hidden) showPin(target);
        });
        pin.className = 'cookie-pin';
        pin.textContent = '?';
        pins.set(item.part, pin);
        document.getElementById('hud')!.appendChild(pin);
      }
      pin.hidden = !f.play || f.mode === 'plan' || !!f.grab || !mask.hidden;
      pin.setAttribute('aria-label', t('cookie.question') + ' ' + t('cookie.' + item.part));
      const p = q.organs[i],
        u = q.radius / 160;
      pin.style.left = p.x + offsets[i][0] * u + 'px';
      pin.style.top = p.y + offsets[i][1] * u + 'px';
    }
  }
  const samples: Record<Brief, string> = { gold: sample('gold').toDataURL(), water: sample('water').toDataURL() };
  let batch = 0;
  let pinOpen = false;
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
    pinOpen = false;
    mask.replaceChildren();
  }
  function reset() {
    roll.length = 0;
    batch++;
    set.camera.clear();
    close();
  }
  function restore(prints: Print[]) {
    const current = batch;
    for (const item of prints) {
      roll.push(item);
      const image = new Image();
      image.onload = () => {
        if (current === batch) set.camera.develop(image, item.number - 1, item.hit);
      };
      image.src = item.image;
    }
  }
  const print = async () => {
    const f = get(),
      exposure = f.expose();
    if (!exposure) return;
    const current = batch;
    const image = await frame(stage, set);
    if (f !== get() || current !== batch) return;
    set.camera.develop(image, exposure.number - 1, exposure.hit);
    const negative = { ...exposure, image: jpeg(image) };
    roll.push(negative);
    f.develop();
    on.print(negative);
  };
  const issue = (peek = false) => {
    if (!roll.length) return;
    const f = get();
    const cover = sheet('cookie-cover');
    const line = document.createElement('header');
    line.textContent = t('cookie.title');
    const title = document.createElement('h1');
    // Peeking at a wasted frame while using the spare cannot turn it
    // into an accepted gold photograph.
    const gold = f.firstPhoto || (peek && roll.some((p) => p.brief === 'gold' && p.hit));
    title.textContent = t(f.won ? 'cookie.headline' : gold ? 'cookie.first' : 'cookie.miss');
    const row = document.createElement('div');
    row.className = 'cookie-prints';
    // A water camera can fire first. Keep each print with its own brief.
    for (const n of [...roll].sort((a, b) => Number(a.brief === 'water') - Number(b.brief === 'water'))) {
      const pair = document.createElement('div');
      pair.className = 'cookie-pair';
      const actual = figure(n.image, t('cookie.plate', { n: n.number }) + ' · ' + t('cookie.' + n.part));
      if (!n.hit) {
        const stamp = document.createElement('strong');
        stamp.textContent = t('cookie.extra');
        actual.append(stamp);
      }
      pair.append(figure(samples[n.brief], t('cookie.request')), actual);
      row.append(pair);
    }
    const actions = document.createElement('footer');
    const key = peek
      ? 'back'
      : f.firstPhoto
        ? 'second'
        : f.won
          ? f.wave === 2
            ? 'planNext'
            : 'ask'
          : f.wave === 3
            ? 'adjust'
            : f.wave === 2
              ? 'rewind'
              : 'retake';
    const go = button('cookie.' + key, () => {
      close();
      if (!peek) {
        f.dismiss();
        if (f.mode === 'second' && roll.length === 2) {
          const gold = roll.find((n) => n.hit && n.brief === 'gold')!;
          reset();
          restore([{ ...gold, number: 1 }]);
        } else if (!f.exposures) reset();
        on.change();
      }
    });
    actions.append(go);
    if (!peek && f.wave === 1 && roll.length === 1 && !f.firstPhoto) {
      actions.append(
        button('cookie.spare', () => {
          close();
          f.keepShooting();
          on.change();
        })
      );
    }
    actions.append(button('scenes', showScenes));
    cover.append(line, title, row, actions);
    go.focus({ preventScroll: true });
  };
  function savePins() {
    try {
      localStorage.setItem(paperKey, JSON.stringify({ owner, items: scraps }));
    } catch {
      // The print remains on this puppet when disk space runs out.
    }
  }
  function showPin(part: Part) {
    const item = scraps.find((s) => s.part === part);
    if (!item) return;
    const page = sheet('cookie-note');
    pinOpen = true;
    const footer = document.createElement('footer');
    footer.append(
      button('cookie.back', close),
      button('cookie.unpin', () => {
        scraps.splice(scraps.indexOf(item), 1);
        pins.get(part)?.remove();
        pins.delete(part);
        savePins();
        close();
      })
    );
    page.append(figure(item.image, t('cookie.question') + ' ' + t('cookie.' + part) + '…'), footer);
  }
  mask.addEventListener('pointerdown', (e) => {
    if (e.target === mask && pinOpen) close();
  });
  async function note(part: Part) {
    const f = get();
    if (f.frozen || !f.play) return;
    const current = batch;
    f.choose(part);
    f.frozen = true;
    const image = await frame(stage, set);
    if (f !== get() || current !== batch) return;
    f.frozen = false;
    const i = scraps.findIndex((p) => p.part === part);
    const item = { part, image: jpeg(image) };
    if (i < 0) scraps.push(item);
    else scraps[i] = item;
    savePins();
    on.pin(part);
    f.sound('click');
  }
  function tick(f: Film) {
    if (f.mode === 'page' && mask.hidden) issue();
  }
  return {
    begin(run: number) {
      reset();
      pins.forEach((p) => p.remove());
      pins.clear();
      owner = run;
      scraps = notes(run);
    },
    reset,
    restore,
    tick,
    locate,
    print,
    note,
    peek: () => issue(true),
    get count() {
      return roll.length;
    },
    get photos() {
      return roll.slice();
    },
    get notes() {
      return scraps.slice();
    },
    get open() {
      return !mask.hidden;
    },
    closePin() {
      if (pinOpen) close();
    },
  };
}
