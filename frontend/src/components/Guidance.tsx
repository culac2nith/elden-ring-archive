import {useLayoutEffect,useRef} from 'react';
import type {Trail,Waypoint} from '../terrainPath';
import {GraceIcon} from './GraceIcon';

export type ProjectedTrail={kind:Trail['kind'];points:Waypoint[]};
const pad=38;

// The original regional boss effect, shared by both map modes and all destinations.
// Parameterise by cumulative length so sparks never slow down at a grid corner.
export function Guidance({path,unlocked}:{path:ProjectedTrail;unlocked:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const {points,kind}=path;
  const start=points[0],end=points[points.length-1];
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const left=Math.min(...xs)-pad,top=Math.min(...ys)-pad;
  const w=Math.ceil(Math.max(...xs)+pad-left),h=Math.ceil(Math.max(...ys)+pad-top);
  const beam=kind!=='near'&&kind!=='blocked'&&kind!=='loading'&&Math.hypot(end.x-start.x,end.y-start.y)>6;
  // Pixel positions can be re-projected on pan. Keep the phase continuous
  // across re-renders and never animate a canvas the size of the full world.
  const geometry=points.map(p=>p.x+','+p.y).join(' ');
  useLayoutEffect(()=>{
    const node=canvas.current,ctx=node?.getContext('2d');
    if(!node||!ctx)return;
    const dpr=Math.min(window.devicePixelRatio||1,2,4096/w,4096/h,Math.sqrt(4000000/(w*h)));
    node.width=Math.max(1,Math.ceil(w*dpr));node.height=Math.max(1,Math.ceil(h*dpr));
    ctx.setTransform(dpr,0,0,dpr,-left*dpr,-top*dpr);
    const line=new Path2D(),lengths=[0];
    line.moveTo(start.x,start.y);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      lengths.push(lengths[i-1]+Math.hypot(b.x-a.x,b.y-a.y));
      line.lineTo(b.x,b.y);
    }
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let id=0;
    function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,spark=false){
      const grad=c.createRadialGradient(x,y,spark ? .5 : 1,x,y,r);
      grad.addColorStop(0,spark?'rgba(255,246,212,.96)':'rgba(255,240,186,.85)');
      grad.addColorStop(1,'rgba(244,211,132,0)');
      c.fillStyle=grad;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
    }
    function paint(now:number){
      const c=ctx!;
      const t=motion.matches ? .42 : now*.0015;
      c.clearRect(left-1,top-1,w+2,h+2);
      const radius=14+(t*14)%20,alpha=Math.max(0,.65-(radius-14)/22);
      c.strokeStyle='rgba(238,206,136,'+alpha+')';
      c.lineWidth=1.4;c.beginPath();c.arc(end.x,end.y,radius,0,2*Math.PI);c.stroke();
      if(beam){
        glow(c,start.x,start.y,9+Math.sin(t*2.2)*2.5);
        c.strokeStyle='rgba(244,211,132,.24)';c.lineWidth=5;c.lineCap='round';c.lineJoin='round';
        c.stroke(line);
        c.strokeStyle='rgba(248,224,158,.88)';c.lineWidth=1.8;
        c.setLineDash([6,6]);c.lineDashOffset=-t*18;c.stroke(line);c.setLineDash([]);
        for(let i=0;i<4;i++){
          const pos=((t*.22+i*.25)%1)*lengths[lengths.length-1];
          let j=1;
          while(j<lengths.length-1&&lengths[j]<pos)j++;
          const a=points[j-1],b=points[j];
          const u=(pos-lengths[j-1])/Math.max(.00001,lengths[j]-lengths[j-1]);
          glow(c,a.x+u*(b.x-a.x),a.y+u*(b.y-a.y),7,true);
        }
      }
      if(!motion.matches&&!document.hidden)id=requestAnimationFrame(paint);
    }
    const redraw=()=>{cancelAnimationFrame(id);paint(performance.now());};
    redraw();
    motion.addEventListener('change',redraw);
    document.addEventListener('visibilitychange',redraw);
    return ()=>{
      cancelAnimationFrame(id);
      motion.removeEventListener('change',redraw);
      document.removeEventListener('visibilitychange',redraw);
    };
  },[geometry,beam]);
  return <div aria-hidden="true" className="atlas-guidance" data-route={kind}
    style={{left:start.x,top:start.y}}>
    <canvas ref={canvas} className={beam?'route-trail':'route-pulse'}
      style={{left:left-start.x,top:top-start.y,width:w,height:h}}/>
    <span className="route-start">{Math.hypot(end.x-start.x,end.y-start.y)>26&&
      <GraceIcon unlocked={unlocked} size={28} highlight/>}</span>
    <span className="route-end" style={{left:end.x-start.x,top:end.y-start.y}}/>
  </div>;
}
