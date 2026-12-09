import {useEffect, useRef} from 'react';
import type {ThemeAtmosphere} from '@shared/contract';
import {siteAsset} from '../runtime';

interface Props {theme:ThemeAtmosphere; overview:boolean; motion:boolean;}
export function WorldScenery({theme,overview,motion}:Props){
  const scene=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const node=scene.current,surface=canvas.current;
    if(!overview||!motion||!node||!surface)return;
    const ctx=surface.getContext('2d');
    if(!ctx)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
    let width=0,height=0,raf=0,previous=0,seconds=0,aimX=0,aimY=0,x=0,y=0;
    // Reproducible positions keep the two atmospheres steady across a theme switch.
    let seed=theme==='snowfield'?412:785;
    const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    const motes=Array.from({length:32},()=>({u:random(),v:random(),speed:4+random()*9,sway:2+random()*6,
      phase:random()*Math.PI*2,r:.6+random()*.95,alpha:.16+random()*.33}));
    const tint=theme==='snowfield'?'230,236,241':'229,202,151';
    const size=()=>{
      width=node.clientWidth;height=node.clientHeight;
      const dpr=Math.min(1.5,window.devicePixelRatio||1);
      surface.width=Math.round(width*dpr);surface.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const pointer=(e:PointerEvent)=>{
      if(!fine.matches||reduced.matches||document.hidden||e.pointerType==='touch')return;
      aimX=(Math.max(0,Math.min(1,e.clientX/Math.max(1,width)))*2-1)*8;
      aimY=(Math.max(0,Math.min(1,e.clientY/Math.max(1,height)))*2-1)*8;
    };
    const center=()=>{aimX=0;aimY=0;};
    const reset=()=>{
      center();x=0;y=0;delete node.dataset.parallax;
      node.style.removeProperty('--scene-x');node.style.removeProperty('--scene-y');
    };
    const frame=(now:number)=>{
      if(document.hidden||reduced.matches)return;
      raf=requestAnimationFrame(frame);
      if(previous&&now-previous<1000/24)return;
      const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;seconds+=dt;
      ctx.clearRect(0,0,width,height);
      const count=width<700?20:32;
      for(let i=0;i<count;i++){
        const m=motes[i],px=m.u*width+Math.sin(seconds*.21+m.phase)*m.sway;
        const py=(m.v*(height+8)+seconds*m.speed)%(height+8)-4;
        ctx.fillStyle='rgba('+tint+','+m.alpha+')';ctx.beginPath();ctx.arc(px,py,m.r,0,Math.PI*2);ctx.fill();
      }
      if(fine.matches){
        const blend=1-Math.exp(-dt*6);x+=(aimX-x)*blend;y+=(aimY-y)*blend;
        node.style.setProperty('--scene-x',x.toFixed(2)+'px');node.style.setProperty('--scene-y',y.toFixed(2)+'px');
      }
    };
    const sync=()=>{
      cancelAnimationFrame(raf);previous=0;reset();
      if(reduced.matches||document.hidden){ctx.clearRect(0,0,width,height);return;}
      size();if(fine.matches)node.dataset.parallax='active';
      raf=requestAnimationFrame(frame);
    };
    const observer=new ResizeObserver(()=>{if(!reduced.matches&&!document.hidden)size();});
    observer.observe(node);
    window.addEventListener('pointermove',pointer,{passive:true});document.documentElement.addEventListener('pointerleave',center);
    window.addEventListener('blur',center);document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);fine.addEventListener('change',sync);sync();
    return ()=>{
      observer.disconnect();cancelAnimationFrame(raf);reset();ctx.clearRect(0,0,width,height);
      window.removeEventListener('pointermove',pointer);document.documentElement.removeEventListener('pointerleave',center);
      window.removeEventListener('blur',center);document.removeEventListener('visibilitychange',sync);
      reduced.removeEventListener('change',sync);fine.removeEventListener('change',sync);
    };
  },[theme,overview,motion]);
  return <div className={'world-scenery'+(overview?' scenery-overview':'')} aria-hidden="true" ref={scene}>
    <img className="world-landscape" alt="" draggable={false} fetchPriority="high"
      src={siteAsset(theme==='eternal'?'assets/backgrounds/bg-eternal-city.jpg':'assets/backgrounds/bg-snow-bridge.jpg')}/>
    {overview&&motion&&<canvas className="scene-particles" ref={canvas}/>}
  </div>;
}
