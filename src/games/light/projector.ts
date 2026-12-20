import {arc,dot,glow,type Brush} from '../../kit/sprites';
import {clamp,ease,type Cast,type Frame,type Source} from '../../sim/light/optics';
import type {Trial} from '../../sim/light/trial';
import {distance,type Point} from '../../sim/beam';
import {at,gradient,path,stroke,type Art} from './art';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mote=Array.from({length:310},(_,i)=>({
  u:((i*71)%311)/311, v:((i*169)%337)/337, r:.27+1.29*((i*37%61)/61)**3
}));

export const source=(l:Source)=>at(l.d,l.z,l.h);
const shadowPoints=(f:Frame,t:Cast)=>t.shadow.map(q=>at(f.screen,q.x,Math.max(0,q.y)));
function shade(c:Brush,a:Point,w:number,h:number){
  c.save();c.translate(a.x,a.y);c.scale(1,h/w);
  const g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,'#040e1fee');g.addColorStop(1,'#050c1f00');
  c.fillStyle=g;c.fillRect(-w,-w,2*w,2*w);c.restore();
}

export function lamp(c:Brush,art:Art,l:Point,held:number,s=1){
  art.draw(c,'lamp',l.x,l.y,s);
  c.save();c.globalCompositeOperation='screen';art.draw(c,'aureole',l.x+5*s,l.y,s,.89*s);c.restore();
  glow(c,l.x+14,l.y,201,'255,245,164',.49,76/201);
  if(held&&!reduced.matches)glow(c,l.x-40*s,l.y+145*s,91,'255,220,129',.36*held);
}

function cone(c:Brush,f:Frame,shadows:Cast[],t:number){
  const l=source(f.lamp),w=at(f.screen),a=at(f.screen,-136,353),b=at(f.screen,159),m=at(f.screen,70);
  const beam=path([l,a,at(f.screen,145,336),b,m,at(f.pieces[0].d,-49)]);
  c.save();c.clip(beam);
  c.fillStyle=gradient(c,l,{x:w.x,y:w.y-132},'#fff5bb9d','#ffde8158','#ffca632e');
  c.fill(beam);
  glow(c,l.x+97,l.y-8,266,'255,184,75',.55,.52);
  for(let i=0;i<16;i++){
    const y=w.y-370+(127*i)%421;
    c.fillStyle='rgba(255,236,148,'+(.018+i%7*.006)+')';
    c.fill(path([l,{x:w.x+165,y},{x:w.x+165,y:y+4+i%6*4}]));
  }
  for(let i=0;i<shadows.length;i++){
    const s=shadows[i],p=f.pieces[i];
    const obj=s.shape.map(q=>at(p.d,q.x,q.y)),wall=shadowPoints(f,s);
    // The two extrema of the projected directions bound the occluded cone.
    const angle=(q:Point)=>Math.atan2(q.y-l.y,q.x-l.x);
    let hi=0,lo=0;
    for(let j=1;j<obj.length;j++){
      if(angle(obj[j])<angle(obj[hi]))hi=j;
      if(angle(obj[j])>angle(obj[lo]))lo=j;
    }
    const dark=path([obj[lo],obj[hi],wall[hi],wall[lo]]);
    c.save();c.globalAlpha=s.opacity;
    c.fillStyle=gradient(c,obj[hi],wall[lo],'#102132c6','#142438de');c.fill(dark);c.restore();
    if(s.opacity>.9){
      const light=new Path2D();light.rect(-500,-500,2200,1800);light.addPath(dark);
      c.clip(light,'evenodd');
    }
  }
  if(!reduced.matches)for(const {u,v,r} of mote){
    const x=108+788*u,y=125+(v*477+t*(3+u*4))%477;
    dot(c,r>1?'#fff8b898':'#fff4b475',x,y,r);
  }
  c.restore();
  stroke(c,path([l,a],false),'#ffed9775',1.14);
  shadows.forEach((s,i)=>{
    const obj=s.shape.map(q=>at(f.pieces[i].d,q.x,q.y)),wall=shadowPoints(f,s);
    const j=obj.reduce((best,q,k)=>(q.y-l.y)/(q.x-l.x)<(obj[best].y-l.y)/(obj[best].x-l.x)?k:best,0);
    c.save();c.globalAlpha=s.opacity;
    stroke(c,path([l,wall[j]],false),'#fff2a9b6',1.45);
    const a=obj[0],b=obj[obj.length-1];
    if(s.shape[0].y===0){
      c.fillStyle='#061323ab';c.fill(path([a,wall[0],wall[wall.length-1],b]));
    }
    c.restore();
  });
}

function screen(c:Brush,art:Art,p:Trial){
  const f=p.frame,w=at(f.screen),{x,y}=w;
  art.draw(c,'screen',x,y);
  const plane=(art.assets.screen as {plane?:number[][]}).plane!;
  c.save();c.clip(path(plane.map(([u,v])=>({x:x+u,y:y+v}))));
  c.fillStyle=gradient(c,at(f.screen,-150,396),w,'#777c79','#baab7c','#ba9961');
  c.fillRect(x-167,y-456,336,504);
  glow(c,x-35,y-177,320,'255,224,148',.83,1.06);
  glow(c,x+8,y-202,234,'255,245,166',.52);
  for(let j=-144;j<158;j+=24)stroke(c,path([at(f.screen,j,410),at(f.screen,j)],false),'#7d633222',.6);
  for(let j=0;j<15;j++)stroke(c,path([at(f.screen,-158,j*28),at(f.screen,158,j*28)],false),'#71583b21',.67);
  const clipped=new Path2D();
  for(const s of p.shadows){
    const outline=path(shadowPoints(f,s));
    clipped.addPath(outline);
    c.save();c.globalAlpha=s.opacity;
    c.shadowBlur=s.blur*Math.abs(c.getTransform().a)*2;c.shadowColor='#16263a38';
    c.fillStyle=gradient(c,at(f.screen,0,302),w,'#203346','#14263c','#0e1c31');
    c.fill(outline);c.restore();
  }
  for(const target of p.target){
    const poly=shadowPoints(f,target),outline=path(poly);
    c.save();c.clip(outline);
    c.fillStyle='#ffea810e';c.fill(outline);
    c.clip(clipped);c.fillStyle='rgba(77,229,195,'+(.19+.19*ease(p.lit))+')';c.fill(outline);
    c.restore();c.save();c.lineJoin='round';
    c.setLineDash([9,9]);stroke(c,outline,'#75472fba',5.7);stroke(c,outline,'#fffed7',3.4);
    if(p.lit){
      c.setLineDash([]);c.globalAlpha=ease(p.lit);stroke(c,outline,'#fffaaf',2.3);c.globalAlpha=1;
      const length=poly.reduce((n,q,i)=>n+distance(q,poly[(i+1)%poly.length]),0);
      c.setLineDash([length*clamp(p.held),length+4]);stroke(c,outline,'#79ffe4',5);
    }
    c.restore();
  }
  c.restore();
  const pts=shadowPoints(f,p.target[0]);
  const center=pts.reduce((s,q)=>s+q.x,0)/pts.length;
  const cy=Math.max(104,Math.min(...pts.map(q=>q.y))-33);
  dot(c,'#142838b8',center,cy,17);
  arc(c,center,cy,13,'#ffffff6a',2);arc(c,center,cy,13,'#ffe688',3,Math.min(1,p.score));
  const shown=p.showing&&p.matched?clamp(p.stageTime-2.1):p.held;
  if(shown>0)arc(c,center,cy,19,'#72ffdb',4,clamp(shown));
  if(shown>=1)stroke(c,path([{x:center-7,y:cy},{x:center-2,y:cy+5},{x:center+7,y:cy-6}],false),'#caffed',3);
}
export function projector(c:Brush,art:Art,p:Trial,grip:number){
  const f=p.frame,l=source(f.lamp);
  shade(c,at(f.screen),211,52);
  for(const q of f.pieces)shade(c,at(q.d,q.z),105,21);
  const scale=f.lamp.h/145;
  shade(c,{x:l.x-42*scale,y:l.y+155*scale},176*scale,42*scale);
  if(p.stage.axis==='slide')art.draw(c,'rail',169,595,.86,.91);
  else {
    const [lo,hi]=p.stage.range;
    const q=at((lo+hi)/2),dx=p.stage.axis==='lamp'?-40*scale:0;
    c.save();c.translate(q.x+dx,q.y);c.rotate(-Math.atan(.104)-Math.atan(.285));
    art.draw(c,'rail',0,0,(hi-lo+41)/368,(hi-lo+41)/368);
    c.restore();
  }
  cone(c,f,p.shadows,p.age);
  screen(c,art,p);
  for(const q of f.pieces){
    const foot=at(q.d,q.z);
    art.draw(c,q.sprite,foot.x,foot.y,q.scale);
    glow(c,foot.x-35*q.scale,foot.y-111*q.scale,16*q.scale,'255,193,78',.23,9);
  }
  if(p.measuring)measure(c,art,p);
  const axis=p.stage.axis;
  if(grip&&!reduced.matches&&(axis==='wall'||axis==='object')){
    const q=axis==='wall'?at(f.screen,0,16):at(f.pieces[0].d,0,8);
    glow(c,q.x,q.y,79,'255,220,129',.36*grip);
  }
  lamp(c,art,l,axis==='lamp'||axis==='slide'?grip:0,scale);
}

function measure(c:Brush,art:Art,p:Trial){
  const wall=p.frame.screen,q=at(wall,-142,0);
  c.save();
  art.draw(c,'ruler',q.x,q.y,.72,1.14);
  c.textAlign='center';c.textBaseline='middle';c.font='600 23px ui-rounded,system-ui,sans-serif';
  for(const [n,side] of [[p.height,-1],[p.wanted,1]]){
    const a=at(wall,side*128,n),b=at(wall,side*23,n);
    const x=a.x+side*14,y=a.y;
    c.save();
    if(side===1)c.setLineDash([6,5]);
    const line=path([b,{x,y}],false);
    stroke(c,line,'#122639ab',4);stroke(c,line,side===1?'#fff6ca':'#a0efde',1.8);
    c.restore();
    art.draw(c,'measure-tag',x,y,.77,.82);
    c.fillStyle=side===1?'#fff1ae':'#affeea';
    c.fillText(String(n),x,y-1);
    if(side===1){
      c.save();c.setLineDash([4,4]);const tag=new Path2D();tag.roundRect(x-34,y-20,68,40,8);
      stroke(c,tag,'#fff6d8',1.7);c.restore();
    }
  }
  c.restore();
}
