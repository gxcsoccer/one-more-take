import { t } from '../../i18n';
import { $ } from '../../kit/hud';
import { prints as photoProps } from '../../kit/props/icePrints';
import type { Stage } from '../../kit/stage';
import { flake, flame, guidance } from '../../kit/guidance';
import { total } from './layout';
import type { Focus, Set05 } from './set';
import { cleanPrint, type Save } from './progress';
import { cameraRoll, goldPrint } from './film';

export function camera(stage: Stage, world: Set05, audible: () => boolean, replay: (level: number) => void) {
  const paper = photoProps(stage, world.get);
  const hud = document.createElement('div');
  hud.id = 'ice-film';
  hud.innerHTML = `
  <div id="dots"></div>
  <div id="ice-notes" hidden><span></span><span></span></div>
  <button id="watch"></button>
  <div id="rewind" hidden><svg viewBox="0 0 60 36"><path fill="currentColor" d="M30 2v32L4 18ZM56 2v32L30 18Z"/></svg></div>
  <svg id="crown" viewBox="0 0 140 94" fill="#ffcb30" stroke="#fff5a5" stroke-width="3" stroke-linejoin="round">
    <path d="M24 70L9 23l34 19L70 8l27 34 34-19-15 47zM24 78h92v9H24z"/>
    <circle cx="70" cy="51" r="9" fill="#f85039"/><circle cx="8" cy="20" r="5"/><circle cx="70" cy="7" r="5"/><circle cx="132" cy="20" r="5"/>
  </svg>
  <div id="prints"></div>
  <p id="ice-glow"></p>
  <div id="ice-clean" hidden role="status"></div>
  <button id="ice-replay" hidden></button>
  <dialog id="ice-preview" aria-labelledby="ice-photo-title">
    <h2 id="ice-photo-title"></h2>
    <div class="ice-enlargement"></div>
    <button id="ice-cancel" autofocus></button><button id="ice-reshoot"></button>
  </dialog>
  <button id="redo" hidden><svg viewBox="0 0 64 64"><path d="M17 20a21 21 0 1 1-5 15M17 7v14h14"/></svg></button>
  <button id="next" hidden><span></span><svg viewBox="0 0 64 64"><path d="M9 32h44M35 13l19 19-19 19"/></svg></button>
  <button id="retry" hidden><svg viewBox="0 0 64 64"><path d="M17 20a21 21 0 1 1-5 15M17 7v14h14"/></svg></button>
  <button id="finish" hidden></button>
  <div id="flash"></div>`;
  $('hud').append(hud);
  const prints = $('prints');
  const roll = cameraRoll(hud);
  const cues = guidance(hud, audible);
  const reel: HTMLCanvasElement[][] = [];
  const shotTimes: number[] = [];
  const preview = $<HTMLDialogElement>('ice-preview');
  // Keep Escape and Enter inside the preview. A photograph is never
  // itself a decision to leave the album.
  preview.onkeydown = (event) => event.stopPropagation();
  $('ice-cancel').onclick = () => preview.close();
  function enlarge(n: number, s: Save) {
    $('ice-photo-title').textContent = t('ice.revisit', { n: n + 1 });
    $('ice-cancel').textContent = t('ice.back');
    $('ice-reshoot').textContent = t('ice.reshoot');
    // The small prints are cropped from the full table. For an
    // enlargement, photograph the same saved poses with a close lens.
    world.load(n, s.wins[n], null, s.original);
    world.dress(shotTimes[n] ?? 0.56, 0, { phase: 'photo', age: 0, released: world.board.gift !== undefined });
    const copies = closeUps();
    const holder = preview.querySelector('.ice-enlargement')!;
    holder.replaceChildren(...copies);
    if (s.stamped[n]) holder.append(goldPrint());
    $('ice-reshoot').onclick = () => {
      preview.close();
      replay(n);
    };
    preview.showModal();
  }

  function label(demo: boolean, back: boolean) {
    $('ice-notes').children[0].textContent = t('ice.play.swap');
    $('ice-notes').children[1].textContent = t('ice.play.pipe');
    $('watch').textContent = t(demo ? 'guide.skip' : 'guide.again');
    $('ice-glow').textContent = t('ice.glow');
    roll.invite.textContent = t('ice.inviteStamp');
    $('ice-replay').textContent = t('ice.reshoot');
    $('ice-clean').textContent = t('ice.clean');
    roll.camera.setAttribute('aria-label', t('ice.play.film'));
    hud.querySelectorAll('.ice-gold').forEach((stamp) => stamp.setAttribute('aria-label', t('ice.clean')));
    prints.querySelectorAll('.ice-idea strong').forEach((line, i) => (line.textContent = t('ice.play.idea' + i)));
    $('finish').textContent = t('ice.finish');
    $('next').classList.toggle('to-album', back);
    $('next').querySelector('span')!.textContent = back ? t('ice.back') : '';
    for (const key of ['redo', 'retry', 'next'])
      $(key).setAttribute('aria-label', t(key === 'next' && back ? 'ice.photos' : 'ice.' + key));
    prints
      .querySelectorAll('button')
      .forEach((button, i) => button.setAttribute('aria-label', t('ice.revisit', { n: i + 1 })));
    prints.querySelectorAll('.guide-need').forEach((icon) => {
      icon.setAttribute('aria-label', t(icon.classList.contains('hot') ? 'guide.warm' : 'guide.cold'));
    });
  }
  function reset(s: Save, ignite = false) {
    roll.load(s, ignite);
    $('ice-replay').hidden = $('ice-clean').hidden = true;
    preview.close();
    paper.hide();
    hud.classList.remove('ending', 'developed', 'celebrating');
    hud.querySelector('.ice-confetti')?.remove();
    hud.classList.toggle('two-trays', s.level >= 5);
    hud.classList.toggle('three-prints', world.actors.length === 3);
    hud.classList.toggle('exposed', s.phase === 'photo');
    prints.replaceChildren();
    $('ice-notes').hidden = true;
    $('dots').innerHTML = Array.from(
      { length: total },
      (_, i) => '<i class="' + (s.wins[i] ? 'on ' : '') + (i === s.level ? 'now' : '') + '"></i>'
    ).join('');
    $('retry').hidden = $('redo').hidden = $('finish').hidden = true;
    $('next').hidden = !s.wins[s.level] || s.phase === 'burn' || s.phase === 'reward';
    cues.clear();
  }

  function capture(actors: Focus[]) {
    const shots: HTMLCanvasElement[] = [];
    void stage.nextFrame((canvas) => {
      for (const { x, y, z, radius } of actors) {
        const p = stage.toClient(x, y, z);
        const w = Math.min(
          canvas.width,
          canvas.height,
          (2 * canvas.width * (stage.toClient(x + radius, y, z).x - p.x)) / innerWidth
        );
        const x0 = Math.min(canvas.width - w, Math.max(0, (p.x / innerWidth) * canvas.width - w / 2));
        const y0 = Math.min(canvas.height - w, Math.max(0, (p.y / innerHeight) * canvas.height - w / 2));
        const frame = document.createElement('canvas');
        frame.width = frame.height = 348;
        frame.getContext('2d')!.drawImage(canvas, x0, y0, w, w, 0, 0, 348, 348);
        shots.push(frame);
      }
    });
    // The callback runs in render, before WebGL discards the drawing buffer.
    world.badges(false);
    try {
      stage.render(0);
    } finally {
      world.badges(true);
    }
    return shots;
  }
  function closeUps() {
    const lens = stage.camera;
    const { fullWidth, fullHeight, offsetX, offsetY, width, height } = lens.view!;
    const targets = world.actors.map(({ x, y, z, radius }) => {
      const p = stage.toClient(x, y, z);
      const zoom = (2 * (stage.toClient(x + radius, y, z).x - p.x)) / innerHeight;
      return { p, zoom };
    });
    world.badges(false);
    try {
      return targets.map(({ p, zoom }) => {
        lens.setViewOffset(
          fullWidth,
          fullHeight,
          offsetX + (p.x / innerWidth - zoom / 2) * width,
          offsetY + (p.y / innerHeight - zoom / 2) * height,
          width * zoom,
          height * zoom
        );
        const frame = document.createElement('canvas');
        void stage.nextFrame((canvas) => {
          const size = Math.min(canvas.width, canvas.height);
          frame.width = frame.height = Math.min(852, size);
          const ctx = frame.getContext('2d')!;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(
            canvas,
            (canvas.width - size) / 2,
            (canvas.height - size) / 2,
            size,
            size,
            0,
            0,
            frame.width,
            frame.height
          );
        });
        stage.render(0);
        return frame;
      });
    } finally {
      lens.setViewOffset(fullWidth, fullHeight, offsetX, offsetY, width, height);
      world.badges(true);
      stage.render(0);
    }
  }
  function photo(
    s: Save,
    actors: Focus[],
    right: (boolean | undefined)[],
    flash: boolean,
    firstGold: boolean,
    time: number
  ) {
    const won = right.every(Boolean);
    if (flash) $('flash').animate([{ opacity: 1 }, { opacity: 0.71, offset: 0.13 }, { opacity: 0 }], { duration: 410 });
    if (!won) $('retry').hidden = false;
    else {
      hud.classList.add('developed');
      $('next').hidden = false;
      $('redo').hidden = s.wins.length === total;
    }
    const gold = won && cleanPrint(s) && s.stamped[s.level];
    if (won && s.level === total - 1) $('next').hidden = true;
    $('ice-replay').onclick = () => replay(s.level);
    $('ice-clean').hidden = !firstGold;
    const shots = capture(actors);
    roll.develop(shots, right);
    for (const [i, frame] of shots.entries()) {
      const card = document.createElement('figure');
      card.className = right[i] === undefined ? 'waiting' : right[i] ? 'safe' : 'miss';
      if (right[i] !== undefined)
        card.innerHTML =
          '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29"/><path d="' +
          (right[i] ? 'M17 32l10 10 20-22' : 'M21 21l22 22M43 21L21 43') +
          '"/></svg>';
      const warm = actors[i].thaw;
      const badge = cues.badge(warm ? flame : flake);
      badge.classList.toggle('hot', warm);
      card.prepend(frame);
      card.append(badge);
      if (gold && i === 0) card.append(goldPrint());
      prints.append(card);
      paper.develop(i, frame, right[i], card);
    }
    if (won && (!s.stamped[s.level] || gold)) {
      reel[s.level] = shots;
      shotTimes[s.level] = time;
    }
  }
  function curtainCall() {
    hud.classList.add('celebrating');
    cues.cast([]);
    cues.clear();
    cues.say('ice.play.finale', true);
    const confetti = document.createElement('div');
    confetti.className = 'ice-confetti';
    confetti.setAttribute('aria-hidden', 'true');
    const colors = ['#ffd05c', '#ff7062', '#adf6f4', '#fffaab', '#55cfc2'];
    for (let i = 0; i < 60; i++) {
      const piece = document.createElement('i');
      piece.style.left = ((i * 47) % 101) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--sway', ((i * 31) % 25) - 12 + 'vw');
      piece.style.animationDuration = 2.1 + ((i * 13) % 23) * 0.06 + 's';
      piece.style.animationDelay = ((i * 17) % 47) * 0.039 + 's';
      confetti.append(piece);
    }
    hud.append(confetti);
  }
  function album(s: Save) {
    reset(s);
    cues.say('');
    hud.classList.add('ending');
    $('next').hidden = true;
    const pages = [0, 1, 2].map((n) => {
      const row = document.createElement('section');
      row.className = 'ice-idea';
      const line = document.createElement('strong');
      line.textContent = t('ice.play.idea' + n);
      row.append(line);
      prints.append(row);
      return row;
    });
    for (const [i, materials] of s.wins.entries()) {
      if (!reel[i]) {
        world.load(i, materials, null, s.original);
        world.dress(0.56, 0, { phase: 'photo', age: 0, released: world.board.gift !== undefined });
        reel[i] = capture(world.actors);
      }
      const pair = document.createElement('button');
      pair.className = 'ice-print';
      pair.style.animationDelay = i * 0.072 + 's';
      const number = document.createElement('b');
      number.textContent = String(i + 1);
      pair.append(...reel[i], number);
      if (s.stamped[i]) pair.append(goldPrint());
      pair.onclick = () => enlarge(i, s);
      pages[i < 3 ? 0 : i < 5 ? 1 : 2].append(pair);
    }
    $('finish').hidden = false;
    label(false, true);
  }
  return {
    hud,
    fit: paper.fit,
    curtainCall,
    dismissPreview: () => preview.close(),
    cues,
    label,
    reset,
    photo,
    album,
    clear() {
      reel.length = 0;
      shotTimes.length = 0;
    },
  };
}
