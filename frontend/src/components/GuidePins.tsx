import {useMemo} from 'react';
import {X} from 'lucide-react';
import type {RegionProgress} from '@shared/contract';
import type {JournalCatalog} from '@shared/journal';
import {placeMapPins} from '../mapPinLayout';
import type {WorldPin} from '../worldAtlasModel';
import {WikiLink} from './WikiLink';
import {labelSlots,pinCaption,pinInfo,type LabelPoint} from '../atlasNames';
import {CompletionMark,PinCheck,pinStatus} from './CompletionMark';
import {LayerIcon} from './AtlasLayers';
import {PinStar} from './Stars';

type Point={x:number;y:number};
type Bundle=Point&{pins:WorldPin[]};
export function GuidePins({pins,occupied,plane,choose,showNames,focus}:{
  focus?:string;showNames:boolean;
  pins:WorldPin[];occupied:LabelPoint[];plane:{width:number;height:number};choose:(ids:string[])=>void;
}){
  const bundles=useMemo(()=>{
    const groups:Bundle[]=[];
    const gap=plane.width<520?34:29;
    // The named point selected in the index must stay visible even inside a cluster.
    const selected=pins.find(p=>p.key===focus);
    if(selected)groups.push({x:selected.x,y:selected.y,pins:[selected]});
    for(const p of pins){
      if(p===selected)continue;
      const nearby=groups.find(g=>g.pins[0]!==selected&&Math.hypot((g.x-p.x)*plane.width/100,(g.y-p.y)*plane.height/100)<gap);
      if(nearby)nearby.pins.push(p);
      else groups.push({x:p.x,y:p.y,pins:[p]});
    }
    return placeMapPins(groups,occupied,plane,plane.width<520,25);
  },[pins,occupied,plane,focus]);
  const slots=useMemo(()=>showNames?labelSlots([...bundles.map(({x,y,site})=>({
    x,y,pin:site.pins.length===1?site.pins[0]:undefined,
  })),...occupied],focus,{left:0,top:0,right:plane.width,bottom:plane.height}):null,[showNames,bundles,occupied,focus,plane]);
  return <>{slots&&occupied.map(({x,y,pin,radius=17})=>{
    const side=pin&&slots.get(pin.key);
    if(!pin||!side)return null;
    return <span key={'label/'+pin.key} className="map-name regional-name" aria-hidden="true"
      style={{left:x,top:side==='above'?y-radius-29:y+radius+4}}>{pin.name}</span>;
  })}{bundles.map(({site,x,y,dx,dy})=>{
    const first=site.pins[0],n=site.pins.length;
    const label=(n>1?n+' 处 · ':'')+site.pins.slice(0,3).map(p=>p.name).join('、')+' · '+first.category+
      (n===1?' · '+[pinInfo(first),pinStatus(first)].filter(Boolean).join(' · '):'');
    return <button type="button" key={first.key} className={'marker-guide'+(first.key===focus?' selected':'')} data-starred={site.pins.some(p=>p.starred)||undefined} style={{left:x,top:y}}
      title={label} aria-label={label} onClick={()=>choose(site.pins.map(p=>p.key))}>
      {Math.hypot(dx,dy)>12&&<i style={{width:Math.hypot(dx,dy),transform:'rotate('+Math.atan2(dy,dx)+'rad)'}}/>}
      {n>1?n:<LayerIcon name={first.category} size={15}/>}
      {n===1&&first.reference&&<small>◇</small>}
      {n===1&&pinStatus(first)&&<PinCheck/>}
      {n===1&&<span aria-hidden="true" className={'map-name '+(slots?.get(first.key)??'')}>{pinCaption(first)}</span>}
    </button>;
  })}</>;
}

export function GuideCard({pins,choose,catalog,regions}:{
  pins:WorldPin[];choose:(ids:string[])=>void;catalog:JournalCatalog;regions:RegionProgress[];
}){
  const context=useMemo(()=>({regions,names:new Map(catalog.regions.map(r=>[r.id,r.name])),
    byId:new Map(catalog.entries.map(e=>[e.id,e]))}),[regions,catalog]);
  const pin=pins[0];
  if(!pin)return null;
  return <aside className="guide-card" aria-label="分区位置详情" onPointerDown={e=>e.stopPropagation()}
    onKeyDown={e=>{if(e.key==='Escape')choose([]);}}>
    <button className="guide-close" type="button" aria-label="关闭分区位置详情" onClick={()=>choose([])}><X size={16}/></button>
    {pins.length===1?<><small>{pin.category}</small> {pinStatus(pin)&&<CompletionMark label={pinStatus(pin)!}/>}
      <h3>{pin.name}</h3>
      {pin.reference&&<p>◇ 参考位置 · {pin.reference}</p>}
      <p>{pinInfo(pin)}</p>
      {pin.note&&<p>{pin.note}</p>}
      <div className="tactic-links"><PinStar pin={pin}/>{pin.entry&&<WikiLink subject={pin.entry} context={context}/>}</div>
    </>:<><h3>附近 {pins.length} 处标记</h3>
      {pins.map(p=><button key={p.key} type="button" className="guide-near" onClick={()=>choose([p.key])}>
        <span>{p.name}{p.category!==p.name&&' · '+p.category}{p.reference?' ◇':''}<span className="site-info">{pinInfo(p)}</span></span>
      </button>)}</>}
  </aside>;
}
