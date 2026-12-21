import type { Stage } from '../../kit/stage';
import { t } from '../../i18n';
import { $, showScenes } from '../../kit/hud';
import type { Film, Exposure, Brief } from './film';
import { validPhoto } from './progress';
import { sample, compareBites } from './sample';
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
function frame(stage: Stage, set: SetProps, outtake = false) {
  return stage.nextFrame((canvas) => {
    const { glass: mid, radius: r, eye, hat } = set.points();
    const box = canvas.getBoundingClientRect();
    const scale = canvas.width / box.width;
    // The press photographer's little outtake is a separate wide crop of
    // the actual wind and flying hat. Never overwrite the exposure.
    const half = r * 1.038;
    const left = outtake ? hat.x - 0.5 * r : mid.x - half;
    const top = outtake ? Math.min(hat.y, eye.y) - 0.42 * r : mid.y - half;
    const width = outtake ? eye.x + 0.64 * r - left : half * 2;
    const height = outtake ? width * 0.57 : half * 2;
    const paper = document.createElement('canvas');
    paper.width = 448;
    paper.height = outtake ? 255 : 448;
    const c = paper.getContext('2d')!;
    c.fillStyle = cyan;
    c.fillRect(0, 0, paper.width, paper.height);
    c.drawImage(
      canvas,
      (left - box.left) * scale,
      (top - box.top) * scale,
      width * scale,
      height * scale,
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
  on: { cover(open: boolean): void; change(): void; print(p: Print): void; pin(p: Part): void }
) {
  const mask = document.createElement('div');
  mask.hidden = true;
  mask.className = 'cookie-room';
  mask.role = 'dialog';
  mask.setAttribute('aria-modal', 'true');
  document.body.appendChild(mask);
  let owner: number;
  let scraps: Check[] = [];
  let testPrint: Check | undefined;
  let gag: HTMLCanvasElement | undefined;
  let shootingGag = false;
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
  let refresh: (() => void) | undefined;
  const sheet = (cls: string, redraw: () => void) => {
    refresh = redraw;
    const page = document.createElement('section');
    page.className = cls;
    const language = document.createElement('button');
    language.type = 'button';
    language.className = 'cookie-language';
    language.textContent = $('btn-lang').textContent;
    language.onclick = () => $('btn-lang').click();
    page.append(language);
    mask.replaceChildren(page);
    mask.hidden = false;
    on.cover(true);
    return page;
  };
  function redraw() {
    if (!refresh || mask.hidden) return;
    // Reuse the current negative and callbacks without another exposure.
    const position = mask.querySelector('section')?.scrollTop ?? 0;
    const active = [...mask.querySelectorAll('button')].findIndex((b) => b === document.activeElement);
    refresh();
    const page = mask.querySelector('section')!;
    page.style.animation = 'none';
    page.scrollTop = position;
    page.querySelectorAll('button')[active]?.focus({ preventScroll: true });
  }
  function close() {
    refresh = undefined;
    mask.hidden = true;
    on.cover(false);
    pinOpen = false;
    mask.replaceChildren();
  }
  function reset() {
    roll.length = 0;
    testPrint = undefined;
    gag = undefined;
    shootingGag = false;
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
        if (current === batch) set.camera.develop(image, item.slot ?? item.number - 1, item.hit);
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
    set.camera.develop(image, exposure.slot ?? exposure.number - 1, exposure.hit);
    const negative = { ...exposure, image: jpeg(image) };
    roll.push(negative);
    f.develop();
    on.print(negative);
  };
  const issue = (peek = false) => {
    if (!roll.length) return;
    const f = get();
    const cover = sheet('cookie-cover', () => issue(peek));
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
      const actual = figure(
        n.image,
        t('cookie.plate', { n: n.slot === undefined ? n.number : n.slot + 1 }) + ' · ' + t('cookie.' + n.part)
      );
      if (!n.hit) {
        const stamp = document.createElement('strong');
        stamp.textContent = t('cookie.extra');
        actual.append(stamp);
      }
      if (f.wave === 3 && !n.hit) actual.classList.add('cookie-tilt');
      const target = figure(samples[n.brief], t(n.brief === 'water' ? 'cookie.bookWater' : 'cookie.request'));
      if (n.hit && n.brief === 'gold' && f.wave < 3 && f.food.small) {
        target.append(compareBites(f.food.small.total));
      }
      pair.append(target, actual);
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
        if (f.wave === 2 && roll.length === 2) {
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
    if (f.waste && gag) cover.append(gag);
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
    const page = sheet('cookie-note', () => showPin(part));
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
    const header = document.createElement('h2');
    header.textContent = t('cookie.bookNote');
    page.append(header, figure(item.image, t('cookie.question') + ' ' + t('cookie.' + part) + '…'), footer);
  }
  mask.addEventListener('pointerdown', (e) => {
    if (e.target === mask && pinOpen) close();
  });
  function pin(item: Check) {
    const i = scraps.findIndex((s) => s.part === item.part);
    const first = scraps.length === 0;
    if (i < 0) scraps.push(item);
    else scraps[i] = item;
    savePins();
    on.pin(item.part);
    get().sound('paper');
    if (first) showPin(item.part);
  }
  function showNote(item: Check, question: boolean) {
    const page = sheet('cookie-note', () => showNote(item, question));
    pinOpen = true;
    const title = document.createElement('h2');
    title.textContent = t(question ? 'cookie.bookNote' : 'cookie.practice');
    const footer = document.createElement('footer');
    footer.append(button('cookie.back', close));
    if (question)
      footer.append(
        button('cookie.pin', () => {
          close();
          pin(item);
        })
      );
    page.append(title, figure(item.image, t('cookie.' + item.part)), footer);
  }
  async function study(part: Part) {
    const f = get(),
      current = batch;
    if (f.frozen || !f.play) return;
    f.choose(part);
    f.frozen = true;
    const image = await frame(stage, set);
    if (f !== get() || current !== batch) return;
    f.frozen = false;
    return { part, image: jpeg(image), canvas: image };
  }
  async function note(part: Part, preview = false) {
    const sample = await study(part);
    if (!sample) return;
    const item = { part, image: sample.image };
    const f = get();
    f.duck = f.time;
    f.sound('quack');
    if (preview) showNote(item, true);
    else pin(item);
  }
  // Don't manufacture a photograph when the child checks an empty
  // rehearsal strip. A real test print can be reopened until the clap.
  async function practice(open = false) {
    const f = get();
    if (!f.bench) return;
    if (open && !testPrint) return f.pointOut();
    if (!open) {
      const sample = await study(f.lens);
      if (!sample) return;
      testPrint = { part: sample.part, image: sample.image };
      f.toyFlash();
      f.tap('film');
      set.camera.develop(sample.canvas, 0, true);
    }
    if (open && testPrint) showNote(testPrint, false);
  }
  function tick(f: Film) {
    if (f.mode === 'flash' && f.waste && f.age >= 3.95 && !shootingGag) {
      shootingGag = true;
      const current = batch;
      void frame(stage, set, true).then((still) => {
        if (f !== get() || current !== batch) return;
        still.className = 'cookie-gag';
        still.setAttribute('aria-hidden', 'true');
        gag = still;
      });
    }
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
    redraw,
    restore,
    tick,
    locate,
    print,
    note,
    practice,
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
