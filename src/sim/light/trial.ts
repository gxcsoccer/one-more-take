import {clamp, expose, mask, match, project, type Frame} from './optics';

export const dt=1/60;
export type Axis='slide'|'lamp'|'object'|'wall';
export interface Task { start:Frame; goal:Frame; axis:Axis; range:[number,number] }
export interface Level { id:number; stages:Task[]; par:number; objectives:string[] }
export type Outcome={stars:boolean[];seconds:number;moves:number;accuracy:number};

export function value(f:Frame,axis:Axis){
  switch(axis){
    case 'slide':return f.lamp.z;
    case 'lamp':return f.lamp.d;
    case 'object':return f.pieces[0].d;
    case 'wall':return f.screen;
  }
}
export function adjust(f:Frame,axis:Axis,k:number){
  switch(axis){
    case 'slide': f.lamp.z=k;break;
    case 'lamp': f.lamp.d=k;break;
    case 'object': f.pieces[0].d=k;break;
    case 'wall': f.screen=k;break;
  }
}

export class Trial {
  index=0;
  elapsed=0;
  moves=0;
  idle=0;
  age=0;
  held=0;
  best=0;
  precision=1;
  lit=0;
  result?:Outcome;
  stageTime=0;
  next=0;
  started=false;
  frame:Frame;
  target;
  shadows;
  score=0;
  private sample=mask();
  private goal=mask();
  get stage(){return this.level.stages[this.index]}
  get matched(){return this.score>=.83}
  constructor(readonly level:Level){
    this.frame=structuredClone(this.stage.start);
    this.target=project(this.stage.goal);
    this.shadows=project(this.frame);
    expose(this.target,this.goal);
    this.refresh();
  }
  refresh(){
    this.shadows=project(this.frame);
    this.score=match(expose(this.shadows,this.sample),this.goal);
    if(!this.matched){this.held=0;this.best=0}
  }
  set(k:number){
    const {axis,range:[lo,hi]}=this.stage;
    const x=clamp(k,lo,hi);
    if(value(this.frame,axis)!==x){
      adjust(this.frame,axis,x);
      this.refresh();
    }
    return x;
  }
  tick(){
    this.age+=dt;
    if(this.result)return;
    this.idle+=dt;
    this.stageTime+=dt;
    if(this.next){
      if(this.age<this.next)return;
      this.index++;
      this.frame=structuredClone(this.stage.start);
      this.target=project(this.stage.goal);
      expose(this.target,this.goal);
      this.next=this.lit=this.held=this.best=this.idle=this.stageTime=0;
      this.refresh();
      return;
    }
    if(this.started)this.elapsed+=dt;
    this.lit=clamp(this.lit+dt*(this.matched?1/.16:-1/.10));
    if(!this.matched||!this.started)return;
    this.held+=dt;
    this.best=Math.max(this.best,this.score);
    if(this.held+1e-8<1)return;
    this.precision=Math.min(this.precision,this.best);
    if(this.index+1<this.level.stages.length)this.next=this.age+.55;
    else this.result={
      stars:[true,this.precision>=.94,this.elapsed<=this.level.par||this.moves<=2*this.level.stages.length],
      seconds:Math.round(this.elapsed*10)/10,moves:this.moves,accuracy:this.precision
    };
  }
}
