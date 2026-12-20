import { overlap } from '../light';
import { silhouette } from '../projection';
import type { Point } from '../beam';

export const width = 318, height = 400;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(x, b));
export function ease(t: number) {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
}

// d runs towards the screen, z across it, h up from the table. Only the
// renderer knows the oblique view. Shadow coordinates are wall-local (z,h).
export interface Position { d: number; z: number }
export interface Source extends Position { h: number }
export interface Piece extends Position {
  outline: number[][];
  opacity: number;
  sprite: string;
  scale: number;
}
export interface Frame { lamp: Source; screen: number; pieces: Piece[] }
export interface Cast { shape: Point[]; shadow: Point[]; opacity: number; blur: number }
export const post = [[-29,0],[-29,202],[-21,215],[21,215],[29,202],[29,0]];

export function cast({lamp, screen}: Frame, piece: Piece): Cast {
  const a = piece.d - lamp.d, b = screen - piece.d;
  if (a <= 0 || b <= 0) throw new RangeError('The card must stand between lamp and screen');
  const shape = piece.outline.map(([x,y])=>({x:piece.z + x * piece.scale, y:y * piece.scale}));
  const outlineXY = shape.map(p=>[p.x - lamp.z, p.y - lamp.h]);
  const { faces, magnification } = silhouette({outlineXY,depthCm:0},{toProp:a,toScreen:b,incidence:0},0);
  const shadow = faces[0].map(q=>({x:lamp.z + q.x, y:lamp.h + q.y}));
  return { shape, shadow, opacity:piece.opacity, blur:Math.min(5,1.6*(magnification-1)) };
}
export function shadowHeight(c:Cast){
  return Math.min(height,Math.max(...c.shadow.map(q=>q.y)))-Math.max(0,Math.min(...c.shadow.map(q=>q.y)));
}
export function project(frame: Frame) {
  return frame.pieces.map(piece=>cast(frame,piece));
}

// Sample solid silhouettes only, on the same finite screen as the picture.
// Even-odd scanlines preserve concave cut-outs. Each layer transmits the
// light left by earlier pieces, so two frosted pieces still pass light.
const cell = 2, columns = width / cell, rows = height / cell;
export const mask = () => new Uint8Array(columns * rows);
export function expose(shapes: Cast[], out = mask()) {
  out.fill(0);
  const hits: number[] = [];
  for (const {shadow:p,opacity} of shapes) {
    for(let j=0;j<rows;j++){
      const y=(j+.5)*cell;
      hits.length=0;
      for(let k=0;k<p.length;k++){
        const a=p[k], b=p[(k+1)%p.length];
        if ((a.y > y) !== (b.y > y)) hits.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
      }
      hits.sort((a,b)=>a-b);
      for(let k=0;k+1<hits.length;k+=2){
        const x0=Math.max(0,Math.ceil((hits[k]+width/2)/cell-.5));
        const x1=Math.min(columns,Math.ceil((hits[k+1]+width/2)/cell-.5));
        for(let i=j*columns+x0;i<j*columns+x1;i++) out[i]+=Math.round((255-out[i])*opacity);
      }
    }
  }
  return out;
}
export function match(a:Uint8Array,b:Uint8Array,materials=false) {
  if(!materials) return overlap(a,b);
  let shared=0,total=0;
  for(let i=0;i<a.length;i++){
    shared+=Math.min(a[i],b[i]);
    total+=Math.max(a[i],b[i]);
  }
  return total?shared/total:0;
}
