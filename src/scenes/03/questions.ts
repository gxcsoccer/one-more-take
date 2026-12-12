import type { Question } from '../../kit/quiz';
import type { Profile } from '../../sim/projection';
import { actorFrame } from './blocking';
import { initial, locked, project, type Material, type Rig } from './rules';
import type { Frame } from './set';

export const rounds = ['mask', 'lamp', 'screen'];
type Move = Question['why'] & { to: Frame; observation: Question['why'] };
export interface Experiment extends Question { from: Frame; options: Move[] }
const text = (en: string, zh: string) => ({ en, zh });
const test = (en: string, zh: string, to: Frame, seen = '', saw = ''): Move =>
  ({ en, zh, to, observation: text(seen, saw) });

function mask(hide: boolean): Experiment {
  const frame = (mask: Material, dz = 0): Frame => ({ rig: { ...locked, trolley: locked.trolley + dz }, actor: 'bear', mask });
  const gauze = test('Fit the gauze.', '装上薄纱。', frame('gauze'),
    'Both eyes are dim, but you can still see them.', '两只眼睛暗了些，还能看见。');
  const card = test('Fit the thick card.', '装上厚纸板。', frame('card'),
    'The eyes have disappeared in a dark shadow.', '两只眼睛都藏进了深色的影子里。');
  return {
    id: hide ? 'L-mask-hide' : 'L-mask-dim', round: 'mask', objectives: ['L02'], from: frame('clear'),
    ask: hide ? text('Which mask will block the light from the lamp completely and hide both eyes?',
      '哪种眼罩可以完全挡住灯光，把两只眼睛都藏起来？')
      : text('Which mask casts a faint shadow that still lets us see both eyes?',
        '想要一层浅浅的影子，还要能看见两只眼睛，该用哪种眼罩？'),
    caption: hide ? text('Card blocks the light', '厚纸板挡住了光') : text('Gauze dims the eyes', '薄纱让一部分光通过'),
    options: [hide ? card : gauze,
      test('Fit the clear film.', '装上透明片。', frame('clear'), 'Clear film lets most light through. The eyes stay bright.', '透明片让大部分光通过，眼睛依然明亮。'),
      hide ? gauze : card,
      test('Move the clear film nearer the lamp.', '把透明片推近灯。', frame('clear', -1.29),
        'Even near the lamp, the film lets most light through.', '即使靠近灯，透明片也让大部分光通过。')],
    why: hide ? text('Light travels in straight lines. Thick card lets none through. Its dark shadow hides the eyes.',
      '光沿直线传播。厚纸板不让光通过，眼睛就藏进了深色的影子里。')
      : text('Clear film lets most light through. Gauze lets some through, so its shadow is fainter than the shadow of thick card, which lets none through.',
        '透明片让大部分光通过，薄纱让一部分光通过，厚纸板不让光通过。所以薄纱的影子比厚纸板的浅。'),
  };
}

function lamp(grow: boolean): Experiment {
  const from = initial(2);
  const frame = (lamp: number, power = 1) => ({ ...actorFrame(2, 0, 0, { ...from, lamp }), power });
  const near = test('Bring the lamp closer to the crescent.', '把灯推近月牙。', frame(2.27),
    'The tips spread further apart.', '胡子的两个尖离得更远了。');
  const far = test('Move the lamp away from the crescent.', '把灯拉离月牙。', frame(-2.8),
    'The tips moved closer together.', '胡子的两个尖靠近了。');
  return {
    id: grow ? 'L-lamp-wide' : 'L-lamp-narrow', round: 'lamp', objectives: ['L03', 'L04'], from: frame(0),
    ask: grow ? text('The crescent and screen stay still. How can you give the bear a wider moustache?',
      '月牙和幕都不动。怎样让小熊的胡子变宽？')
      : text('The moustache covers both cheeks. Keep the crescent and screen still. How can you make it narrower?',
        '胡子盖住了小熊的脸颊。月牙和幕都不动，怎样让胡子变窄？'),
    caption: grow ? text('Near lamp, wider', '灯靠近，影子变宽') : text('Far lamp, narrower', '灯远离，影子变窄'),
    options: [grow ? near : far, grow ? far : near,
      test('Turn up the lamp.', '把灯调亮。', frame(0, 1.73),
        'The face got brighter. The tips stayed in place.', '脸亮了些，胡子尖还在原处。'),
      test('Turn down the lamp.', '把灯调暗。', frame(0, .38),
        'The face got dimmer. The tips stayed in place.', '脸暗了些，胡子尖还在原处。')],
    why: text('With the screen and crescent fixed, a nearer lamp makes a wider shadow. Changing brightness alone leaves its width the same.',
      '幕和月牙不动时，灯越靠近月牙，影子越宽。只调明暗，宽度不变。'),
  };
}

function screen(shape: Profile, grow: boolean): Experiment {
  const start = initial(3);
  const frame = (change: Partial<Rig>) => actorFrame(3, 0, 0, { ...start, ...change });
  const wide = test('Pull the screen away from the crescent.', '把幕拉离月牙。', frame({ screen: 4.67 }),
    'The screen moved back. The horns grew wider.', '幕往后移，牛角变宽了。');
  const narrow = test('Bring the screen closer to the crescent.', '把幕推近月牙。', frame({ screen: -2.46 }),
    'With the screen nearer, the horns got narrower.', '幕靠近月牙后，牛角变窄了。');
  const width = (rig: Rig) => project(shape, rig).width.toFixed(1);
  const a = width(start), b = width((grow ? wide : narrow).to.rig);
  return {
    id: grow ? 'L-screen-back' : 'L-screen-front', round: 'screen', objectives: ['L04', 'I03'], from: frame({}),
    ask: text('The lamp and crescent stayed still.\nFirst shot · horns ' + a + ' cm wide\nSecond shot · horns ' + b + ' cm wide\nWhich change explains the second shot?',
      '灯和月牙都没动。\n第一张 · 牛角宽 ' + a + ' 厘米\n第二张 · 牛角宽 ' + b + ' 厘米\n哪个操作能解释这个变化？'),
    caption: grow ? text('Far screen, wider', '幕远离，牛角变宽') : text('Near screen, smaller', '幕靠近，牛角变窄'),
    options: [grow ? wide : narrow,
      test('Bring the lamp closer to the crescent.', '把灯推近月牙。', frame({ lamp: 1.82 }),
        'The horns grew, but in the two shots the lamp stayed still.', '角变宽了，可记录里的灯一直没动。'),
      test('Move the crescent towards the screen.', '把月牙推近幕。', frame({ trolley: start.trolley + 2.03 }),
        'The horns shrank, but the crescent moved too.', '牛角变窄了，月牙的位置也变了。'),
      grow ? narrow : wide],
    why: text('Light travels in straight lines past the two tips. Moving the screen further away spreads their shadows apart.',
      '光沿直线经过月牙两尖。幕离月牙越远，两尖的影子就离得越远。'),
  };
}

export const questions = (shape: Profile) => [mask(false), mask(true), lamp(true), lamp(false),
  screen(shape, true), screen(shape, false)];
