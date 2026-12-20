import './style.css';
import {audioBus} from '../../kit/audio';
import {settings} from '../../kit/save';
import {worldBook} from '../../kit/world';
import {dot} from '../../kit/sprites';
import {dt,Trial,type Outcome} from '../../sim/light/trial';
import {levels} from './levels';
import {atlas,room,type View} from './art';
import {Control} from './control';
import {projector} from './projector';

document.title='Light';
document.body.className='light';
const canvas=document.createElement('canvas');
const c=canvas.getContext('2d',{alpha:false})!;
const nav=document.createElement('nav'),again=document.createElement('button'),finish=document.createElement('div');
again.id='again';again.setAttribute('aria-label','Replay');
finish.className='finish';finish.hidden=true;
document.body.replaceChildren(canvas,nav,again,finish);

function readResult(value:unknown):Outcome|null{
  const data=value as Outcome;
  return Array.isArray(data?.stars)&&data.stars.length===3&&data.stars.every(v=>typeof v==='boolean')
    &&Number.isFinite(data.seconds)&&Number.isFinite(data.accuracy)&&Number.isInteger(data.moves)?data:null;
}
const book=worldBook('light',8,readResult);
const bus=audioBus();bus.mute(!settings().sound);
const cue=(name:string,rate=1)=>void bus.play(name,rate);

async function run(){
  const art=await atlas(),backdrop=room(art);
  const tab=levels.map(({id})=>{
    const b=document.createElement('button');b.textContent=String(id);
    b.setAttribute('aria-label','Level '+id);b.onclick=()=>void start(id);nav.append(b);return b;
  });
  let game:Trial,control:Control,view:View;
  let last=0,carry=0,raf=0,request=0,finger:number|undefined;
  function queue(){if(!document.hidden&&!raf)raf=requestAnimationFrame(loop)}
  function drop(tapped=false){
    if(finger===undefined)return;
    const id=finger;finger=undefined;
    control.up(tapped);if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);canvas.style.cursor='grab';
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    drop();
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3300000/(w*h)));
    const width=canvas.width=Math.round(w*dpr),height=canvas.height=Math.round(h*dpr);
    const scale=Math.min(width/1024,height/768);
    view={width,height,scale,x:(width-1024*scale)/2,y:(height-768*scale)/2};
    c.setTransform(scale,0,0,scale,view.x,view.y);
    last=0;queue();
  }
  function pos(e:PointerEvent){
    const r=canvas.getBoundingClientRect();
    return {x:((e.clientX-r.x)*view.width/r.width-view.x)/view.scale,y:((e.clientY-r.y)*view.height/r.height-view.y)/view.scale};
  }
  function badges(){
    tab.forEach((b,i)=>{
      b.querySelector('span')?.remove();
      if(i+1===game.level.id)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
      const s=document.createElement('span');
      for(let j=0;j<(book.get(i+1)?.best??0);j++)s.append(art.images['star-full'].cloneNode());
      b.append(s);
    });
  }
  async function start(id:number){
    const r=++request;
    drop();document.body.setAttribute('aria-busy','true');finish.hidden=again.hidden=true;
    if(!(await art.select(id))||r!==request)return;
    game=new Trial(levels[id-1]);control=new Control(game,cue);
    badges();again.replaceChildren(art.images.replay.cloneNode());again.hidden=false;
    again.onclick=()=>void start(id);
    const url=new URL(location.href);url.searchParams.set('level',String(id));history.replaceState(null,'',url);
    last=carry=0;document.body.removeAttribute('aria-busy');queue();
  }
  function completed(result:Outcome){
    drop();book.save(game.level.id,result.stars.filter(Boolean).length,result);badges();
    const row=document.createElement('div'),replay=document.createElement('button');
    for(const yes of result.stars)row.append(art.images[yes?'star-full':'star-empty'].cloneNode());
    replay.setAttribute('aria-label','Play again');replay.append(art.images.replay.cloneNode());replay.onclick=()=>void start(game.level.id);
    finish.replaceChildren(row,replay);again.hidden=true;
    if(game.level.id<levels.length){
      const next=document.createElement('button');next.setAttribute('aria-label','Next');
      next.innerHTML='<svg viewBox="0 0 40 40" width="36" height="36"><path d="M7 20H33M21 8L33 20L21 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const id=game.level.id+1;next.onclick=()=>void start(id);finish.append(next);
    }
    finish.hidden=false;cue('wrap');
  }
  function loop(t:number){
    raf=0;
    if(!game||document.hidden||document.body.hasAttribute('aria-busy'))return;
    carry+=last?Math.max(0,Math.min(.1,(t-last)/1000)):0;last=t;
    while(carry>=dt){
      const held=game.held,done=game.result;
      control.tick();game.tick();carry-=dt;
      if(!held&&game.held)cue('wake',1.32);
      if(game.held>=1&&held<1){drop();cue('hop',1.25)}
      if(!done&&game.result)completed(game.result);
    }
    backdrop(c,view);projector(c,art,game,control);control.draw(c,art);
    game.level.stages.forEach((_,i)=>dot(c,i<game.index||game.next||game.result?'#ffde7b':i===game.index?'#fffae2':'#7a929f',512+(i-(game.level.stages.length-1)/2)*21,709,i===game.index?5:3));
    c.save();c.resetTransform();const s=Math.min(view.width/670,view.height/376,2);
    c.scale(s,s);
    for(let i=0;i<3;i++)art.draw(c,game.result?.stars[i]?'star-full':'star-empty',26+i*34,30,.73);
    c.restore();
    if(!game.result)queue();
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||finger!==undefined||!game||document.body.hasAttribute('aria-busy'))return;
    control.down(pos(e));
    if(control.drag){finger=e.pointerId;canvas.setPointerCapture(finger);canvas.style.cursor='grabbing'}
  };
  canvas.onpointermove=e=>{if(finger===e.pointerId)control.move(pos(e))};
  canvas.onpointerup=e=>{if(finger===e.pointerId){control.move(pos(e));drop(true)}};
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(finger===e.pointerId)drop()};
  canvas.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('blur',()=>drop());window.addEventListener('resize',resize);
  window.addEventListener('pageshow',resize);canvas.addEventListener('contextrestored',resize);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){drop();cancelAnimationFrame(raf);raf=0}else resize();
  });
  const level=Number(new URL(location.href).searchParams.get('level'));
  resize();await start(levels.some(x=>x.id===level)?level:1);
}
void run().catch(e=>{
  console.error(e);again.hidden=false;again.textContent='↻';again.onclick=()=>location.reload();
});
