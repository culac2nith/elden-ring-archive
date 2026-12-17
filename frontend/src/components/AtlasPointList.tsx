import {useId,useLayoutEffect,useRef,useState} from 'react';
import {ChevronDown,LocateFixed,MapPin} from 'lucide-react';
import {pinInfo} from '../atlasNames';
import {layers} from '../journalMapModel';
import type {WorldPin} from '../worldAtlasModel';
import {RoutePreview} from './AtlasRoute';
import {PinStar} from './Stars';

interface Props {
  pins:WorldPin[];
  selectedKey?:string;
  onLocate:(pin:WorldPin)=>void;
  caption?:(pin:WorldPin)=>string;
  pageSize?:number;
}

// Keep a disclosure inside its own list. scrollIntoView would also move the page.
export function revealInList(row:HTMLElement,viewport:HTMLElement){
  const box=row.getBoundingClientRect(),view=viewport.getBoundingClientRect();
  const offset=Math.min(box.top-view.top,Math.max(0,box.bottom-view.bottom));
  if(offset)viewport.scrollTop+=offset;
}

function PointDetails({id,pin:p,onLocate}:{id:string;pin:WorldPin;onLocate:Props['onLocate']}){
  const detail=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const row=detail.current?.parentElement;
    const viewport=row?.closest<HTMLElement>('.filters-scroll,.world-results,.world-info,.guide-card');
    if(row&&viewport)revealInList(row,viewport);
  },[]);
  return <div id={id} className="location-details" ref={detail}>
    <p className="location-context">{layers[p.layer]} · {p.category}</p>
    {p.english&&<p className="location-english" lang="en">{p.english}</p>}
    {p.boss&&<p>建议等级 {p.boss.recommendedLevel.join('–')} · 从「{p.boss.activeRoute.originGraceName}」出发</p>}
    {!p.boss&&<RoutePreview point={p.key}/>}
    {p.note&&<p>{p.note}</p>}
    {p.reference&&<p>以「{p.reference}」为参考，实际位置可能有偏差。</p>}
    {p.kind==='npc'&&<p>人物是否出现取决于当前剧情。</p>}
    <div className="location-actions">
      <button type="button" className="locate-point" onClick={()=>onLocate(p)}>
        <LocateFixed size={15} aria-hidden="true"/>定位
      </button>
      <PinStar pin={p}/>
    </div>
  </div>;
}

export function AtlasPointList({pins,selectedKey,onLocate,caption,pageSize=50}:Props){
  const [expanded,setExpanded]=useState('');
  const [limit,setLimit]=useState(pageSize);
  const prefix=useId();
  return <div className="locations-list">
    {pins.slice(0,limit).map(p=>{
      const open=expanded===p.key;
      const id=prefix+'-'+p.key;
      return <div key={p.key} className="location-entry">
        <button type="button" className="location-row" aria-current={selectedKey===p.key||undefined}
          aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setExpanded(open?'':p.key)}>
          <MapPin size={15} aria-hidden="true"/><span>
            <strong>{p.name}</strong>
            <small>{[caption?.(p),p.reference?'参考位置':'',pinInfo(p)].filter(Boolean).join(' · ')}</small>
          </span><ChevronDown size={15} aria-hidden="true"/>
        </button>
        {open&&<PointDetails id={id} pin={p} onLocate={onLocate}/>}
      </div>;
    })}
    {pins.length>limit&&<button type="button" className="more-locations" onClick={()=>setLimit(n=>n+pageSize)}>
      加载更多 · 已显示 {limit} / {pins.length}
    </button>}
  </div>;
}
