import {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {UserRound} from 'lucide-react';
import {npcGroups, placeMapPins, type BuildingLayout} from '../mapPinLayout';
import type {NpcLocation} from '../mapTerrain';

type Point={x:number;y:number};
interface Props {
  locations:NpcLocation[];marked:ReadonlyMap<string,unknown>;choose:(ids:string[])=>void;
  buildings:BuildingLayout;
  occupied:Point[];
  compact:boolean;
  plane:{width:number;height:number};
  stage:{w:number;h:number};
  pan:Point;
}
const labels:Record<NpcLocation['kind'],string>={
  npc:'人物',merchant:'商人',invasion:'入侵',hostile:'敌对',sign:'召唤记号',reference:'支线参考',
};

export function NpcPins({locations,buildings,occupied,compact,plane,stage,pan,marked,choose}:Props) {
  const [active,setActive]=useState<string|null>(null);
  const tip=useRef<HTMLDivElement>(null);
  const pins=useMemo(()=>{
    const obstacles=[...occupied,...buildings.map(p=>({x:p.x,y:p.y,radius:p.size/2}))];
    return placeMapPins(npcGroups(locations,plane,compact),obstacles,plane,compact,compact?22:24);
  },[locations,buildings,occupied,plane,compact]);
  const current=pins.find(p=>p.site.members.some(m=>m.id===active));

  // Account for multi-character tooltips and pins near the edge of a panned sheet.
  useLayoutEffect(()=>{
    const node=tip.current;
    if(!node||!current)return;
    const left=(plane.width-stage.w)/2-pan.x,top=(plane.height-stage.h)/2-pan.y;
    const x=current.x-left,y=current.y-top;
    const gap=current.size/2+8;
    const w=node.offsetWidth,h=node.offsetHeight;
    const above=y-gap-h;
    node.style.left=left+Math.max(6,Math.min(x-w/2,stage.w-w-6))+'px';
    node.style.top=top+Math.max(6,Math.min(above>=6?above:y+gap,stage.h-h-6))+'px';
  },[current,stage,pan,plane]);

  return <>
    {pins.map(({site:{members},size,x,y,dx,dy})=>{
      const id=members[0].id;
      const show=()=>setActive(id);
      const hide=()=>setActive(previous=>previous===id?null:previous);
      const label=members.map(m=>m.name+' · '+labels[m.kind]+' · '+m.place).join('，');
      return <button key={id} type="button" className="marker-npc"
        aria-label={'NPC · '+label} data-npc={members.map(m=>m.id).join(' ')}
        style={{left:x,top:y,width:size,height:size}}
        onPointerEnter={e=>{if(e.pointerType==='mouse')show();}}
        onPointerLeave={e=>{if(e.pointerType==='mouse')hide();}}
        data-starred={members.some(m=>marked.has('npc/'+m.id))||undefined}
        onFocus={show} onBlur={hide} onClick={()=>{show();choose(members.map(m=>'npc/'+m.id));}}
        onKeyDown={e=>{if(e.key==='Escape')hide();}}>
        {(dx!==0||dy!==0)&&<i aria-hidden="true" style={{width:Math.hypot(dx,dy),
          transform:'rotate('+Math.atan2(dy,dx)+'rad)'}}/>}
        <span aria-hidden="true"><UserRound size={compact?14:16} strokeWidth={2.1}/></span>
        {members.length>1&&<small aria-hidden="true">{members.length}</small>}
      </button>;
    })}
    {current&&<div role="tooltip" className="marker-tooltip npc-tip" ref={tip}
      style={{maxWidth:Math.min(252,stage.w-12)}}>
      {current.site.members.map(m=><div key={m.id}>
        <strong>{m.name}</strong><span>{labels[m.kind]}</span>
        <small>{m.place}</small>
      </div>)}
    </div>}
  </>;
}
