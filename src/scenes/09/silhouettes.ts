import { say, type Blooper } from './copy';
import type { Level } from './model';

const flower = 'M49 28C34 22 24 37 44 40V52H50V38C76 43 70 27 53 28V19C70 29 71 5 56 10C52 0 40 5 44 13C27 8 31 27 45 19Z';
const breeze = 'M4 10H25V14H4ZM10 20H32V24H10ZM1 30H27V34H1Z';
const splash = 'M28 5Q10 24 28 28Q46 24 28 5ZM9 47Q35 37 64 45L81 42Q95 51 62 51L14 54Z';
const lamp = 'M26 13L50 6L55 15L71 11L78 31L59 34L45 42L30 31ZM36 27V49H23V54H53V49H42V26Z';
const clues: Record<Blooper, [Level, string, string, string]> = {
  loose: [
    1,
    '海绵',
    'Sponge',
    'M18 15L71 7Q80 6 82 14L85 38Q85 45 78 46L24 53Q16 53 15 45L12 24Q11 16 18 15ZM24 24h7v7h-7ZM49 29h10v10h-10ZM68 15h6v6h-6ZM27 39h7v7h-7Z',
  ],
  sealed: [1, '吸盘', 'Cup', 'M41 4H55V17Q67 19 62 28Q65 40 83 43V50H12V43Q29 40 33 28Q29 19 41 17Z'],
  floppy: [2, '一截软管', 'Bend', 'M19 51Q13 5 45 4Q84 7 76 42L63 41Q66 15 46 16Q29 17 32 51Z'],
  blocked: [2, '柱子', 'Pole', 'M31 5H65V14H57V19H63V26H57V39H64V46H57V50H65V56H31V50H39V46H32V39H39V26H32V19H39V14H31Z'],
  shiny: [3, '扇子', 'Fan', 'M46 44L9 17Q30 0 50 15Q72 0 91 17L54 44V53H46Z'],
  counterfeit: [
    3,
    '假叶片',
    'Fake leaves',
    'M46 36Q8 42 4 11Q43 5 49 27Q56 5 95 11Q89 42 53 36V48H46ZM14 17L37 32L26 18ZM84 17L66 32L73 17Z',
  ],
  toppled: [4, '很高', 'Height', breeze + 'M46 54L50 13H55L54 54ZM31 13Q36 1 52 10Q65 0 75 11Q55 23 31 13Z'],
  sail: [4, '迎风', 'Sail', 'M5 16Q31 4 47 32Q62 3 95 16Q90 38 51 34V53H43V34Q9 42 5 16Z'],
  covered: [5, '棚子', 'Awning', 'M9 6H90V17L82 23L74 17L66 23L58 17L50 23L42 17L34 23L26 17L18 23L9 17ZM18 27H82V53H18Z'],
  buckled: [6, '风中的身子', 'Bent in wind', breeze + 'M41 54Q46 7 75 18V23Q53 18 50 54ZM66 12Q85 1 91 15L87 26L70 26Z'],
  stranded: [
    6,
    '裂纹',
    'Cracks',
    'M9 6H88V13H60L50 27L61 33L44 55L49 36L36 29L47 13H9ZM19 32Q4 53 19 54Q34 53 19 32ZM79 32Q64 53 79 54Q94 53 79 32Z',
  ],
  slip: [7, '水洼', 'Puddle', splash],
  parched: [7, '垂头', 'Droop', 'M33 54Q27 5 59 17Q81 21 73 43H54Q49 26 62 26Q37 8 43 54ZM30 42Q3 45 7 28Q27 24 30 42Z'],
  dark: [7, '灯光', 'Light', lamp],
  gust: [7, '头发', 'Hair', breeze + flower],
};
export function silhouette(key: Blooper) {
  const [level, zh, en, shape] = clues[key];
  return {
    level,
    label: say(zh, en),
    art: '<svg aria-hidden="true" viewBox="0 0 100 60"><path fill-rule="evenodd" d="' + shape + '"/></svg>',
  };
}
