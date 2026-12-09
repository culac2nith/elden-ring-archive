import {useModalDialog,clickedBackdrop} from './useModalDialog';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Check, Crosshair, MapPin, Minus, Plus, X } from 'lucide-react';
import type { Edition } from '@shared/journal';
import { done } from '../journalModel';
import { defaultLayer, layers, mapStatus, regionBox, spatialResults, type Box, type Layer, type MapIndex, type MapTarget, type Pin } from '../journalMapModel';
import { siteAsset } from '../runtime';
import {densityShift,tileFile,type TileLevel} from '../mapTerrain';
import {useDisplayDensity} from '../useDisplayDensity';
import {GraceIcon,graceSprite} from './GraceIcon';
import '../styles/journalMap.css';

let cache:Promise<MapIndex>|undefined;
function loadMap(){
  return cache??=fetch(siteAsset('assets/journal-map/index.json')).then(async r=>{
    if(!r.ok)throw new Error();const db:MapIndex=await r.json();
    if(db.version!==1||!db.points||!db.regions)throw new Error();return db;
  }).catch(e=>{cache=undefined;throw e;});
}
function bounds(box:Box):L.LatLngBounds {return L.latLngBounds([-box[3],box[0]],[-box[1],box[2]]);}
const shell:Box=[0,0,256,256];
function graceMarker(count:number,unlit:boolean,verified:boolean,reference:boolean):HTMLElement{
  const wrapper=document.createElement('span');
  const image=document.createElement('img');image.src=graceSprite;image.alt='';image.draggable=false;
  image.className='grace-icon'+(unlit?' is-unlit':'');wrapper.append(image);
  const badge=(text:string,side=false)=>{const b=document.createElement('small');b.className='jm-grace-badge'+(side?' jm-grace-ref-badge':'');b.textContent=text;wrapper.append(b);};
  if(count>1)badge(String(count));
  else{
    if(verified)badge('✓');
    if(reference)badge('◇',verified);
  }
  return wrapper;
}
function MapCanvas({layer,pins,box,viewKey,onPick}:{layer:Layer;pins:Pin[];box:Box;viewKey:string;onPick:(p:Pin[])=>void}){
  const density=useDisplayDensity(),shift=densityShift(density);
  const singleZoom=Math.min(5.5,Math.max(4,6-Math.log2(Math.max(1,density))));
  const el=useRef<HTMLDivElement>(null), map=useRef<L.Map|null>(null), pick=useRef(onPick);
  const reset=useRef<()=>void>(()=>{});pick.current=onPick;
  const [tilesError,setTilesError]=useState(false),[level,setLevel]=useState(1);
  const latest=useRef({pins,box});latest.current={pins,box};
  const previousFit=useRef('');
  const [instance,setInstance]=useState<L.Map|null>(null);
  useEffect(()=>{
    if(!el.current)return;
    const m=L.map(el.current,{crs:L.CRS.Simple,attributionControl:false,zoomControl:false,minZoom:0,maxZoom:7,
      zoomSnap:.25,zoomDelta:1,scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
      maxBounds:bounds(shell).pad(.05),maxBoundsViscosity:.9}).setView([-128,128],1);
    m.createPane('journalBackdrop').style.zIndex='190';
    map.current=m;setInstance(m);
    const root=el.current;
    const focusWithoutScroll=()=>{if(!root.contains(document.activeElement))root.focus({preventScroll:true});};
    const focusWheel=()=>m.scrollWheelZoom.enable();
    const leave=(e:FocusEvent)=>{if(!root.contains(e.relatedTarget as Node|null))m.scrollWheelZoom.disable();};
    root.addEventListener('mousedown',focusWithoutScroll,true);root.addEventListener('focusin',focusWheel);root.addEventListener('focusout',leave);
    const resize=new ResizeObserver(()=>m.invalidateSize({pan:false,debounceMoveend:true}));resize.observe(root);
    const changed=()=>setLevel(m.getZoom());m.on('zoomend',changed);
    return ()=>{resize.disconnect();root.removeEventListener('mousedown',focusWithoutScroll,true);root.removeEventListener('focusin',focusWheel);root.removeEventListener('focusout',leave);m.off('zoomend',changed);m.remove();map.current=null;previousFit.current='';};
  },[]);
  useEffect(()=>{
    if(!instance)return;
    setTilesError(false);
    const base=siteAsset('assets/journal-map/'+layer+'/');
    const bg=L.imageOverlay(base+'overview.webp',bounds(shell),{interactive:false,alt:'',pane:'journalBackdrop'}).addTo(instance);
    const hires=L.tileLayer('',{tileSize:1024/(2**shift),minZoom:Math.max(0,2-shift),maxZoom:7,minNativeZoom:4-shift,maxNativeZoom:6-shift,noWrap:true,bounds:bounds(shell),keepBuffer:1,updateWhenIdle:true});
    hires.getTileUrl=({z,x,y})=>siteAsset(tileFile(layer,(z+shift) as TileLevel,x,y));
    hires.addTo(instance);
    const fail=()=>setTilesError(true);
    bg.on('error',fail);hires.on('tileerror',fail);
    return ()=>{bg.off('error',fail);hires.off('tileerror',fail);bg.remove();hires.remove();};
  },[instance,layer,shift]);
  useEffect(()=>{
    if(!instance)return;
    const fit=()=>{
      const {pins:values,box:b}=latest.current;
      const bb=values.length?L.latLngBounds(values.map(p=>[-p.y,p.x] as L.LatLngTuple)):bounds(b);
      if(values.length===1||bb.getNorthEast().equals(bb.getSouthWest()))instance.setView(bb.getCenter(),singleZoom,{animate:false});
      else instance.fitBounds(bb,{padding:[26,26],maxZoom:values.length?singleZoom:4,animate:false});
      setLevel(instance.getZoom());
    };
    reset.current=fit;
    if(previousFit.current!==viewKey+'|'+layer){previousFit.current=viewKey+'|'+layer;fit();}
  },[instance,layer,viewKey,singleZoom]);
  useEffect(()=>{
    if(!instance)return;
    const overlay=L.layerGroup().addTo(instance);
    function redraw(){
      if(!instance)return;
      overlay.clearLayers();const zoom=instance.getZoom(),visible=instance.getBounds().pad(.1);
      type Group={pins:Pin[];x:number;y:number};const groups=new Map<string,Group>();
      for(const p of pins){
        if(!visible.contains([-p.y,p.x]))continue;
        const px=instance.project([-p.y,p.x],zoom),size=zoom>=6?28:43;
        const key=Math.floor(px.x/size)+','+Math.floor(px.y/size);
        const g=groups.get(key)??{pins:[],x:0,y:0};g.pins.push(p);g.x+=p.x;g.y+=p.y;groups.set(key,g);
      }
      for(const g of groups.values()){
        const n=g.pins.length,first=g.pins[0],cluster=n>1,allDone=g.pins.every(p=>done(p.target.status));
        const grace=g.pins.every(p=>p.grace);
        // A nearby grace can locate a collectible without saying anything about that grace's save flag.
        const unlit=grace&&g.pins.every(p=>p.target.kind==='grace'&&!p.ref&&p.target.status==='open');
        const html=grace?graceMarker(n,unlit,allDone,first.ref):cluster?String(n):allDone?'✓':first.ref?'◇':'●';
        const size=cluster?32:grace?28:24;
        const classes=['jm-symbol',cluster?'jm-cluster':first.ref?'jm-ref':'jm-pin',grace?'jm-grace':'',allDone?'jm-done':''].join(' ');
        const icon=L.divIcon({className:classes,html,iconSize:[size,size],iconAnchor:[size/2,size/2]});
        const label=cluster?n+' 条位置记录':first.target.name+' · '+(first.ref?(grace?'参考赐福':'参考地标'):(grace?'赐福位置':'记录位置'));
        const marker=L.marker([-g.y/n,g.x/n],{icon,title:label,keyboard:true,autoPanOnFocus:false,riseOnHover:true}).addTo(overlay);
        const element=marker.getElement();element?.setAttribute('aria-label',label);
        element?.addEventListener('mousedown',e=>e.stopPropagation());
        marker.on('click',()=>{
          pick.current(g.pins);
          if(cluster&&zoom<7){
            const b=L.latLngBounds(g.pins.map(p=>[-p.y,p.x] as L.LatLngTuple));
            if(b.getEast()-b.getWest()>0.05||b.getNorth()-b.getSouth()>0.05)
              instance.fitBounds(b,{padding:[46,46],maxZoom:Math.min(zoom+2,7),animate:false});
          }
        });
      }
    }
    redraw();instance.on('moveend',redraw);
    return ()=>{instance.off('moveend',redraw);overlay.remove();};
  },[instance,pins]);
  return <div className="jm-frame"><div className="jm-canvas" role="region" aria-label={layers[layer]+'互动地图'} ref={el}/>
    <div className="jm-tools" role="group" aria-label="地图操作">
      <button type="button" aria-label="放大地图" title="放大" disabled={level>=7} onClick={()=>map.current?.zoomIn()}><Plus size={17}/></button>
      <button type="button" aria-label="缩小地图" title="缩小" disabled={level<=0} onClick={()=>map.current?.zoomOut()}><Minus size={17}/></button>
      <button type="button" aria-label="地图复位" title="适合当前结果" onClick={()=>reset.current()}><Crosshair size={17}/></button>
    </div>
    {tilesError&&<span className="jm-tile-error" role="status">部分底图暂未加载</span>}
    <span className="jm-credit">地图 © FromSoftware / Bandai Namco · <a href="https://eldenring.wiki.fextralife.com/Interactive+Map" target="_blank" rel="noreferrer">Fextralife</a> · <a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a></span>
  </div>;
}

export function MapDialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
  const dialog=useModalDialog(true);
  return <dialog className="jm-dialog" ref={dialog} aria-label={title+'的地图'} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(clickedBackdrop(e))onClose();}}>
    <header><div><small>条目地图</small><h2>{title}</h2></div><button type="button" className="jm-close" onClick={onClose} aria-label="关闭条目地图"><X size={20}/></button></header>{children}
  </dialog>;
}
interface Props{
  targets:MapTarget[];region:string;edition:Edition;viewKey:string;names:Map<string,string>;
  individual?:boolean;conditions?:boolean;onReveal?:(owner:string)=>void;
}
function DataMap({targets,region,edition,viewKey,names,individual,conditions,onReveal,db}:Props&{db:MapIndex}){
  const data=useMemo(()=>spatialResults(db,targets,region),[db,targets,region]);
  const [choice,setChoice]=useState<{key:string;layer:Layer}|null>(null);
  const layer=choice?.key===viewKey?choice.layer:defaultLayer(edition,data.pins,data.regions,db);
  const inLayer=useMemo(()=>data.pins.filter(p=>p.layer===layer),[data,layer]);
  const available=(Object.keys(layers) as Layer[]).filter(l=>(edition==='base'?l!=='dlc':l==='dlc')||data.pins.some(p=>p.layer===l));
  const [picked,setPicked]=useState<{key:string;ids:Set<string>}|null>(null);
  const id=viewKey+'|'+layer;
  const [limit,setLimit]=useState(12),[missingLimit,setMissingLimit]=useState(16);
  const active=picked?.key===id?inLayer.filter(p=>picked.ids.has(p.key)):[];
  function select(points:Pin[]){setPicked({key:id,ids:new Set(points.map(p=>p.key))});setLimit(12);}
  const fallback=regionBox(db,region==='all'?data.regions:[region],layer);
  const nonspatial=(individual||region==='roundtable')&&!data.pins.length&&(!data.regions.length||data.regions.every(r=>r==='roundtable'));
  const details=individual?Array.from(new Set(targets.flatMap(t=>t.locations.map(l=>[names.get(l.region),l.place,l.method].filter(Boolean).join(' · '))))):[];
  const mainPlace=individual&&targets.length===1&&targets[0].locations.length===1?targets[0].locations[0]:undefined;
  return <section className="jm-panel" aria-label={individual?'条目地点':'筛选结果地图'}>
    <div className="jm-summary"><strong>{mainPlace?.place||(individual?'获取与探索地点':'筛选结果地图')}</strong><span aria-live="polite">可定位 {data.located} / {targets.length} {conditions?'项成就条件':'项'}</span></div>
    {!targets.length?<p className="jm-notice">当前筛选没有结果。</p>:nonspatial?<p className="jm-notice">{data.regions.includes('roundtable')?'圆桌厅堂属于独立场景，世界地图上没有对应点位。':'这项条件没有可定位的世界地图点位。'}</p>:<>
      <div className="jm-layers" role="group" aria-label="地图图层">{available.map(l=><button type="button" key={l} aria-pressed={l===layer} onClick={()=>setChoice({key:viewKey,layer:l})}>{layers[l]}</button>)}</div>
      {!inLayer.length&&<p className="jm-notice">{data.pins.length?'当前图层没有匹配点位，可切换其他图层。':fallback?'目前只有地点说明，地图展示相应地区的范围。':'目前只有地点说明，没有可靠坐标。'}</p>}
      <MapCanvas layer={layer} pins={inLayer} box={fallback??db.bounds[layer]} viewKey={viewKey} onPick={select}/>
      <div className="jm-legend">{inLayer.some(p=>p.grace)&&<span><GraceIcon unlocked size={18}/>赐福</span>}<span><i className="jm-dot"/>记录位置</span><span><i className="jm-diamond"/>参考地标</span>{targets.some(t=>t.status!=='static')&&<span><Check size={13}/>已完成或持有</span>}<small>点击标记查看详情</small></div>
      {!!active.length&&<div className="jm-picked"><div className="jm-picked-head"><strong>选中位置 · {active.length} 条记录</strong><button type="button" onClick={()=>setPicked(null)} aria-label="清除地图选中位置"><X size={15}/></button></div>
        <ul>{active.slice(0,limit).map(p=><li key={p.key}><div><b>{p.target.name}</b><small>{[names.get(p.region),p.ref?(p.grace?'参考赐福 · ':'参考地标 · ')+p.label:p.target.group==='强化材料'?p.label:p.target.group,mapStatus[p.target.status]].filter(Boolean).join(' · ')}</small></div>
          {onReveal&&<button type="button" className="jm-text-btn" onClick={()=>onReveal(p.target.owner)}>查看条目</button>}</li>)}</ul>
        {active.length>limit&&<button className="jm-text-btn" type="button" onClick={()=>setLimit(v=>v+24)}>显示更多位置</button>}</div>}
    </>}
    {individual&&details.length>0&&<details className="jm-location-notes" open={!data.located||undefined}><summary>查看地点说明（{details.length}）</summary><ul>{details.map(t=><li key={t}>{t}</li>)}</ul></details>}
    {!individual&&data.unplaced.length>0&&<details className="jm-location-notes"><summary>仅有地点说明（{data.unplaced.length} 项）</summary><ul>{data.unplaced.slice(0,missingLimit).map(t=><li key={t.id}><button type="button" className="jm-text-btn" onClick={()=>onReveal?.(t.owner)}>{t.name}</button>　{t.locations.filter(l=>region==='all'||l.region===region).map(l=>l.place).slice(0,2).join(' / ')}</li>)}</ul>
      {missingLimit<data.unplaced.length&&<button className="jm-text-btn" type="button" onClick={()=>setMissingLimit(v=>v+30)}>显示更多条目</button>}</details>}
  </section>;
}
export function JournalMap(props:Props){
  const [db,setDb]=useState<MapIndex|null>(null),[err,setErr]=useState(false),[attempt,setAttempt]=useState(0);
  const retry=useCallback(()=>setAttempt(v=>v+1),[]);
  useEffect(()=>{let alive=true;setErr(false);loadMap().then(x=>{if(alive)setDb(x);},()=>{if(alive)setErr(true);});return()=>{alive=false;};},[attempt]);
  return db?<DataMap {...props} db={db}/>:<div className="jm-notice" role="status"><MapPin size={15}/> {err?<><span>地图索引暂时无法读取。</span> <button type="button" onClick={retry}>重新加载地图</button></>:'正在载入地图…'}</div>;
}
