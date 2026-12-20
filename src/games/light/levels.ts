import {post, type Frame} from '../../sim/light/optics';
import type { Level, Task } from '../../sim/light/trial';

const table=(z:number):Frame=>({
  lamp:{d:0,z,h:145},screen:594,
  pieces:[{d:293,z:-2.72,scale:1,outline:post,sprite:'post-opaque',opacity:.99}]
});
const slide=(from:number,to:number):Task=>({start:table(from),goal:table(to),range:[-87,93],axis:'slide'});

function experiment(axis:'lamp'|'object'|'wall',from:number,to:number):Task{
  const frame=(k:number):Frame=>{
    const beam=axis==='lamp';
    return {lamp:{d:beam?k:0,z:0,h:beam?76:97},
      screen:axis==='wall'?k:594,
      pieces:[{d:beam?360:axis==='wall'?233:k,z:0,scale:(beam?136:166)/215,
        outline:post,sprite:'post-opaque',opacity:.99}]};
  };
  return {start:frame(from),goal:frame(to),axis,range:axis==='lamp'?[0,304]:axis==='object'?[155,380]:[430,600]};
}
// At the start the shadow is 76 + 60 × 594/360 = 175 high.
// Solve for the lamp position that gives exactly twice that height.
const twice=360-234*60/(350-136);
export const levels:Level[]=[
  {id:1,objectives:['L02'],par:75,stages:[slide(54,-18.5),slide(-18.5,69),slide(69,-74)]},
  {id:2,objectives:['L04','L05'],par:80,stages:[experiment('lamp',0,twice),experiment('lamp',twice,142),experiment('lamp',142,258)]},
  {id:3,objectives:['L04','L05'],par:100,stages:[experiment('object',360,174),experiment('object',174,233),experiment('wall',594,445),experiment('wall',445,571)]}
];
