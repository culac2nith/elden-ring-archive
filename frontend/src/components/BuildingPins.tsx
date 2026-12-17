import {useState} from 'react';
import type {BuildingLayout} from '../mapPinLayout';
import {siteAsset} from '../runtime';

type Point = {x:number; y:number};
type Size = {width:number; height:number};
interface Props {
  focus?:string;
  pins:BuildingLayout;marked:ReadonlyMap<string,unknown>;choose:(ids:string[])=>void;
  plane:Size;
  stage:{w:number;h:number};
  pan:Point;
}

export function buildingIcon(icon:string) {
  return siteAsset('assets/journal-map/buildings/'+icon+'.png');
}

export function BuildingPins({focus,pins,plane,stage,pan,marked,choose}:Props) {
  const [active,setActive]=useState<string | null>(null);
  const current=pins.find(p=>p.site.id===active);
  const viewportLeft=(plane.width-stage.w)/2-pan.x;
  const viewportTop=(plane.height-stage.h)/2-pan.y;
  const showBelow=current && current.y-viewportTop<current.size/2+42;
  return <>
    {pins.map(({site,x,y,dx,dy,size})=>{
      const show=()=>setActive(site.id);
      const hide=()=>setActive(id=>id===site.id ? null : id);
      return <button type="button" key={site.id} className="marker-building"
        aria-label={site.name+' · 建筑'} data-building={site.id} data-located={focus==='building/'+site.id||undefined}
        style={{left:x,top:y,width:size,height:size}}
        onPointerEnter={e=>{if(e.pointerType==='mouse')show();}}
        onPointerLeave={e=>{if(e.pointerType==='mouse')hide();}}
        data-starred={marked.has('building/'+site.id)||undefined}
        onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))show();}} onBlur={hide} onClick={()=>{hide();choose(['building/'+site.id]);}}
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
