import {useEffect, useRef, useState, type ReactNode} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {Crosshair, Minus, Plus} from 'lucide-react';
import {layers, type Layer, type MapIndex, type Box} from '../journalMapModel';
import { siteAsset } from '../runtime';
import {densityShift,tileFile,type TileLevel} from '../mapTerrain';
import {useDisplayDensity} from '../useDisplayDensity';
import '../styles/journalMap.css';

let cache:Promise<MapIndex>|undefined;
export function loadMap(){
  return cache??=fetch(siteAsset('assets/journal-map/index.json')).then(async r=>{
    if(!r.ok)throw new Error();const db:MapIndex=await r.json();
    if(db.version!==1||!db.points||!db.regions)throw new Error();return db;
  }).catch(e=>{cache=undefined;throw e;});
}
export function bounds(box:Box):L.LatLngBounds {return L.latLngBounds([-box[3],box[0]],[-box[1],box[2]]);}
const shell:Box=[0,0,256,256];

/** Both the journal and the full atlas use the same native-pixel tiles and CRS. */
export function useTerrainMap(layer:Layer,keepCentre=false) {
  const el=useRef<HTMLDivElement>(null);
  const density=useDisplayDensity(),shift=densityShift(density);
  const [tilesError,setTilesError]=useState(false),[level,setLevel]=useState(1);
  const [instance,setInstance]=useState<L.Map|null>(null);
  useEffect(()=>{
    if(!el.current)return;
    const m=L.map(el.current,{crs:L.CRS.Simple,attributionControl:false,zoomControl:false,minZoom:0,maxZoom:7,
      zoomSnap:.25,zoomDelta:1,scrollWheelZoom:true,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
      maxBounds:bounds(shell).pad(.05),maxBoundsViscosity:.9}).setView([-128,128],1);
    m.createPane('journalBackdrop').style.zIndex='190';
    setInstance(m);
    const root=el.current;
    const focusWithoutScroll=()=>{if(!root.contains(document.activeElement))root.focus({preventScroll:true});};
    root.addEventListener('mousedown',focusWithoutScroll,true);
    const resize=new ResizeObserver(()=>m.invalidateSize({pan:keepCentre,debounceMoveend:true}));resize.observe(root);
    const changed=()=>setLevel(m.getZoom());m.on('zoomend',changed);
    return ()=>{resize.disconnect();root.removeEventListener('mousedown',focusWithoutScroll,true);m.off('zoomend',changed);m.remove();};
  },[keepCentre]);
  useEffect(()=>{
    if(!instance)return;
    setTilesError(false);
    const base=siteAsset('assets/journal-map/'+layer+'/');
    const bg=L.imageOverlay(base+'overview.webp',bounds(shell),{interactive:false,alt:'',pane:'journalBackdrop'}).addTo(instance);
    const backdrop=bg.getElement();
    if(backdrop)backdrop.draggable=false;
    const hires=L.tileLayer('',{tileSize:1024/(2**shift),minZoom:Math.max(0,2-shift),maxZoom:7,minNativeZoom:4-shift,maxNativeZoom:6-shift,noWrap:true,bounds:bounds(shell),keepBuffer:1,updateWhenIdle:true});
    hires.getTileUrl=({z,x,y})=>siteAsset(tileFile(layer,(z+shift) as TileLevel,x,y));
    hires.on('tileloadstart',e=>{e.tile.draggable=false;});
    hires.addTo(instance);
    const fail=()=>setTilesError(true);
    bg.on('error',fail);hires.on('tileerror',fail);
    return ()=>{bg.off('error',fail);hires.off('tileerror',fail);bg.remove();hires.remove();};
  },[instance,layer,shift]);
  return {el, instance, tilesError, level, density, layer};
}

export function TerrainFrame({terrain,reset,children,tools}:{
  terrain:ReturnType<typeof useTerrainMap>;reset:()=>void;children?:ReactNode;tools?:ReactNode;
}){
  const {el,instance,level,layer,tilesError}=terrain;
  return <div className="jm-frame"><div className="jm-canvas map-pan-surface" role="region" aria-label={layers[layer]+'互动地图'}
    ref={el} onDragStartCapture={e=>e.preventDefault()}/>
    <div className="jm-tools" role="group" aria-label="地图操作">
      <button type="button" aria-label="放大地图" title="放大" disabled={level>=7} onClick={()=>instance?.zoomIn()}><Plus size={17}/></button>
      <button type="button" aria-label="缩小地图" title="缩小" disabled={level<=0} onClick={()=>instance?.zoomOut()}><Minus size={17}/></button>
      <button type="button" aria-label="地图复位" title="适合当前结果" onClick={reset}><Crosshair size={17}/></button>
      {tools}
    </div>
    {children}
    {tilesError&&<span className="jm-tile-error" role="status">部分底图暂未加载</span>}
    <span className="jm-credit">地图 © FromSoftware / Bandai Namco · <a href="https://eldenring.wiki.fextralife.com/Interactive+Map" target="_blank" rel="noreferrer">Fextralife</a> · <a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a></span>
  </div>;
}
