import {useEffect, useRef} from 'react';
import type {ThemeAtmosphere} from '@shared/contract';
import {siteAsset} from '../runtime';

interface Props {theme:ThemeAtmosphere; overview:boolean; motion:boolean;}

function imageCandidates(prefix:string, widths:number[]) {
  return widths.map(width => `${prefix}-${width}.webp ${width}w`).join(', ');
}

export function WorldScenery({theme,overview,motion}:Props){
  const scene=useRef<HTMLDivElement>(null),landscape=useRef<HTMLImageElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const eternal=theme==='eternal';
  const photoBase=siteAsset('assets/backgrounds/'+(eternal?'bg-eternal-city':'bg-snow-bridge'));
  useEffect(()=>{
    const node=scene.current,photo=landscape.current,surface=canvas.current;
    if(!overview||!motion||!node||!photo||!surface)return;
    const ctx=surface.getContext('2d');
    if(!ctx)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
    let width=0,height=0,raf=0,previous=0,seconds=0,aimX=0,aimY=0,x=0,y=0;
    let travelX=0,travelY=0,pixelRatio=1,lastX=0,lastY=0;
    // Reproducible positions keep the two atmospheres steady across a theme switch.
    let seed=theme==='snowfield'?412:785;
    const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    const motes=Array.from({length:32},()=>({u:random(),v:random(),speed:4+random()*9,sway:2+random()*6,
      phase:random()*Math.PI*2,r:.6+random()*.95,alpha:.16+random()*.33}));
    const tint=getComputedStyle(surface).color;
    const size=()=>{
      width=node.clientWidth;height=node.clientHeight;
      pixelRatio=window.devicePixelRatio||1;
      const dpr=Math.min(1.5,pixelRatio);
      surface.width=Math.round(width*dpr);surface.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
      if(!photo.naturalWidth||!width||!height)return;
      // Move within the image's existing cover crop. Never enlarge it for parallax.
      const scale=Math.max(width/photo.naturalWidth,height/photo.naturalHeight);
      const w=Math.ceil(photo.naturalWidth*scale*pixelRatio)/pixelRatio,h=Math.ceil(photo.naturalHeight*scale*pixelRatio)/pixelRatio;
      const [ax,ay]=getComputedStyle(photo).objectPosition.split(' ').map(v=>parseFloat(v)/100);
      const left=Math.round((w-width)*ax*pixelRatio)/pixelRatio,top=Math.round((h-height)*ay*pixelRatio)/pixelRatio;
      travelX=Math.min(8,left,w-width-left);travelY=Math.min(8,top,h-height-top);
      for(const [k,v] of Object.entries({width:w,height:h,left:-left,top:-top}))node.style.setProperty('--photo-'+k,v+'px');
    };
    const pointer=(e:PointerEvent)=>{
      if(!fine.matches||reduced.matches||document.hidden||e.pointerType==='touch')return;
      aimX=(Math.max(0,Math.min(1,e.clientX/Math.max(1,width)))*2-1)*travelX;
      aimY=(Math.max(0,Math.min(1,e.clientY/Math.max(1,height)))*2-1)*travelY;
    };
    const center=()=>{aimX=0;aimY=0;};
    const reset=()=>{
      center();x=0;y=0;lastX=0;lastY=0;delete node.dataset.parallax;
      for(const k of ['width','height','left','top'])node.style.removeProperty('--photo-'+k);
      node.style.removeProperty('--scene-x');node.style.removeProperty('--scene-y');
    };
    const frame=(now:number)=>{
      if(document.hidden||reduced.matches)return;
      raf=requestAnimationFrame(frame);
      if(previous&&now-previous<1000/24)return;
      const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;seconds+=dt;
      ctx.clearRect(0,0,width,height);ctx.fillStyle=tint;
      const count=width<700?20:32;
      for(let i=0;i<count;i++){
        const m=motes[i],px=m.u*width+Math.sin(seconds*.21+m.phase)*m.sway;
        const py=(m.v*(height+8)+seconds*m.speed)%(height+8)-4;
        ctx.globalAlpha=m.alpha;ctx.beginPath();ctx.arc(px,py,m.r,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
      if(fine.matches){
        const blend=1-Math.exp(-dt*6);x+=(aimX-x)*blend;y+=(aimY-y)*blend;
        const snap=(v:number,limit:number)=>Math.round(Math.max(-limit,Math.min(limit,v))*pixelRatio)/pixelRatio;
        const px=snap(x,travelX),py=snap(y,travelY);
        if(px!==lastX){node.style.setProperty('--scene-x',px+'px');lastX=px;}
        if(py!==lastY){node.style.setProperty('--scene-y',py+'px');lastY=py;}
      }
    };
    const sync=()=>{
      cancelAnimationFrame(raf);previous=0;reset();
      if(reduced.matches||document.hidden){ctx.clearRect(0,0,width,height);return;}
      size();if(fine.matches)node.dataset.parallax='active';
      raf=requestAnimationFrame(frame);
    };
    const observer=new ResizeObserver(()=>{if(!reduced.matches&&!document.hidden)size();});
    observer.observe(node);photo.addEventListener('load',size);
    window.addEventListener('pointermove',pointer,{passive:true});document.documentElement.addEventListener('pointerleave',center);
    window.addEventListener('blur',center);document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);fine.addEventListener('change',sync);sync();
    return ()=>{
      observer.disconnect();photo.removeEventListener('load',size);cancelAnimationFrame(raf);reset();ctx.clearRect(0,0,width,height);
      window.removeEventListener('pointermove',pointer);document.documentElement.removeEventListener('pointerleave',center);
      window.removeEventListener('blur',center);document.removeEventListener('visibilitychange',sync);
      reduced.removeEventListener('change',sync);fine.removeEventListener('change',sync);
    };
  },[theme,overview,motion]);
  return <div className={'world-scenery'+(overview?' scenery-overview':'')} aria-hidden="true" ref={scene}>
    <picture className="scenery-picture">
      <source type="image/webp" media="(max-aspect-ratio: 1/1)" sizes="100vh"
        srcSet={imageCandidates(photoBase+'-square',[1280,2560,3840])}/>
      {/* Cover scales a wide image by height below 16:9, including on high-density displays. */}
      <source type="image/webp" sizes="(min-aspect-ratio: 16/9) 100vw, 177.8vh"
        srcSet={imageCandidates(photoBase,[1920,2560,3840,5120,eternal?7680:7516])}/>
      <img ref={landscape} className="world-landscape" alt="" draggable={false} fetchPriority="high"
        src={photoBase+(eternal?'.jpg':'.png')}/>
    </picture>
    {overview&&motion&&<canvas className="scene-particles" ref={canvas}/>}
  </div>;
}
