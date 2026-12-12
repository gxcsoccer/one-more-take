/**
 * All player-facing words. English is primary (the language of the Singapore
 * science classroom); Chinese is a full alternative. [[term]] marks a science
 * word the child can tap to see and hear it in the other language.
 */
export type Lang = 'en' | 'zh';

export const terms: Record<string, { en: string; zh: string; defEn: string; defZh: string }> = {
  'light source': { en: 'light source', zh: '光源', defEn: 'Something that gives out its own light, like this lamp.', defZh: '自己会发光的东西，比如这盏灯。' },
  shadow: { en: 'shadow', zh: '影子', defEn: 'The dark shape made when an object blocks light.', defZh: '物体挡住光时出现的暗影。' },
  reflect: { en: 'reflect', zh: '反射', defEn: 'To bounce light off. We see a thing when it reflects light into our eyes.', defZh: '把光弹回去。物体把光反射进我们的眼睛，我们才看得见它。' },
  distance: { en: 'distance', zh: '距离', defEn: 'How far apart two things are.', defZh: '两样东西之间有多远。' },
};

type Dict = Record<string, string>;

const en: Dict = {
  title: 'One More Take!',
  go: 'Let’s shoot',
  restart: 'Start over',
  scenes: 'Scenes',
  'monster.action': 'ACTION!',
  'wrap.h': 'That’s a wrap!',
  sound: 'Sound',
  press: 'Reporter {n} / 3',
  'press.rolling': 'Watch the set…',
  'press.retry': 'Try another answer',
  'press.photo': 'Photo {n} of 3',
  'press.paper': 'See the front page',
  'press.marks': 'First answers · 2 marks each',
  'press.masthead': 'The Studio Times',
  'press.edition': 'Tomorrow’s front page',
  'press.read': 'Read the paper',
  'press.back': 'Back to the wrap',
  'monster.headline': 'GIANT DUCK ON THE LOOSE!',
  'monster.press.height': '{n} cm',
  right: 'Correct!',
  wrong: 'Not quite.',
  next: 'Next',
  'lot.h': 'Pick a scene',
  'lot.done': 'Wrapped ✓',
  'monster.name': 'Shadow Monster',
  'monster.state': 'Try it',
  'monster.p': 'Slide the lamp along its track and move the duck sideways. Make its [[shadow]] scare the neighbour in the glowing window!',
  'monster.controls': 'W / S to move the lamp · ← / → to move the duck',
  'monster.big': 'Wave 1 · Monster!',
  'monster.big.sub': 'Bring the lamp closer to grow the shadow. Aim for the glowing window.',
  'monster.hush': 'Wave 2 · Shh!',
  'monster.hush.sub': 'Line the gold eye up with the yellow tape. Then watch out for sleepers.',
  'monster.cat': 'Wave 3 · The cat',
  'monster.cat.sub': 'Cover both glowing windows. Keep off the cat and the sleeper.',
  'monster.dark': 'Final wave · Dress rehearsal',
  'monster.dark.sub': 'One practice with the light on. Then aim in the dark and tap the board!',
  'monster.cap.start': 'Aim for the glow!',
  'monster.cap.big': 'Go big!',
  'monster.cap.hush': 'Cover the window!',
  'monster.cap.cat': 'Both windows!',
  'monster.cap.move': 'Move the lamp or duck',
  'monster.cap.blind': 'Aim for the tape · tap the board',
  'monster.cap.height': 'Make the monster this tall!',
  'monster.cap.dark': 'Cover the window!',
  pause: 'Pause',
  resume: 'Resume',
  'monster.eek': 'EEK!',
  'monster.woke': 'Waaah!',
  'monster.hiss': 'Hisss!',
  'monster.miss.closer': 'Taller · bring the lamp closer',
  'monster.miss.further': 'Shorter · pull the lamp back',
  'monster.miss.left': 'Slide the duck left',
  'monster.miss.right': 'Slide the duck right',
  'monster.wrap.p': 'The closer the [[light source]] is to the duck, the bigger its [[shadow]] on the wall.',
  'monster.wrap.quiet': 'Next star · wake no more than {n} neighbours.',
  'monster.wrap.aim': 'Next star · hit {n} of {total} in the dark on your first try.',
  'monster.wrap.scared': 'Targets hit',
  'monster.wrap.woke': 'Woken',
  'monster.wrap.blind': 'Dark hits / tries',
  'monster.wrap.time': 'Time',
  'monster.wrap.ask': 'Meet the reporters',
  'monster.again': 'Play again',
  'monster.continue': 'Continue · target {n} of {total}',
  'monster.review.last': 'See my last shoot',
  'monster.review': 'My takes and retakes',
  'monster.review.wave': 'Wave',
  'monster.review.time': 'Time',
  'monster.review.woke': 'Woken',
  'monster.review.compare': 'Prediction and result · cm',
  'monster.review.tries': 'Shot · try',
  'monster.review.take': '{n} · {a}',
  'monster.wrap.first': 'First tries',
  'monster.review.duck': 'Duck',
  'monster.review.lamp': 'Lamp gap',
  'monster.review.aim': 'Tape',
  'monster.review.eye': 'Eye height',
  'monster.review.glass': 'Glass covered',
  lot: 'All scenes',
};

const zh: Dict = {
  title: '再拍一条！',
  go: '开工',
  restart: '从头开始',
  scenes: '选场次',
  'monster.action': '开拍！',
  'wrap.h': '杀青！',
  sound: '声音',
  press: '记者 {n} / 3',
  'press.rolling': '看，片场动起来了……',
  'press.retry': '再选一次试试',
  'press.photo': '第 {n} 张照片，共 3 张',
  'press.paper': '看明天的头版',
  'press.marks': '首次作答 · 每题 2 分',
  'press.masthead': '片场日报',
  'press.edition': '明日头版',
  'press.read': '放大看头版',
  'press.back': '返回杀青页',
  'monster.headline': '巨鸭出没！小导演拍下真相',
  'monster.press.height': '{n} 厘米',
  right: '答对了！',
  wrong: '还差一点。',
  next: '继续',
  'lot.h': '选一场戏',
  'lot.done': '已杀青 ✓',
  'monster.name': '影子怪兽',
  'monster.state': '试玩',
  'monster.p': '沿轨道推拉灯，左右移动鸭子。用鸭子的[[shadow]]吓一吓亮窗里的邻居！',
  'monster.controls': 'W / S 推拉灯 · ← / → 移动鸭子',
  'monster.big': '第 1 波 · 怪兽来了！',
  'monster.big.sub': '灯靠近鸭子，影子就变大。对准亮着的窗！',
  'monster.hush': '第 2 波 · 嘘！',
  'monster.hush.sub': '让金眼睛对准黄条，遮住亮窗。接下来还有睡着的邻居！',
  'monster.cat': '第 3 波 · 猫',
  'monster.cat.sub': '同时遮住两扇亮窗，别碰黑猫和睡着的人。',
  'monster.dark': '最后一波 · 先排练',
  'monster.dark.sub': '先开灯排练一次。再摸黑摆好灯和鸭子，拍下场记板！',
  'monster.cap.start': '瞄准亮窗！',
  'monster.cap.big': '把影子放大！',
  'monster.cap.hush': '对准亮窗！',
  'monster.cap.cat': '同时遮住两扇窗！',
  'monster.cap.move': '挪动灯或鸭子',
  'monster.cap.blind': '对准黄条，拍下场记板',
  'monster.cap.height': '让金眼睛和黄条一样高！',
  'monster.cap.dark': '对准亮窗！',
  pause: '暂停',
  resume: '继续',
  'monster.eek': '哇啊！',
  'monster.woke': '呜哇——',
  'monster.hiss': '嘶——',
  'monster.miss.closer': '影子再高点，灯靠近鸭子',
  'monster.miss.further': '影子再矮点，灯远离鸭子',
  'monster.wrap.quiet': '再得一颗星，最多吵醒 {n} 次。',
  'monster.wrap.aim': '再得一颗星，关灯后 {total} 次里有 {n} 次一拍就中。',
  'monster.miss.left': '鸭子往左挪',
  'monster.miss.right': '鸭子往右挪',
  'monster.wrap.p': '[[light source]]离鸭子越近，墙上的[[shadow]]就越大。',
  'monster.wrap.scared': '完成的目标',
  'monster.wrap.woke': '吵醒的人和猫',
  'monster.wrap.blind': '关灯命中',
  'monster.wrap.time': '用时',
  'monster.wrap.ask': '去见记者',
  'monster.again': '再玩一次',
  'monster.continue': '继续拍 · 第 {n} / {total} 个目标',
  'monster.review.last': '看上次的拍摄记录',
  'monster.review': '查看每一波和重拍记录',
  'monster.review.wave': '波次',
  'monster.review.time': '用时',
  'monster.review.woke': '惊醒',
  'monster.review.compare': '预测与实拍 · 厘米',
  'monster.review.tries': '镜头 · 次数',
  'monster.review.take': '第 {n} 条 · {a} 次',
  'monster.wrap.first': '一次命中',
  'monster.review.duck': '鸭子偏移',
  'monster.review.lamp': '灯距',
  'monster.review.aim': '黄条范围',
  'monster.review.eye': '实际眼高',
  'monster.review.glass': '遮窗比例',
  lot: '全部场次',
};

const dicts: Record<Lang, Dict> = { en, zh };
export let lang: Lang = 'en';

export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
}

export function t(key: string, vars: Record<string, string | number> = {}): string {
  if (dicts[lang][key] == null) console.error(`Missing ${lang} translation for ${key}`);
  let s = dicts[lang][key] ?? en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Like t(), but returns HTML with tappable science terms. */
export function rich(key: string, vars: Record<string, string | number> = {}): string {
  return esc(t(key, vars)).replace(/\[\[(.+?)\]\]/g, (_, id: string) => {
    const term = terms[id];
    return term ? `<button class="term" data-term="${esc(id)}">${esc(term[lang])}</button>` : esc(id);
  });
}
