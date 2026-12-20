import {post, type Frame} from '../../sim/light/optics';
import type { Level, Task } from '../../sim/light/trial';

const table=(z:number):Frame=>({
  lamp:{d:0,z,h:145},screen:594,
  pieces:[{d:293,z:-2.72,scale:1,outline:post,sprite:'post-opaque',opacity:.99}]
});
const slide=(from:number,to:number):Task=>({start:table(from),goal:table(to),range:[-87,93],axis:'slide'});

export const levels:Level[]=[
  {id:1,objectives:['L02'],par:75,stages:[slide(54,-18.5),slide(-18.5,69),slide(69,-74)]}
];
