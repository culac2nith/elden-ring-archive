import {useMemo, useState} from 'react';
import type {Building} from '../mapTerrain';
import {siteAsset} from '../runtime';

type Point = {x:number; y:number};
type Size = {width:number; height:number};
interface Props {
  buildings:Building[];
  occupied:Point[];
  compact:boolean;
  plane:Size;
  stage:{w:number;h:number};
  pan:Point;
}

export function buildingIcon(icon:string) {
  return siteAsset('assets/journal-map/buildings/'+icon+'.png');
}

// Try the surveyed position first. If a grace or boss covers it, find the nearest
// clear space for the artwork and keep a line back to the exact map position.
function placeBuildings(buildings:Building[], occupied:Point[], plane:Size, compact:boolean) {
  const size=compact ? 22 : Math.round(Math.min(46,Math.max(28,18+plane.width/37)));
  const gap=size/2+(compact?10:13);
  const reserved=occupied.map(p=>({...p,radius:compact?10:13}));
  return buildings.map(site=>{
    const x=site.x*plane.width/100, y=site.y*plane.height/100;
    let best={x,y}, bestScore=Infinity;
    for (let radius=0; radius<=gap*2.7 && radius<bestScore; radius+=gap/3) {
      for (let i=0; i<(radius ? 24 : 1); i++) {
        const angle=i*Math.PI/12;
        const px=x+Math.sin(angle)*radius, py=y-Math.cos(angle)*radius;
        const edge=Math.min(px,py,plane.width-px,plane.height-py);
        if (edge<0) continue;
        let score=radius+Math.max(0,size*.4-edge);
        for (const p of reserved) {
          const dx=Math.abs(p.x-px),dy=Math.abs(p.y-py);
          const gapToPin=Math.max(dx,dy)-p.radius;
          if (gapToPin<1) {
            score=Infinity;
            break;
          }
          const overlap=size*.46+p.radius-Math.hypot(dx,dy);
          if (overlap>0) score+=overlap*overlap;
          if (score>=bestScore) break;
        }
        if (score<bestScore) {
          best={x:px,y:py};
          bestScore=score;
        }
      }
    }
    reserved.push({...best,radius:size/2});
    return {site, size, ...best, dx:x-best.x, dy:y-best.y};
  });
}

export function BuildingPins({buildings,occupied,compact,plane,stage,pan}:Props) {
  const [active,setActive]=useState<string | null>(null);
  const pins=useMemo(()=>placeBuildings(buildings,occupied,plane,compact),[buildings,occupied,plane,compact]);
  const current=pins.find(p=>p.site.id===active);
  const viewportLeft=(plane.width-stage.w)/2-pan.x;
  const viewportTop=(plane.height-stage.h)/2-pan.y;
  const showBelow=current && current.y-viewportTop<current.size/2+42;
  return <>
    {pins.map(({site,x,y,dx,dy,size})=>{
      const show=()=>setActive(site.id);
      const hide=()=>setActive(id=>id===site.id ? null : id);
      return <button type="button" key={site.id} className="marker-building"
        aria-label={site.name+' · 建筑'} data-building={site.id}
        style={{left:x,top:y,width:size,height:size}}
        onPointerEnter={e=>{if(e.pointerType==='mouse')show();}}
        onPointerLeave={e=>{if(e.pointerType==='mouse')hide();}}
        onFocus={show} onBlur={hide} onClick={show}
        onKeyDown={e=>{if(e.key==='Escape')hide();}}>
        {(dx!==0 || dy!==0) && <i aria-hidden="true"
          style={{width:Math.hypot(dx,dy),transform:'rotate('+Math.atan2(dy,dx)+'rad)'}}/>}
        <img src={buildingIcon(site.icon)} draggable={false} alt=""/>
      </button>;
    })}
    {current && <span className={'marker-tooltip building-name'+(showBelow?' below':'')} role="tooltip"
      style={{left:Math.max(viewportLeft+94,Math.min(current.x,viewportLeft+stage.w-94)),
        top:current.y+(showBelow?1:-1)*(current.size/2+7)}}>
      {current.site.name}
    </span>}
  </>;
}
