import {useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowUpRight, MapPinned, Maximize, Minimize, Search, Swords, UserRound, X} from 'lucide-react';
import type L from 'leaflet';
import type {BossEntry,RegionProgress} from '@shared/contract';
import type {JournalCatalog} from '@shared/journal';
import type {AtlasJump,buildStars} from '../starModel';
import {MarkHint,MapStarTools,PinStar,useStars} from './Stars';
import {layers,type Layer,type MapIndex,type Box} from '../journalMapModel';
import {areaClusters,clusters,fullBounds,kinds,searchWorld,type LayerCounts,type WorldPin} from '../worldAtlasModel';
import {bounds,TerrainFrame,useTerrainMap} from './TerrainFrame';
import {pinCaption,pinInfo} from '../atlasNames';
import type {PointRoute} from '../atlasRoute';
import {RouteCard,RouteContext,usePointRoute} from './AtlasRoute';
import {Guidance} from './Guidance';
import {useTrail,pointLeg} from '../useTrail';
import type {Trail,Waypoint} from '../terrainPath';
import {useMapHint} from './MapHint';
import {buildingIcon} from './BuildingPins';
import {GraceIcon} from './GraceIcon';
import {WikiLink} from './WikiLink';
import {AtlasPointList} from './AtlasPointList';
import {LayerIcon,LayerPanel,LayerSwitch} from './AtlasLayers';
import {quickGroups} from '../atlasCategories';
import type {AtlasLayers} from '../useAtlasLayers';
import '../styles/worldAtlas.css';

type Props={
  regions:RegionProgress[];catalog:JournalCatalog;hasSave:boolean;
  stars:ReturnType<typeof buildStars>;jump:AtlasJump|null;onJumped:()=>void;
  settings:AtlasLayers;all:WorldPin[];db:MapIndex;controls:(counts:LayerCounts)=>ReactNode;
  onRoute:(boss:BossEntry)=>void;
};
type Target={layer:Layer;box?:Box;point?:{x:number;y:number;zoom:number}};
const planes=Object.keys(layers) as Layer[];
const concise:Record<Layer,string>={overworld:'地表',underground:'地下',ashen:'灰城',dlc:'幽影之地'};

const kindLabel=(p:WorldPin)=>p.kind==='guide'?p.category:
  p.kind==='building'||p.kind==='npc'&&p.category!=='NPC'?kinds[p.kind]+' · '+p.category:kinds[p.kind];
function WorldIcon({pin}:{pin:WorldPin}){
  if(pin.kind==='guide')return <LayerIcon name={pin.category} size={16}/>;
  if(pin.kind==='grace')return <GraceIcon unlocked={pin.confirmed!==false} size={26}/>;
  if(pin.icon)return <img src={buildingIcon(pin.icon)} alt="" draggable={false}/>;
  if(pin.kind==='npc')return <UserRound size={17}/>;
  return <Swords size={16}/>;
}

// At the widest zoom, keep one numbered button per region where they fit.
function regionMarkers(map:L.Map,pins:WorldPin[],box:Box){
  if(!pins.length||pins[0].layer==='ashen'||pins.length<45||pins.every(p=>p.starred)
    ||!map.getBounds().contains(bounds(box)))return;
  const groups=areaClusters(pins).map(g=>{
    const {x,y}=map.latLngToLayerPoint([-g.y,g.x]);
    return {g,x,y};
  });
  if(groups.some((p,i)=>groups.slice(0,i).some(q=>Math.hypot(p.x-q.x,p.y-q.y)<36)))return;
  return groups;
}

// Leaflet moves this entire pane while dragging. Only rebuild projected positions
// when the camera comes to rest, rather than rendering hundreds of nodes per frame.
function Markers({map,pins,box,focus,onPick,route,trail}:{map:L.Map;route?:PointRoute;trail?:Trail;pins:WorldPin[];box:Box;focus?:string;onPick:(items:WorldPin[])=>void}){
  const {events,tip}=useMapHint();
  const [revision,update]=useState(0);
  const dragged=useRef(false);
  useLayoutEffect(()=>{
    const refresh=()=>update(v=>v+1);
    const markDrag=()=>{dragged.current=true;};
    map.on('moveend resize',refresh).on('dragstart',markDrag);
    refresh();
    return ()=>{map.off('moveend resize',refresh).off('dragstart',markDrag);};
  },[map]);
  const groups=useMemo(()=>{
    const zoom=map.getZoom(),view=map.getBounds().pad(.12);
    const labels=!focus&&regionMarkers(map,pins,box);
    if(labels)return {labels};
    const markers=clusters(pins.filter(p=>view.contains([-p.y,p.x])),zoom,zoom<2.5,focus).filter(g=>view.contains([-g.y,g.x])).map(g=>{
      const {x,y}=map.latLngToLayerPoint([-g.y,g.x]);
      return {...g,transform:'translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'};
    });
    return {markers};
  },[map,pins,box,focus,revision]);
  const pane=map.getPane('markerPane');
  if(!pane)return null;
  if(groups.labels)return createPortal(<>{tip}{groups.labels.map(({g,x,y})=>
    <button type="button" key={g.name} {...events}
      data-hint={g.name+' · '+g.pins.length+' 处'} aria-label={g.name+' · '+g.pins.length+' 处'}
      className={'world-pin world-region world-cluster leaflet-interactive'+(g.pins.some(p=>p.starred)?' has-star':'')}
      style={{left:x,top:y}} onPointerDown={()=>{dragged.current=false;}}
      onClick={e=>{
        if(dragged.current&&e.detail)return;
        onPick([]);
        map.fitBounds(bounds(fullBounds([g.x,g.y,g.x,g.y],g.pins)),{padding:[36,36],maxZoom:5.5,animate:false});
      }}>
      {g.pins.length}
    </button>)}</>,pane);
  // Keep subpixel positions for the animated line even at overview zoom.
  const origin=map.getPixelOrigin();
  const project=(p:Waypoint)=>map.project([-p.y,p.x]).subtract(origin);
  return createPortal(<>{tip}
    {route&&trail&&<Guidance path={{kind:trail.kind,points:trail.points.map(project)}} unlocked={route.start.confirmed!==false}/>}
    {groups.markers.map(g=>{
    const first=g.pins[0],n=g.pins.length,cluster=n>1;
    const label=cluster?n+' 处标记 · '+g.pins.slice(0,3).map(p=>p.name).join('、')+(n>3?'…':''):
      [first.name,first.category===first.name?'':kindLabel(first),pinInfo(first),first.reference?'参考位置':''].filter(Boolean).join(' · ');
    const active=!cluster&&first.key===focus;
    return <button type="button" key={first.key} aria-label={label} data-hint={cluster?label:pinCaption(first)} {...events}
      className={'leaflet-interactive world-pin world-'+(cluster?'cluster':first.kind)+(active?' selected':'')+(g.pins.some(p=>p.starred)?' has-star':'')}
      style={{transform:g.transform}} onPointerDown={()=>{dragged.current=false;}}
      onDoubleClick={e=>e.stopPropagation()}
      onClick={e=>{
        if(dragged.current&&e.detail)return;
        if(cluster&&map.getZoom()<7&&g.pins.some(p=>Math.hypot(p.x-g.x,p.y-g.y)>.09)){
          onPick([]);map.setView([-g.y,g.x],Math.min(map.getZoom()+1.75,7),{animate:false});
        }else{
          onPick(g.pins);
        }
      }}>
      {cluster?n:<WorldIcon pin={first}/>}
      {!cluster&&first.reference&&<small>◇</small>}
    </button>;
  })}</>,pane);
}

function Finder({pins,onChoose}:{pins:WorldPin[];onChoose:(p:WorldPin)=>void}){
  const [query,setQuery]=useState('');
  const [open,setOpen]=useState(false);
  const results=useRef<HTMLDivElement>(null);
  const matches=useMemo(()=>searchWorld(pins,query),[pins,query]);
  const field=useRef<HTMLInputElement>(null);
  function choose(p:WorldPin){setQuery('');setOpen(false);field.current?.blur();onChoose(p);}
  return <div className="world-finder" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}
    onKeyDown={e=>{if(e.key==='Escape'&&open){setOpen(false);e.stopPropagation();}}}>
    <Search size={16}/>
    <input type="search" aria-label="搜索全部地图" placeholder="搜物品、地点或 NPC" ref={field}
      value={query} onFocus={()=>setOpen(true)} onChange={e=>{setQuery(e.target.value);setOpen(true);results.current?.scrollTo(0,0);}}
      onKeyDown={e=>{
        if(e.key!=='Enter'||e.nativeEvent.isComposing||!matches.length)return;
        e.preventDefault();
        const row=results.current?.querySelector<HTMLButtonElement>('.location-row');
        if(!row){setOpen(true);return;}
        row.focus({preventScroll:true});
        if(row.getAttribute('aria-expanded')!=='true')row.click();
      }}/>
    {open&&query.trim()&&<div className="world-results" ref={results} tabIndex={-1}>
      <p role="status">{matches.length?'找到 '+matches.length+' 处位置':'未找到位置，请换个关键词'}</p>
      <AtlasPointList key={query} pins={matches} pageSize={40} onLocate={choose}
        caption={p=>[p.category!==p.name?kindLabel(p):'',concise[p.layer]].filter(Boolean).join(' · ')}/>
    </div>}
  </div>;
}

export default function WorldAtlas({regions,catalog,hasSave,settings,all,stars,jump,onJumped,controls,onRoute,db}:Props){
  const {edit}=useStars();
  const {placing,setPlacing,onlyStars,setOnlyStars}=settings;
  const {enabled,worldOpen,setWorldOpen,hideDefeated,references,hideKnown}=settings;
  const [target,move]=useState<Target>(()=>{
    const p=jump?.pin;
    return p?{layer:p.layer,point:{x:p.x,y:p.y,zoom:5.5}}:{layer:jump&&stars.points.length?stars.points[0].layer:'overworld'};
  });
  useEffect(()=>{if(jump)onJumped();},[jump]);
  const {layer}=target;
  const terrain=useTerrainMap(layer,true),map=terrain.instance;
  const [expanded,setExpanded]=useState(false);
  const [selected,select]=useState<string[]>(()=>jump?.pin?[jump.pin.key]:[]);
  const context=useMemo(()=>({regions,names:new Map(catalog.regions.map(r=>[r.id,r.name])),
    byId:new Map(catalog.entries.map(e=>[e.id,e]))}),[regions,catalog]);
  const personal=useMemo(()=>stars.points.filter(p=>p.key.startsWith('custom:')),[stars]);
  const starred=useMemo(()=>stars.points.filter(p=>p.layer===layer),[stars,layer]);
  const plane=useMemo(()=>all.filter(p=>p.layer===layer),[all,layer]);
  const counts:LayerCounts={boss:0,grace:0,npc:0,building:0};
  for(const p of plane)if(p.kind!=='guide'&&quickGroups[p.kind].includes(p.category))counts[p.kind]++;
  const available=useMemo(()=>plane.filter(settings.available),[plane,hideDefeated,references,hideKnown]);
  const pins=useMemo(()=>{
    const visible=onlyStars?starred:[...available.filter(p=>enabled.has(p.category)),...personal.filter(p=>p.layer===layer)];
    return visible.map(p=>stars.marked.has(p.key)?{...p,starred:true}:p);
  },[available,enabled,stars,starred,onlyStars,personal,layer]);
  const picked=pins.filter(p=>selected.includes(p.key));
  const pin=picked.length===1?picked[0]:undefined;
  useEffect(()=>{
    if(selected.length&&!picked.length)select([]);
  },[selected.length,picked.length]);
  const routes=useContext(RouteContext);
  const {route,toggle}=usePointRoute(routes,placing?undefined:pin?.key);
  const trail=useTrail(layer,route&&pointLeg(route));
  const extents=useMemo(()=>fullBounds(db.bounds[layer],[...plane,...starred]),[db,plane,starred,layer]);
  const fit=useRef(extents);fit.current=extents;
  const fullButton=useRef<HTMLButtonElement>(null);
  useLayoutEffect(()=>{
    const root=terrain.el.current?.closest('.atlas-inner');
    if(root&&root.getBoundingClientRect().bottom>window.innerHeight)root.scrollIntoView({block:'start'});
  },[terrain.el]);
  function navigate(t:Target){setPlacing(false);select([]);move(t);}
  function reveal(p:WorldPin){
    setPlacing(false);
    if(!onlyStars||!stars.marked.has(p.key)){
      if(p.key.startsWith('custom:'))setOnlyStars(false);
      else settings.reveal(p);
    }
    select([p.key]);
    move({layer:p.layer,point:{x:p.x,y:p.y,zoom:5.5}});
  }
  useEffect(()=>{
    if(!map)return;
    const {point,box}=target;
    if(point)map.setView([-point.y,point.x],point.zoom,{animate:false});
    else map.fitBounds(bounds(box??fit.current),{padding:[24,28],maxZoom:5.5,animate:false});
    // Refitting on rotation or fullscreen should not reset a manually zoomed view.
    if(point||box)return;
    const resize=()=>{
      if(atOverview)map.fitBounds(bounds(fit.current),{padding:[24,28],maxZoom:5.5,animate:false});
    };
    let atOverview=true;
    const moved=()=>{atOverview=map.getBounds().contains(bounds(fit.current));};
    map.on('moveend',moved).on('resize',resize);
    return ()=>{map.off('moveend',moved).off('resize',resize);};
  },[map,target]);

  function fitRoute(){
    if(!map||!route||!trail)return;
    const {start,end}=route;
    const {x:w,y:h}=map.getSize();
    const narrow=w<720;
    map.fitBounds(trail.points.map(p=>[-p.y,p.x] as [number,number]),{
      paddingTopLeft:[narrow?40:395,55],paddingBottomRight:[75,narrow?h*.44+40:55],
      maxZoom:Math.hypot(start.x-end.x,start.y-end.y)<1.25?7:Math.max(6,map.getZoom()),animate:false,
    });
  }
  useEffect(()=>{
    if(!map||!route||!trail)return;
    fitRoute();
    map.on('resize',fitRoute);
    return ()=>{map.off('resize',fitRoute);};
  },[map,route,trail]);

  useEffect(()=>{
    if(!map)return;
    const clear=(event:L.LeafletMouseEvent)=>{
      if((event.originalEvent.target as Element).closest('.world-pin'))return;
      select([]);
      if(placing){
        const {lat,lng:x}=event.latlng,y=-lat;
        if(x<0||x>256||y<0||y>256)return;
        setPlacing(false);
        edit({layer,x,y,onCreate:id=>{
          select([id]);
          move({layer,point:{x,y,zoom:map.getZoom()}});
        }});
      }
    };
    map.on('click',clear);
    return ()=>{map.off('click',clear);};
  },[map,placing,layer,edit,setPlacing]);
  useEffect(()=>{
    if(!expanded)return;
    const exit=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
      setExpanded(false);fullButton.current?.focus({preventScroll:true});
    };
    document.addEventListener('keydown',exit);
    return ()=>document.removeEventListener('keydown',exit);
  },[expanded]);
  const expandLabel=expanded?'退出全屏':'全屏查看';
  return <section className={'atlas-map-sheet world-atlas'+(expanded?' is-expanded':'')+(placing?' placing-pin':'')} aria-label="大地图">
    <nav className="world-nav" aria-label="切换世界地图">
      <div className="world-layers">{planes.map(l=><button type="button" key={l} title={layers[l]}
        aria-pressed={l===layer} onClick={()=>navigate({layer:l})}>{concise[l]}</button>)}</div>
      <LayerSwitch open={worldOpen} onClick={()=>{setOnlyStars(false);setPlacing(false);setWorldOpen(!worldOpen);}}/>
      <label className="world-jump"><MapPinned size={16}/>
        <select value="" aria-label="快速前往地区" onChange={e=>{
          const [l,id]=e.target.value.split('/') as [Layer,string];
          if(id)navigate({layer:l,box:db.regions[id][l]});
        }}>
          <option value="" disabled>快速前往地区</option>
          {planes.map(l=><optgroup label={layers[l]} key={l}>
            {catalog.regions.filter(r=>db.regions[r.id]?.[l]).map(r=>
              <option key={r.id} value={l+'/'+r.id}>{r.id==='leyndell'?(l==='ashen'?'灰城罗德尔':'王城罗德尔'):r.name}</option>)}
          </optgroup>)}
        </select>
      </label>
      <Finder pins={personal.length?[...all,...personal]:all} onChoose={reveal}/>
    </nav>
    <header className="atlas-map-head">
      <h2>{layers[layer]} <small aria-live="polite">{pins.length} 处</small></h2>
      <MapStarTools settings={settings} count={starred.length} activate={()=>{
        navigate({layer:starred.length?layer:stars.points[0]?.layer??layer});
      }}/>
      {!onlyStars&&controls(counts)}
    </header>
    <div className="world-body">
    {worldOpen&&<LayerPanel key={layer} settings={settings} pins={available} onLocate={reveal} selectedKey={pin?.key}
      world hasSave={hasSave} close={()=>setWorldOpen(false)}/>}
    <TerrainFrame terrain={terrain} reset={()=>navigate({layer})} tools={
      <button type="button" title={expandLabel} aria-label={expandLabel} ref={fullButton} onClick={()=>setExpanded(v=>!v)}>
        {expanded?<Minimize size={17}/>:<Maximize size={17}/>}
      </button>
    }>
      <MarkHint placing={placing} empty={onlyStars&&!pins.length}/>
      {!placing&&!onlyStars&&!pins.length&&<p className="map-no-pins">当前没有可见标记，可在「分类图层」中选择。</p>}
      {map&&<Markers map={map} pins={pins} route={route} trail={trail} box={extents} focus={pin?.key} onPick={items=>select(items.map(p=>p.key))}/>}
      {!placing&&!!picked.length&&<aside key={selected.join(',')} className="world-info" aria-label="位置详情"
        onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();select([]);}}}>
        <button type="button" aria-label="关闭位置详情" className="world-close" onClick={()=>select([])}><X size={17}/></button>
        {pin?<><small>{kindLabel(pin)}{pin.reference?' · 参考位置':''}
          {pin.confirmed!==undefined&&(pin.kind==='grace'?(pin.confirmed?' · 已点亮':' · 未点亮'):(pin.confirmed?' · 已击杀':' · 未击杀'))}
          {pin.status?' · '+pin.status:''}</small>
          <h3>{pin.name}</h3>
          {route&&trail&&<RouteCard route={route} trail={trail} toggle={toggle} fit={fitRoute}/>}
          <p>{pinInfo(pin)}</p>
          {pin.note&&<p>{pin.note}</p>}
          {pin.reference&&<p>参照{pin.reference}定位。{pin.kind==='guide'?'此处为附近地标。':''}</p>}
          {pin.kind==='npc'&&<p>实际出现与否取决于当前剧情。</p>}
          <div className="world-actions">
            <PinStar pin={pin}/>
            {pin.boss&&<button type="button" onClick={()=>{settings.reveal(pin);onRoute(pin.boss!);}}>查看分区路线<ArrowUpRight size={15}/></button>}
            {(pin.boss||pin.entry)&&<WikiLink subject={(pin.boss??pin.entry)!} context={context}/>}
          </div>
        </>:<><h3>附近 {picked.length} 处标记</h3>
          <AtlasPointList pins={picked} caption={kindLabel} onLocate={reveal}/>
        </>}
      </aside>}
    </TerrainFrame>
    </div>
    <footer className="map-legend">
      <span>点击数字放大，悬停查看名称</span><span>点击标记查看赐福与路线</span><span>滚轮或双指缩放，拖动平移</span>
      {settings.active('npc')&&<span>NPC 按剧情阶段标注</span>}
      {pins.some(p=>p.reference)&&<span>◇ 参考位置</span>}
    </footer>
  </section>;
}
