import {arc,glow,type Brush} from '../../kit/sprites';
import {distance,type Point} from '../../sim/beam';
import {clamp,ease} from '../../sim/light/optics';
import {value, type Trial} from '../../sim/light/trial';
import {at,path,stroke,type Art} from './art';
import {source} from './projector';

type Feedback={point:Point;time:number;edge:boolean};
type Drag={start:Point;from:number;stage:number;moved:boolean};
export type Cue=(name:string,pitch?:number)=>void;

export class Control {
  drag?:Drag;
  grip=0;
  demo=true;
  warning?:Feedback;
  constructor(readonly game:Trial,readonly cue:Cue){}
  private seen=0;
  handle(k=value(this.game.frame,this.game.stage.axis)){
    const p=this.game,l=p.frame.lamp;
    switch(p.stage.axis){
      case 'wall':return at(k,0,146);
      case 'object':return at(k,0,81);
      case 'lamp':return at(k,-40*l.h/145,-.285*40*l.h/145);
      case 'slide':return at(0,k-40,-.285*40);
    }
  }
  hit(q:Point){
    const p=this.game,l=source(p.frame.lamp),d=this.handle();
    if(p.stage.axis==='wall')return Math.abs(q.x-d.x)<=198&&Math.abs(q.y-d.y-.285*(q.x-d.x)+54)<252;
    if(p.stage.axis==='object')return Math.abs(q.x-d.x)<74&&Math.abs(q.y-d.y)<134;
    const s=p.frame.lamp.h/145;
    return distance(q,d)<=48+45*s||distance(q,l)<=48+56*s||
        (q.x>l.x-103*s-34&&q.x<l.x+22*s+36&&q.y>l.y-60*s-37&&q.y<l.y+153*s+19);
  }
  refuse(point:Point,edge=false){
    const now=this.game.age;
    if(!this.warning||now-this.warning.time>.43)this.cue('miss',1.4);
    this.warning={point,time:now,edge};
  }
  down(point:Point){
    const p=this.game;
    if(p.result||p.next||this.drag)return;
    p.idle=0;
    if(!this.hit(point)){
      this.refuse(point);return;
    }
    this.demo=false;
    p.showing=false;
    this.warning=undefined;
    this.drag={start:point,from:value(p.frame,p.stage.axis),stage:p.index,moved:false};
    this.cue('grip');
  }
  move(point:Point){
    const d=this.drag,p=this.game;
    if(!d||p.index!==d.stage||p.next||p.result)return;
    const dx=point.x-d.start.x;
    if(Math.abs(dx)>2&&!d.moved){p.moves++;d.moved=true;p.started=true}
    const k=d.from+dx,actual=p.set(k);
    if(Math.abs(actual-k)>3)this.refuse(point,true);
    else if(Math.abs(point.y-d.start.y)>36&&Math.abs(dx)<6)this.refuse(point);
    else this.warning=undefined;
  }
  up(){this.drag=undefined}
  tick(){
    const p=this.game;
    if(this.seen!==p.index){
      this.demo=p.stage.axis!==p.level.stages[this.seen].axis;
      this.seen=p.index;
    }
    if(this.drag)p.idle=0;
    if(this.demo){
      const t=p.stageTime;
      const from=value(p.stage.start,p.stage.axis),to=value(p.stage.goal,p.stage.axis);
      p.set(from+(to-from)*ease((t-.75)/1.35)*(1-ease((t-3.18)/.78)));
      if(t>4.04){this.demo=false;p.lit=0}
    }
    p.showing=this.demo;
    const grip=!!this.drag||this.demo&&p.stageTime>.6&&p.stageTime<3.31;
    this.grip=clamp(this.grip+(grip?1/.09:-1/.18)/60);
    if(this.warning&&p.age-this.warning.time>.85)this.warning=undefined;
  }
  draw(c:Brush,art:Art){
    const p=this.game,d=this.handle(),t=p.stageTime;
    if(p.result||p.next)return;
    const a=this.handle(p.stage.range[0]),b=this.handle(p.stage.range[1]);
    const offset=p.stage.axis==='object'?116:p.stage.axis==='wall'?197:43;
    c.save();c.lineCap='round';c.lineJoin='round';
    for(const [q,s] of [[a,-1],[b,1]] as const){
      const y=q.y+offset;
      stroke(c,path([{x:q.x-s*10,y:y-10},{x:q.x,y},{x:q.x-s*10,y:y+9}],false),'#ffd77aae',3);
    }
    if(this.demo||this.warning||p.idle>=10||(!this.drag&&t<1.3)){
      const u=(p.age/1.4)%1;
      art.draw(c,'pulse',d.x,d.y,.64+.62*ease(u),.64+.62*ease(u),1-u);
      art.draw(c,'hold',d.x,d.y,.79,.79,.66);
    }
    if(this.demo)art.draw(c,'hand',d.x,d.y,1,1,.83*ease(t/.4)*(1-ease((t-3.15)/.32)));
    if(this.warning){
      const {point:q,edge,time}=this.warning;
      const age=p.age-time;
      c.globalAlpha=1-ease((age-.4)/.45);
      if(!edge){
        c.setLineDash([4,9]);stroke(c,path([q,d],false),'#ffedb8bb',2);c.setLineDash([]);
      }
      glow(c,q.x,q.y,52,'255,154,78',.4);
      const x=q.x+3*Math.sin(age*39)*(1-ease(age/.26)),y=q.y-32;
      arc(c,x,y,16,'#ffbf84',3);
      stroke(c,path([{x:x-8,y},{x:x+8,y}],false),'#ffd6a4',3);
    }
    c.restore();
  }
}
