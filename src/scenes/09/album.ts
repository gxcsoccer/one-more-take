import { $, card, showScenes } from '../../kit/hud';
import { t } from '../../i18n';
import { bloopers, diary, joke, say, title, type Blooper } from './copy';
import type { Note } from './care';
import type { Level } from './model';

export interface Clip {
  level: Level;
  url: string;
}
export function prints(
  photos: ReadonlyMap<Level, string>,
  reel: ReadonlyMap<Blooper, Clip>,
  signed: number[],
  journal: Note[],
  leave: (level?: Level) => void
) {
  const count = reel.size + ' / ' + bloopers.length;
  const name = say('吹飞集锦', 'Outtakes');
  function still(key: Blooper, clip: Clip) {
    const el = card(`<h1>${joke(key)}</h1>
      <img alt="" class="still">
      <footer>
      <button id="back">${name}</button>
      <button id="reshoot">${say('重拍', 'Reshoot')} · ${title(clip.level)}</button></footer>`);
    el.classList.add('storm-card');
    el.querySelector('img')!.src = clip.url;
    $('back').onclick = outtakes;
    $('reshoot').onclick = () => leave(clip.level);
  }
  function outtakes() {
    const el = card(`<h1>${name} · ${count}</h1>
      <p>${say('找到 ' + reel.size + ' 张，还有 ' + (bloopers.length - reel.size) + ' 张。', 'Found ' + reel.size + ' prints. ' + (bloopers.length - reel.size) + ' left.')}</p>
      <div class="proofs negatives"></div>
      <footer><button id="back">${say('回到剧照', 'Back to prints')}</button></footer>`);
    el.classList.add('storm-card');
    const roll = el.querySelector('.proofs')!;
    for (const key of bloopers) {
      const clip = reel.get(key);
      if (!clip) {
        const empty = document.createElement('div');
        empty.className = 'missing';
        empty.textContent = '?';
        roll.append(empty);
        continue;
      }
      const item = document.createElement('button');
      item.dataset.blooper = key;
      item.innerHTML = '<img alt=""><span>' + joke(key) + '</span>';
      item.querySelector('img')!.src = clip.url;
      item.onclick = () => still(key, clip);
      roll.append(item);
    }
    $('back').onclick = page;
  }
  function page() {
    const el = card(`<h1>${say('收工啦！', 'That’s a wrap!')}　★ ${signed.length} / 7</h1>
      <p>${say('替身是机器。真植物的根、茎、叶长在一起，不能拆下来换。', 'Our double is a machine. A living plant’s roots, stem and leaves grow together. Leave them attached.')}</p>
      <div id="prints" class="proofs"></div>
      <div class="diary">${journal.map(n => '<span>' + diary(n) + '</span>').join('')}</div>
      <p>${say('点剧照重拍，补星星，也能拍到新花絮。', 'Tap a print to reshoot, earn a star or find a new outtake.')}</p>
      <footer><button id="reel">${name}　${count}</button><button id="restart-all">${say('再玩一次', 'Play again')}</button><button id="lot">${t('scenes')}</button></footer>`);
    el.classList.add('storm-card');
    for (const [n, url] of photos) {
      const print = document.createElement('button');
      print.dataset.level = String(n);
      print.innerHTML = '<b>' + n + (signed.includes(n) ? ' ★' : '') + '</b><img alt=""><span>' + title(n) + '</span>';
      print.querySelector('img')!.src = url;
      print.onclick = () => leave(n);
      $('prints').append(print);
    }
    $('reel').onclick = outtakes;
    $('restart-all').onclick = () => leave();
    $('lot').onclick = showScenes;
  }
  page();
}
