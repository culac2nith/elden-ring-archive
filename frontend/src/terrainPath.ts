import type {Box} from './journalMapModel.ts';

export type Waypoint={x:number;y:number};
export type PassageGrid={left:number;top:number;width:number;height:number;scale:number;cells:Uint8Array};
export type Trail={
  kind:'near'|'direct'|'detour'|'indoor'|'transition'|'bearing'|'blocked'|'loading';
  points:Waypoint[];
};

export function decodePassages(bytes:Uint8Array):PassageGrid{
  if(bytes.length<12||String.fromCharCode(...bytes.subarray(0,4))!=='ERW1')throw Error('Invalid atlas cost grid');
  const header=new DataView(bytes.buffer,bytes.byteOffset,12);
  const width=header.getUint16(8,true),height=header.getUint16(10,true);
  if(bytes[6]!==8||width*height!==2*(bytes.length-12)||!width||!height)throw Error('Invalid atlas grid dimensions');
  const cells=new Uint8Array(width*height);
  for(let i=12,j=0;i<bytes.length;i++){
    cells[j++]=bytes[i]>>4;
    cells[j++]=bytes[i]&15;
  }
  return {left:bytes[4],top:bytes[5],scale:bytes[6],width,height,cells};
}

const gap=(a:Waypoint,b:Waypoint)=>Math.hypot(a.x-b.x,a.y-b.y);
const cost=[1,1,1.18,1.32,1.5,1.7,2,2.3,2.8,3,4,5.5,8,12,Infinity,Infinity];

// Preserve the original boss arc where it is clear. Test the actual displayed
// curve, including the bulge away from the straight line between the pins.
function arc(a:Waypoint,b:Waypoint){
  const dx=b.x-a.x,dy=b.y-a.y;
  const n=Math.min(512,Math.max(24,Math.ceil(gap(a,b)*12)));
  return Array.from({length:n+1},(_,i)=>{
    const u=i/n,k=.32*u*(1-u);
    return {x:a.x+dx*u-dy*k,y:a.y+dy*u+dx*k};
  });
}

// Supercover traversal. At a grid corner both adjacent cells have to be
// traversable. This rule applies to A*, simplification and the rendered arc.
function lineCost(a:Waypoint,b:Waypoint,at:(x:number,y:number)=>number){
  const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy);
  let x=Math.floor(a.x),y=Math.floor(a.y);
  const tx=Math.floor(b.x),ty=Math.floor(b.y);
  const len=gap(a,b);
  let t=0,weight=0;
  for(;;){
    const v=at(x,y);
    if(!Number.isFinite(v))return Infinity;
    if(x===tx&&y===ty)return weight+(1-t)*len*v;
    const u=x===tx?Infinity:(x+(sx>0?1:0)-a.x)/dx;
    const w=y===ty?Infinity:(y+(sy>0?1:0)-a.y)/dy;
    const next=Math.min(u,w);
    weight+=(next-t)*len*v;
    t=next;
    if(Math.abs(u-w)<1e-9){
      if(!Number.isFinite(at(x+sx,y)+at(x,y+sy)))return Infinity;
      x+=sx;y+=sy;
    }else if(u<w)x+=sx;
    else y+=sy;
  }
}

// Coordinates in this function are measured in cells. Only allocate scratch
// space for the local search window, even on the large overworld sheet.
function search(a:Waypoint,b:Waypoint,at:(x:number,y:number)=>number){
  const distance=gap(a,b);
  const extra=Math.min(100,Math.ceil(distance*.7+20));
  const x0=Math.floor(Math.min(a.x,b.x))-extra,y0=Math.floor(Math.min(a.y,b.y))-extra;
  const width=Math.floor(Math.max(a.x,b.x))-x0+extra+1;
  const height=Math.floor(Math.max(a.y,b.y))-y0+extra+1;
  const id=(x:number,y:number)=>(y-y0)*width+x-x0;
  const start=id(Math.floor(a.x),Math.floor(a.y)),goal=id(Math.floor(b.x),Math.floor(b.y));
  const centre=(i:number)=>({x:i%width+x0+.5,y:Math.floor(i/width)+y0+.5});
  const score=new Float64Array(width*height).fill(Infinity);
  const parent=new Int32Array(width*height).fill(-1);
  const closed=new Uint8Array(width*height);
  const heap:{id:number;priority:number}[]=[];
  function push(id:number,priority:number){
    let i=heap.length;
    while(i>0){
      const p=(i-1)>>1;
      if(heap[p].priority<=priority)break;
      heap[i]=heap[p];
      i=p;
    }
    heap[i]={id,priority};
  }
  function pop(){
    const best=heap[0],last=heap.pop()!;
    if(heap.length){
      let i=0;
      while(2*i+1<heap.length){
        let j=2*i+1;
        if(j+1<heap.length&&heap[j+1].priority<heap[j].priority)j++;
        if(heap[j].priority>=last.priority)break;
        heap[i]=heap[j];i=j;
      }
      heap[i]=last;
    }
    return best.id;
  }
  score[start]=0;push(start,0);
  let visited=0;
  while(heap.length&&visited<48000){
    const i=pop();
    if(closed[i])continue;
    if(i===goal){
      const path:Waypoint[]=[b];
      for(let j=i;j!==-1;j=parent[j])path.push(centre(j));
      path.push(a);
      path.reverse();
      // Shorten the grid staircase only across clear, comparable-cost ground.
      // Unchecked splines here would cut back through the wall we just avoided.
      const result=[a];
      for(let j=0;j<path.length-1;){
        let last=j+1,budget=0;
        for(let k=j+1;k<path.length&&k<=j+24;k++){
          budget+=lineCost(path[k-1],path[k],at);
          const direct=lineCost(path[j],path[k],at);
          if(Number.isFinite(direct)&&direct<=budget*1.08+.001)last=k;
        }
        result.push(path[last]);j=last;
      }
      return result;
    }
    visited++;closed[i]=1;
    const x=i%width+x0,y=Math.floor(i/width)+y0;
    const current=at(x,y);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy)continue;
      const nx=x+dx,ny=y+dy;
      if(nx<x0||nx>=x0+width||ny<y0||ny>=y0+height)continue;
      const j=id(nx,ny);
      if(closed[j])continue;
      const next=at(nx,ny);
      if(!Number.isFinite(next))continue;
      if(dx&&dy&&!Number.isFinite(at(nx,y)+at(x,ny)))continue;
      const g=score[i]+(current+next)*.5*(dx&&dy?Math.SQRT2:1);
      if(g>=score[j])continue;
      score[j]=g;
      parent[j]=i;
      push(j,g+Math.hypot(nx-Math.floor(b.x),ny-Math.floor(b.y)));
    }
  }
}

// The surface artwork has no room-by-room layout for these interiors.
// Do not plan a walk across the roof of a cave, tunnel or catacomb.
export function indoors(place:string,origin:string){
  return /坑道|地下墓地|洞窟|英雄墓地|地下监牢|下水道|地底大道|弃置恶兆|保藏库|石棺大洞|大洞中段|大洞深处|大洞的十字记号|地底墓地|洞穴|锻造遗迹|南方无名灵庙/.test(place)
    || /大洞的十字记号|大洞中段|大洞深处|弃置恶兆的底层/.test(origin);
}

// For warps and special interactions the arena is not the end of a continuous walk.
const transitions=new Set([
  'limgrave_north_02_grafted_scion','caelid_26_radahn','boss_fa_02_placidusax',
  'boss_ug_04_regal_ancestor_spirit','boss_ug_05_ancestor_spirit',
  'boss_ug_07_astel_naturalborn','boss_ug_12_fortissax',
]);

export function planTrail(grid:PassageGrid|null|undefined,start:Waypoint,end:Waypoint,inside=false,box?:Box,bossId?:string):Trail{
  const ends=[start,end];
  if(gap(start,end)<.04)return {kind:'near',points:ends};
  if(bossId&&transitions.has(bossId))return {kind:'transition',points:arc(start,end)};
  if(inside)return {kind:'indoor',points:arc(start,end)};
  if(grid===undefined)return {kind:'loading',points:ends};
  if(!grid)return {kind:'bearing',points:arc(start,end)};
  const {scale,left,top,width,height,cells}=grid;
  const project=(p:Waypoint)=>({x:(p.x-left)*scale,y:(p.y-top)*scale});
  const invert=(p:Waypoint)=>({x:p.x/scale+left,y:p.y/scale+top});
  const a=project(start),b=project(end);
  const blocked:Trail={kind:'blocked',points:ends};
  if(![a,b].every(p=>p.x>=0&&p.x<width&&p.y>=0&&p.y<height))return blocked;
  const minX=box?Math.floor((box[0]-left)*scale):0,minY=box?Math.floor((box[1]-top)*scale):0;
  const maxX=box?Math.ceil((box[2]-left)*scale):width,maxY=box?Math.ceil((box[3]-top)*scale):height;
  const source=Math.floor(a.y)*width+Math.floor(a.x),target=Math.floor(b.y)*width+Math.floor(b.x);
  function at(x:number,y:number){
    if(x<0||y<0||x>=width||y>=height||x<minX||y<minY||x>=maxX||y>=maxY)return Infinity;
    const index=y*width+x,value=cells[index];
    // A map symbol can lie on a dark contour. Only that exact cell can be
    // used as an endpoint. Explicit barriers (15) always stay closed.
    return value===14&&(index===source||index===target)?8:cost[value];
  }
  if(!Number.isFinite(at(Math.floor(a.x),Math.floor(a.y))+at(Math.floor(b.x),Math.floor(b.y))))return blocked;
  const curve=arc(start,end);
  let weight=0;
  for(let i=1;i<curve.length&&Number.isFinite(weight);i++)
    weight+=lineCost(project(curve[i-1]),project(curve[i]),at);
  const direct:Trail={kind:'direct',points:curve};
  const distance=gap(a,b);
  if(weight<=1.62*distance)return direct;
  const path=search(a,b,at);
  if(!path)return Number.isFinite(weight)?direct:blocked;
  let length=0,walking=0;
  for(let i=1;i<path.length;i++){
    length+=gap(path[i-1],path[i]);
    walking+=lineCost(path[i-1],path[i],at);
  }
  if(weight<=walking*1.1)return direct;
  if(!Number.isFinite(walking)||length>Math.max(5*distance,distance+56))return blocked;
  const points=path.map(invert);
  points[0]=start;points[points.length-1]=end;
  return {kind:points.length>2?'detour':'direct',points};
}
