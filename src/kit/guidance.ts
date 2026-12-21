import './guidance.css';
import { lang, t } from '../i18n';

/** Active seconds for demonstrations and hints. Read directly from the
 * monotonic clock so a slow frame only delays the next paint. The film
 * calls progress() on a useful move and pause(true) for a menu or pause.
 * Visibility is independent, so returning to a paused tab keeps it paused. */
export function guidanceClock(
  now = () => performance.now(),
  page: EventTarget & { readonly hidden: boolean } = document
) {
  let start = now(), activeMs = 0, progressAt = 0;
  let paused = false, running = !page.hidden;
  const elapsed = () => running ? activeMs + (now() - start) : activeMs;
  function sync() {
    const active = !paused && !page.hidden;
    if (active === running) return;
    if (active) start = now();
    else activeMs = elapsed();
    running = active;
  }
  page.addEventListener('visibilitychange', sync);
  return {
    get time() { return elapsed() / 1000; },
    get idle() { return (elapsed() - progressAt) / 1000; },
    progress() { progressAt = elapsed(); },
    pause(on: boolean) { paused = on; sync(); },
    dispose() { page.removeEventListener('visibilitychange', sync); },
  };
}

type Point = { x: number; y: number };
export type Need = { icon: string; name: string; colour: string };
export const flake: Need = {
  name: 'guide.cold',
  colour: '#087ebd',
  icon: '<path d="M32 9v46M12 20l40 24M12 44l40-24M25 14l7 6 7-6M25 50l7-6 7 6M12 28l10-2-3-10M45 48l-3-10 10-2M12 36l10 2-3 10M45 16l-3 10 10 2" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>',
};
export const flame: Need = {
  name: 'guide.warm',
  colour: '#cc400f',
  icon: '<path fill="#ffec9a" d="M32 56C11 56 7 35 19 23q-1 8 5 9C20 19 36 17 31 6q18 10 13 26 5-3 4-11C60 39 50 56 32 56Z"/><path fill="#ff8330" d="M32 54q-13-5-3-16l5-9q12 18-2 25Z"/>',
};

const fingertip = `<svg viewBox="0 0 96 110" aria-hidden="true">
  <g stroke="#52321f" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#fff0c9" d="M34 82Q26 80 19 68L5 47C0 37 9 32 16 38L26 48 18 15C15 3 31 0 34 10L41 34C41 25 54 24 57 32Q65 23 73 34C85 31 87 43 89 53Q92 68 82 83L82 93 42 99Z"/>
    <path fill="#fffaf0" stroke="none" d="M26 15Q22 6 30 11L38 45Q48 31 56 40Q66 31 71 41L79 39Q83 41 83 56L58 70 29 70 10 44Q10 40 15 44L31 58Z"/>
    <path fill="none" d="M41 34L44 45M57 32L60 43M73 34L75 44"/>
    <path fill="#e5a234" d="M37 85L82 78Q88 77 90 84L91 91Q92 97 86 98L42 106Q36 106 35 101L33 92Q32 87 37 85Z"/>
    <path fill="none" stroke="#fff0ae" d="M41 91L82 84"/>
  </g></svg>`;

/** A scene owns its outcome. This layer just places the child's cues and
 * speaks the same short line that's visible on the set. */
export function guidance(parent: HTMLElement, audible: () => boolean) {
  const root = document.createElement('div');
  root.className = 'guide';
  root.innerHTML = `<button type="button" class="guide-line" aria-live="polite">
    <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 24h11l14-12v40L19 40H8z" fill="currentColor"/>
    <path d="M41 22q10 10 0 20m7-28q18 18 0 36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>
    <span></span></button><div class="guide-target" hidden></div><div class="guide-hand" hidden>${fingertip}</div>`;
  parent.appendChild(root);
  const [line, ring, hand] = [...root.children] as HTMLElement[];
  const badges: HTMLElement[] = [];
  const targets = [ring];
  let key = '',
    unlocked = false;
  let current: SpeechSynthesisUtterance | undefined;
  const failed = new Set<string>();
  const route = () => (lang === 'zh' ? 'zh-CN' : 'en-GB');
  function deviceVoice() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance || failed.has(lang)) return;
    const voices = window.speechSynthesis.getVoices().filter((v) => v.localService && v.lang.startsWith(lang));
    return voices.find((v) => v.lang.replace('_', '-') === route()) ?? voices[0];
  }
  function speaker() {
    const enabled = audible() && !!deviceVoice();
    line.classList.toggle('silent', !enabled);
    line.toggleAttribute('disabled', !enabled);
    return enabled;
  }
  function quiet() {
    if (!current) return;
    current = undefined;
    window.speechSynthesis?.cancel();
  }
  function read(text: string) {
    quiet();
    const voice = deviceVoice();
    if (!voice || !text || !audible() || !unlocked) return;
    const message = new SpeechSynthesisUtterance(text);
    const language = lang;
    message.voice = voice;
    message.lang = voice.lang;
    message.rate = 0.94;
    message.pitch = 1.13;
    message.onend = () => {
      if (message === current) current = undefined;
    };
    message.onerror = () => {
      if (message !== current) return;
      current = undefined;
      failed.add(language);
      speaker();
    };
    current = message;
    try {
      window.speechSynthesis.speak(message);
    } catch {
      current = undefined;
      failed.add(language);
      speaker();
    }
  }
  function speak() {
    read(key ? t(key) : '');
  }
  window.speechSynthesis?.addEventListener('voiceschanged', () => {
    if (speaker() && unlocked && key && !current && !parent.hidden) speak();
  });
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    speak();
  }
  line.onclick = () => {
    unlocked = true;
    speak();
  };
  function say(next: string, result = false) {
    const words = next && t(next);
    const changed = key !== next || line.textContent?.trim() !== words;
    key = next;
    line.hidden = !next;
    line.classList.toggle('explain', result);
    if (!changed) return;
    speaker();
    line.querySelector('span')!.textContent = words;
    line.setAttribute('aria-label', words);
    speak();
  }
  const at = (node: HTMLElement, p: Point) => {
    node.style.left = p.x + 'px';
    node.style.top = p.y + 'px';
  };
  function clear() {
    for (const target of targets) target.hidden = true;
    hand.hidden = true;
  }
  function ping(p: Point) {
    const wave = document.createElement('i');
    wave.className = 'guide-ping';
    at(wave, p);
    root.append(wave);
    wave.addEventListener('animationend', () => wave.remove(), { once: true });
    setTimeout(() => wave.remove(), 620);
  }
  function mark(p: Point, shape: 'spoon' | 'pipe' | 'friend', index = 0) {
    if (!targets[index]) {
      const extra = document.createElement('div');
      targets[index] = extra;
      root.insertBefore(extra, hand);
    }
    const target = targets[index];
    target.hidden = false;
    target.className = 'guide-target cause ' + shape;
    target.style.opacity = '1';
    at(target, p);
  }
  function point(from: Point, to = from, fraction = 0, alpha = 1) {
    ring.className = 'guide-target';
    ring.hidden = hand.hidden = false;
    hand.style.opacity = ring.style.opacity = String(alpha);
    at(ring, from);
    at(hand, { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction });
  }
  function badge(need: Need, tap?: () => void) {
    const mark = document.createElement(tap ? 'button' : 'span');
    mark.className = 'guide-need';
    mark.style.setProperty('--need', need.colour);
    if (tap) mark.onclick = tap;
    else mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', t(need.name));
    mark.innerHTML = '<svg viewBox="0 0 64 64">' + need.icon + '</svg>';
    return mark;
  }
  function cast(needs: Need[], tap?: (i: number) => void, modelled?: (i: number) => boolean) {
    for (const item of badges) item.remove();
    badges.length = 0;
    for (const [i, need] of needs.entries()) {
      const element = badge(need, tap ? () => tap(i) : undefined);
      if (modelled?.(i)) element.classList.add('on-set');
      badges.push(element);
      root.appendChild(element);
    }
  }
  function anchor(i: number, pos: Point & { diameter?: number }) {
    const mark = badges[i];
    at(mark, pos);
    if (pos.diameter && mark.classList.contains('on-set')) mark.style.width = pos.diameter + 'px';
  }
  /** A keyboard player can see which prop the next key will select.
   * Keep labels out of touch play and photographs. */
  function keys(labels: { key: string; at: Point }[]) {
    root.querySelectorAll('.guide-key').forEach((el) => el.remove());
    for (const label of labels) {
      const el = document.createElement('kbd');
      el.className = 'guide-key';
      el.textContent = label.key;
      at(el, label.at);
      root.append(el);
    }
  }
  return { root, clear, point, ping, mark, say, speak, speaker, read, quiet, unlock, cast, badge, anchor, keys };
}
