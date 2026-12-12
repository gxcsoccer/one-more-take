import { heightOf, type Act } from './acts';

const line = (en: string, zh: string) => ({ en, zh });

/** The reporter describes what just happened. Heights come from the same
 * shadow mask as the ruler. Never substitute a measurement from another take. */
export function observation(id: string, choice: number, act: Act) {
  if (choice === 0) return;
  const h = act.actual, mark = act.compare;
  const brighter = () => line(`Brighter, still ${h} cm tall.`, `灯更亮了，影子还是 ${h} 厘米高。`);
  switch (id) {
    case 'L-size-lamp':
      if (act.to.power > act.from.power) return brighter();
      return act.to.duckZ < act.from.duckZ
        ? line(`Nearer the wall, just ${h} cm tall.`, `鸭子靠近墙，影子缩到了 ${h} 厘米。`)
        : line(`Lamp further away, only ${h} cm tall.`, `灯移远了，影子缩到了 ${h} 厘米。`);
    case 'L-table':
      return line(`Your mark was ${mark} cm. We measured ${h} cm.`, `你猜 ${mark} 厘米，实测 ${h} 厘米。`);
    case 'L-fair':
      if (act.to.size !== act.from.size)
        return line(`${mark} to ${h} cm. Both size and gap changed.`, `${mark} 变成 ${h} 厘米。大小和距离都变了。`);
      if (act.to.lampZ === act.from.lampZ) {
        const gap = act.to.lampZ - act.to.duckZ;
        return line(`Wall moved. The lamp gap stayed at ${gap} cm.`, `墙动了，灯到鸭子仍是 ${gap} 厘米。`);
      }
      return line(`${mark} to ${h} cm. Three things moved. Which mattered?`, `${mark} 变成 ${h} 厘米。三样都动了，是哪样起作用？`);
    case 'L-brighter': return brighter();
    case 'L-object-screen': {
      // The dotted prediction can differ from the starting shadow.
      const before = heightOf(act.from);
      return choice === 3
        ? line(`Still upright and now ${h} cm tall.`, `影子还正着呢，现在高 ${h} 厘米。`)
        : line(`The shadow shrank from ${before} to ${h} cm.`, `影子从 ${before} 厘米缩到了 ${h} 厘米。`);
    }
    case 'L-position':
      if (!act.to.power) return line('Lamp off. The cat is still in the dark.', '灯关了，猫还在暗处。');
      return act.to.pale
        ? line('A paler duck still blocks the light.', '鸭子颜色浅了，还是挡光。')
        : line('A bigger duck still shades the cat.', '鸭子变大了，猫还在影子里。');
    case 'L-see':
      if (choice === 1) return line('Lamp off. The duck gives out no light.', '灯一关，鸭子自己不会发光。');
      if (choice === 2) return line('The duck stays dark. Eyes give out no light.', '眼睛睁着，鸭子还是暗的。眼睛不会发光。');
      return line('Block the beam and the duck goes dark.', '挡住灯光，鸭子就暗了。');
    case 'L-source':
      return [
        line('The Moon needs sunlight to shine.', '月亮要靠反射太阳光才会亮。'),
        line('Lamp off. The shiny key stops shining.', '灯一关，发条钥匙就不亮了。'),
        line('Lamp off. The mirror goes dark too.', '灯一关，镜子也暗了。'),
      ][choice - 1];
    case 'L-why-shadow':
      if (choice === 1) return line('The ray stops at the duck. It never bends.', '光被鸭子挡住了，没有绕过去。');
      if (choice === 2) return line('Lamp off. The shadow disappears too.', '灯一关，影子也没了。');
      return line('Light bounces off the wall beside the shadow.', '影子旁边的墙还在反射光。');
    default: throw new Error('Unknown observation ' + id);
  }
}
