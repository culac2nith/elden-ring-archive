import { hosted, siteAsset } from '../runtime';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ChevronDown, Crosshair, Globe2, Map as MapIcon, Minus, Plus, Swords, Sparkles, UserRound } from 'lucide-react';
import type {JournalCatalog} from '@shared/journal';
import type {SaveAnalysisPayload} from '@shared/contract';
import {bossStar,type AtlasJump} from '../starModel';
import {MarkHint,MapStarTools,StarButton,useStars} from './Stars';
import type {LayerCounts,WorldPin} from '../worldAtlasModel';
import type { BossEntry, GracePoint, RegionProgress } from '@shared/contract';
import { GraceIcon } from './GraceIcon';
import {AtlasTerrain} from './AtlasTerrain';
import {BuildingPins,buildingIcon} from './BuildingPins';
import {NpcPins} from './NpcPins';
import {createAtlasRoutes} from '../atlasRoute';
import {useMapHint} from './MapHint';
import {Guidance,RouteCard,RouteContext,usePointRoute} from './AtlasRoute';
import {placeBuildings,placeNpcs} from '../mapPinLayout';
import {atlasSheet,nearbyGraces} from '../mapTerrain';
import {useDisplayDensity} from '../useDisplayDensity';
import {ArchiveCover} from './ArchiveCover';
import {WikiLink} from './WikiLink';
import {revealInList} from './AtlasPointList';
import {GuideCard,GuidePins} from './GuidePins';
import {LayerPanel,LayerSwitch} from './AtlasLayers';
import {bossCategory,buildingCategory,npcCategory,quickGroups} from '../atlasCategories';
import {useAtlasGuides,useAtlasLayers} from '../useAtlasLayers';

const WorldAtlas=lazy(()=>import('./WorldAtlas'));

interface AtlasViewProps {
  world:boolean;
  onMode:(world:boolean)=>void;
  catalog:JournalCatalog|null;
  catalogError:string;
  reloadCatalog:()=>void;
  payload:SaveAnalysisPayload;jump:AtlasJump|null;onJumped:()=>void;
  saveControls: ReactNode;
  regions: RegionProgress[];
  selectedRegionId: string;
  selectedBossId: string | null;
  playerLevel: number | null;
  onSelectRegion: (regionId: string) => void;
  onSelectBoss: (bossId: string | null) => void;
  onAskAdvisor: (prompt: string, regionId: string, bossId: string) => void;
}

const initialView = {zoom:1, x:0, y:0};
const minZoom = .85, maxZoom = 2.8;
function zoomAt(view:typeof initialView, requested:number, x=0, y=0) {
  const zoom = Math.max(minZoom,Math.min(maxZoom,requested));
  if (zoom===view.zoom) return view;
  const ratio = zoom/view.zoom;
  // x and y are measured from the centre of the stage, just like the map's pan.
  return {zoom, x:x+(view.x-x)*ratio, y:y+(view.y-y)*ratio};
}

export function AtlasView({
  saveControls,
  regions,
  selectedRegionId,
  selectedBossId,
  playerLevel,
  world, onMode, catalog, catalogError, reloadCatalog, payload, jump, onJumped,
  onSelectRegion,
  onSelectBoss,
  onAskAdvisor,
}: AtlasViewProps) {
  const graceFlagsReadable=payload.journal.readable;
  const settings=useAtlasLayers(!!jump);
  const {onlyStars,placing,setPlacing,setOnlyStars}=settings;
  const {edit,byId}=useStars();
  const guides=useAtlasGuides(catalog,payload);
  const {enabled,active,change,regionalOpen,setRegionalOpen,hideDefeated,setHideDefeated}=settings;
  const showBosses=!onlyStars&&active('boss'),showGraces=!onlyStars&&active('grace'),
    showBuildings=!onlyStars&&active('building'),showNpcs=!onlyStars&&active('npc');
  const [npcId,setNpcId]=useState('');
  const [chosen,setChosen]=useState<string[]>([]);
  function choose(ids:string[]){
    if(ids.length&&selectedBossId)onSelectBoss(null);
    setChosen(ids);
  }
  const [expandedBoss,setExpandedBoss]=useState<string|null>(null);
  const bossPreview=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const row=bossPreview.current?.parentElement;
    const list=row?.closest<HTMLElement>('.roster-list');
    if(row&&list)revealInList(row,list);
  },[expandedBoss]);
  const [hoveredBossId, setHoveredBossId] = useState<string | null>(null);
  const {events:hintEvents,tip}=useMapHint();

  const density=useDisplayDensity();
  const [tileFailure,setTileFailure]=useState<string|null>(null);
  const [view, setView] = useState(initialView);
  const {zoom} = view;
  const dragRef = useRef<{id:number; x:number; y:number}|null>(null);
  const didPan = useRef(false);

  const railRef=useRef<HTMLElement>(null);
  const tacticsTitle=useRef<HTMLHeadingElement>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 820, h: 640 });

  const region = useMemo(
    () => regions.find((r) => r.id === selectedRegionId) ?? regions[0] ?? null,
    [regions, selectedRegionId],
  );

  const roster = useMemo(() => {
    if (!region) return [];
    const sorted = [...region.bosses].sort((a, b) => a.displayNumber - b.displayNumber);
    return hideDefeated ? sorted.filter((b) => !b.defeated) : sorted;
  }, [region, hideDefeated]);

  const visibleBosses=useMemo(()=>roster.filter(b=>enabled.has(bossCategory(b))),[roster,enabled]);
  const selectedBoss: BossEntry | null = useMemo(() => {
    if (!region || !selectedBossId) return null;
    return region.bosses.find((b) => b.id === selectedBossId) ?? null;
  }, [region, selectedBossId]);
  const routeVisible=!placing&&!chosen.length&&showBosses&&!!selectedBoss&&visibleBosses.includes(selectedBoss);

  useEffect(() => {
    const rail=railRef.current, tab=rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(rail && tab){
      const r=rail.getBoundingClientRect(),t=tab.getBoundingClientRect();
      if(t.left<r.left||t.right>r.right)rail.scrollLeft+=t.left-r.left-(r.width-t.width)/2;
    }
    dragRef.current=null;
    setView(initialView);
    choose([]);
    setNpcId('');
    setExpandedBoss(null);
    setPlacing(false);
    setHoveredBossId(null);
  }, [selectedRegionId, region?.id, world]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageSize({ w: entry.contentRect.width, h: entry.contentRect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [region?.id, world]);

  const sheet=useMemo(()=>atlasSheet(region?.id??''),[region?.id]);
  const routes=useMemo(()=>{
    const resolve=createAtlasRoutes(guides.all,regions,guides.stars.points);
    return world?resolve:(key:string,lit=false)=>resolve(key,lit,sheet.frame);
  },[guides.all,regions,guides.stars.points,world,sheet]);
  const sheetDims = useMemo(() => {
    const mapW = region?.mapWidth || 760;
    const mapH = region?.mapHeight || 421;
    const ratio = (mapW/sheet.width) / (mapH/sheet.height);
    const maxW = Math.max(100, stageSize.w - 28);
    // Keep the lower edge of the tall Liurnia sheet clear of the zoom controls.
    const maxH = Math.max(100, stageSize.h - (stageSize.w<520 && ratio<1 ? 96 : 50));
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    return { width: Math.round(w*zoom), height: Math.round(h*zoom) };
  }, [region, sheet, stageSize, zoom]);
  const planeDims=useMemo(()=>({
    width:sheetDims.width*sheet.width, height:sheetDims.height*sheet.height
  }),[sheet,sheetDims]);
  const compactPins=(showBuildings||showNpcs) && stageSize.w<520 && zoom<1.5;
  const npcOptions=useMemo(()=>sheet.npcs.filter(n=>enabled.has(npcCategory(n.kind))).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN')),[sheet,enabled]);
  const visibleNpcs=useMemo(()=>sheet.npcs.filter(n=>enabled.has(npcCategory(n.kind))&&(!npcId||n.id===npcId)),[sheet,enabled,npcId]);
  useEffect(()=>{if(npcId&&!npcOptions.some(n=>n.id===npcId))setNpcId('');},[npcId,npcOptions]);
  function locateNpc(id:string) {
    choose([]);setNpcId(id);
    const npc=sheet.npcs.find(n=>n.id===id);
    if(!npc){setView(initialView);return;}
    const targetZoom=Math.max(1.75,zoom);
    setView({zoom:targetZoom,x:(.5-npc.x/100)*sheetDims.width*targetZoom/zoom,
      y:(.5-npc.y/100)*sheetDims.height*targetZoom/zoom});
  }

  const graceGroups=useMemo(()=>nearbyGraces(region?.graces??[],planeDims),[region,planeDims]);
  const graceState=(g:GracePoint)=>playerLevel===null?'赐福':!graceFlagsReadable?'点亮状态未知':g.unlocked?'已点亮':'未点亮';

  // Declutter closely clustered boss pins so every badge remains individually clickable
  const bossPinOffsets = useMemo(() => {
    const offsets = new Map<string, { dx: number; dy: number }>();
    const minPx = 28;
    const pts = visibleBosses.map((b) => ({
      id: b.id,
      px: (b.x / 100) * planeDims.width,
      py: (b.y / 100) * planeDims.height,
      ox: 0,
      oy: 0,
    }));
    for (let iter = 0; iter < 5; iter++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i];
          const b = pts[j];
          const dx = b.px + b.ox - (a.px + a.ox);
          const dy = b.py + b.oy - (a.py + a.oy);
          const d = Math.hypot(dx, dy);
          if (d < minPx) {
            const angle = d > 0.1 ? Math.atan2(dy, dx) : (i * 1.1 + j * 0.7);
            const push = (minPx - d) * 0.52;
            const ux = Math.cos(angle) * push;
            const uy = Math.sin(angle) * push;
            a.ox -= ux;
            a.oy -= uy;
            b.ox += ux;
            b.oy += uy;
          }
        }
      }
    }
    for (const p of pts) {
      if (Math.hypot(p.ox, p.oy) > 1.5) {
        offsets.set(p.id, { dx: Number(p.ox.toFixed(1)), dy: Number(p.oy.toFixed(1)) });
      }
    }
    return offsets;
  }, [visibleBosses, planeDims]);

  const occupied=useMemo(()=>{
    const pins:{x:number;y:number}[]=[];
    const add=(point:GracePoint|BossEntry,dx=0,dy=0)=>pins.push({
      x:sheet.left*sheetDims.width+point.x*planeDims.width/100+dx,
      y:sheet.top*sheetDims.height+point.y*planeDims.height/100+dy,
    });
    if (showGraces) for (const group of graceGroups) {
      add(group.find(g=>g.id===selectedBoss?.activeRoute?.originGraceId)??group[0]);
    }
    if (showBosses) for (const boss of visibleBosses) {
      const offset=bossPinOffsets.get(boss.id);
      add(boss,offset?.dx,offset?.dy);
    }
    return pins;
  },[sheet,sheetDims,planeDims,showGraces,graceGroups,selectedBoss,showBosses,visibleBosses,bossPinOffsets]);

  const buildingPins=useMemo(()=>showBuildings?placeBuildings(sheet.buildings.filter(b=>enabled.has(buildingCategory(b))),occupied,sheetDims,compactPins):[],
    [showBuildings,sheet,occupied,sheetDims,compactPins,enabled]);
  const regionalGuides=useMemo(()=>world?[]:guides.data?.guide.regionalGuides(guides.pins,region?.id??'',sheet.frame)??[],
    [guides.data,guides.pins,region,sheet,world]);
  const availableGuides=useMemo(()=>regionalGuides.filter(settings.available),[regionalGuides,settings.hideKnown,settings.references]);
  const directory=useMemo(()=>{
    if(!region||!regionalOpen||world)return [];
    const sites=new Map(guides.all.map(p=>[p.key,p]));
    const graces=new Map<string,WorldPin>();
    for(const p of guides.all){
      if(p.kind==='grace'&&p.entry&&(!graces.has(p.entry.id)||p.layer===sheet.frame?.layer))graces.set(p.entry.id,p);
    }
    const points=[...availableGuides];
    function include(pin:WorldPin|undefined,pos:{x:number;y:number},inset=false){
      if(!pin)return;
      points.push({...pin,x:inset?100*sheet.left+pos.x*sheet.width:pos.x,
        y:inset?100*sheet.top+pos.y*sheet.height:pos.y});
    }
    for(const boss of roster)include(sites.get(boss.id),boss,true);
    for(const grace of region.graces)include(graces.get('g-'+grace.eventFlagId),grace,true);
    for(const b of sheet.buildings)include(sites.get('building/'+b.id),b);
    for(const n of sheet.npcs)include(sites.get('npc/'+n.id),n);
    return points;
  },[region,regionalOpen,world,guides.all,availableGuides,sheet,roster]);

  function centerPoint(x:number,y:number){
    const targetZoom=Math.max(zoom,2.1);
    setView({zoom:targetZoom,x:(.5-x/100)*sheetDims.width*targetZoom/zoom,
      y:(.5-y/100)*sheetDims.height*targetZoom/zoom});
  }
  function locatePoint(p:WorldPin){
    setPlacing(false);settings.reveal(p);
    if(p.kind==='npc')setNpcId('');
    centerPoint(p.x,p.y);
    if(p.boss){
      choose([]);setRegionalOpen(false);onSelectBoss(p.boss.id);
    }else choose([p.key]);
  }
  const localStars=useMemo(()=>world?[]:guides.data?.guide.regionalGuides(guides.stars.points,region?.id??'',sheet.frame)??[],
    [world,guides.data,guides.stars,region,sheet]);
  const visibleGuides=useMemo(()=>{
    const shown=onlyStars?localStars:[...availableGuides.filter(p=>enabled.has(p.category)),...localStars.filter(p=>p.key.startsWith('custom:'))];
    return shown.map(p=>guides.stars.marked.has(p.key)?{...p,starred:true}:p);
  },[availableGuides,localStars,enabled,onlyStars,guides.stars]);
  const npcPins=useMemo(()=>showNpcs?placeNpcs(visibleNpcs,buildingPins,occupied,sheetDims,compactPins):[],
    [showNpcs,visibleNpcs,buildingPins,occupied,sheetDims,compactPins]);
  const reserved=useMemo(()=>[...occupied,
    ...buildingPins.map(({x,y,size})=>({x,y,radius:size/2+2})),
    ...npcPins.map(({x,y})=>({x,y}))],
    [occupied,buildingPins,npcPins]);
  const picked=visibleGuides.filter(p=>chosen.includes(p.key));
  if(chosen.length&&!onlyStars)for(const p of guides.all){
    if(p.kind!=='guide'&&chosen.includes(p.key)&&enabled.has(p.category))picked.push(p);
  }
  const focus=picked.length===1?picked[0]:undefined;
  useEffect(()=>{if(chosen.length&&!picked.length)choose([]);},[chosen.length,picked.length]);

  const {route,toggle}=usePointRoute(routes,placing||world?undefined:focus?.key);
  function routePoint(p:WorldPin){
    // Original graces use the same calibrated inset as the boss route canvas.
    if(p.kind==='grace'&&p.layer===sheet.frame?.layer&&!onlyStars){
      const g=region?.graces.find(g=>'g-'+g.eventFlagId===p.entry?.id);
      if(g)return {x:sheet.left*sheetDims.width+g.x*planeDims.width/100,
        y:sheet.top*sheetDims.height+g.y*planeDims.height/100};
    }
    const [l,t,r,b]=sheet.frame!.box;
    return {x:(p.x-l)*sheetDims.width/(r-l),y:(p.y-t)*sheetDims.height/(b-t)};
  }
  const path=route&&sheet.frame?{start:routePoint(route.start),end:routePoint(route.end)}:undefined;
  function fitRoute(){
    if(!path)return;
    const {start,end}=path,{w,h}=stageSize;
    const left=w>=720?354:0,bottom=w>=720?0:h*.44+12;
    const targetZoom=Math.max(minZoom,Math.min(maxZoom,
      (w-left-88)*zoom/Math.max(1,Math.abs(end.x-start.x)),
      (h-bottom-84)*zoom/Math.max(1,Math.abs(end.y-start.y))));
    setView({zoom:targetZoom,
      x:(sheetDims.width-start.x-end.x)*.5*targetZoom/zoom+left/2,
      y:(sheetDims.height-start.y-end.y)*.5*targetZoom/zoom-bottom/2});
  }
  // Changing the panel width can hide an endpoint. Keep wheel zoom and pan independent.
  useLayoutEffect(fitRoute,[route,stageSize.w,stageSize.h]);

  // Real-time Guidance of Grace curved particle trail + Boss pulse on map FX canvas
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas || !region) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(density, 2, Math.sqrt(10000000/(planeDims.width*planeDims.height)));
    canvas.width = Math.floor(planeDims.width * dpr);
    canvas.height = Math.floor(planeDims.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let t = 0;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const render = () => {
      t += 0.025;
      ctx.clearRect(0, 0, planeDims.width, planeDims.height);

      // Subtle breathing halo under unlocked graces
      if (showGraces) {
        for (const g of region.graces) {
          if (!g.unlocked) continue;
          const gx = (g.x / 100) * planeDims.width;
          const gy = (g.y / 100) * planeDims.height;
          const pulse = 8 + Math.sin(t * 1.4 + gx * 0.05) * 2.5;
          const grad = ctx.createRadialGradient(gx, gy, 1, gx, gy, pulse);
          grad.addColorStop(0, 'rgba(244, 211, 132, 0.36)');
          grad.addColorStop(1, 'rgba(244, 211, 132, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(gx, gy, pulse, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw crisp anchor pins & leader hairlines for decluttered boss badges
      if (showBosses && bossPinOffsets.size > 0) {
        ctx.save();
        for (const b of visibleBosses) {
          const off = bossPinOffsets.get(b.id);
          if (!off) continue;
          const ax = (b.x / 100) * planeDims.width;
          const ay = (b.y / 100) * planeDims.height;
          ctx.strokeStyle = 'rgba(232, 206, 148, 0.58)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax + off.dx, ay + off.dy);
          ctx.stroke();
          ctx.fillStyle = 'rgba(244, 214, 146, 0.9)';
          ctx.beginPath();
          ctx.arc(ax, ay, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Active Boss rune pulse + Guidance of Grace golden stream from origin grace
      if (selectedBoss&&routeVisible) {
        const bx = (selectedBoss.x / 100) * planeDims.width;
        const by = (selectedBoss.y / 100) * planeDims.height;

        const r1 = 14 + ((t * 14) % 20);
        const a1 = Math.max(0, 0.65 - (r1 - 14) / 22);
        ctx.strokeStyle = `rgba(238, 206, 136, ${a1})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, r1, 0, Math.PI * 2);
        ctx.stroke();

        const route = selectedBoss.activeRoute;
        if (route) {
          const sx = (route.originGraceX / 100) * planeDims.width;
          const sy = (route.originGraceY / 100) * planeDims.height;
          const dx = bx - sx;
          const dy = by - sy;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const mx = (sx + bx) / 2 - dy * 0.16;
            const my = (sy + by) / 2 + dx * 0.16;

            // Highlight route origin grace halo even when general graces layer is off
            const origPulse = 9 + Math.sin(t * 2.2) * 2.5;
            const origGrad = ctx.createRadialGradient(sx, sy, 1, sx, sy, origPulse);
            origGrad.addColorStop(0, 'rgba(255, 240, 186, 0.85)');
            origGrad.addColorStop(1, 'rgba(244, 211, 132, 0)');
            ctx.fillStyle = origGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, origPulse, 0, Math.PI * 2);
            ctx.fill();

            // Soft golden guidance glow stroke
            ctx.save();
            ctx.strokeStyle = 'rgba(244, 211, 132, 0.24)';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(mx, my, bx, by);
            ctx.stroke();

            // Core dashed golden beam
            ctx.strokeStyle = 'rgba(248, 224, 158, 0.88)';
            ctx.lineWidth = 1.8;
            ctx.setLineDash([6, 6]);
            ctx.lineDashOffset = -t * 18;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(mx, my, bx, by);
            ctx.stroke();
            ctx.setLineDash([]);

            // Flowing light sparks along Bezier guidance trajectory
            for (let i = 0; i < 4; i++) {
              const u = (t * 0.22 + i * 0.25) % 1;
              const inv = 1 - u;
              const px = inv * inv * sx + 2 * inv * u * mx + u * u * bx;
              const py = inv * inv * sy + 2 * inv * u * my + u * u * by;
              const sparkGrad = ctx.createRadialGradient(px, py, 0.5, px, py, 7);
              sparkGrad.addColorStop(0, 'rgba(255, 246, 212, 0.96)');
              sparkGrad.addColorStop(1, 'rgba(244, 211, 132, 0)');
              ctx.fillStyle = sparkGrad;
              ctx.beginPath();
              ctx.arc(px, py, 7, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }

      if(routeVisible && !motion.matches && !document.hidden) rafId = requestAnimationFrame(render);
    };
    const redraw=()=>{ cancelAnimationFrame(rafId); render(); };
    redraw();
    motion.addEventListener('change',redraw);
    document.addEventListener('visibilitychange',redraw);
    return ()=>{cancelAnimationFrame(rafId);motion.removeEventListener('change',redraw);document.removeEventListener('visibilitychange',redraw);};
  }, [region, selectedBoss, routeVisible, showGraces, showBosses, visibleBosses, bossPinOffsets, planeDims, density, world]);

  useEffect(()=>{
    const node=stageRef.current;
    if(!node)return;
    const wheel=(e:WheelEvent)=>{
      if(!e.deltaY||(e.target as Element).closest('.guide-card'))return;
      e.preventDefault();
      const box=node.getBoundingClientRect();
      const unit=e.deltaMode===WheelEvent.DOM_DELTA_LINE?16:e.deltaMode===WheelEvent.DOM_DELTA_PAGE?box.height:1;
      const pixels=Math.max(-240,Math.min(240,e.deltaY*unit));
      const x=e.clientX-box.left-box.width/2, y=e.clientY-box.top-box.height/2;
      setView(current=>zoomAt(current,current.zoom*Math.exp(-pixels*.0018),x,y));
    };
    const touchMove=(e:TouchEvent)=>{
      // A native fling can consume the next tap, even though the map has already panned.
      if (dragRef.current && didPan.current && e.cancelable) e.preventDefault();
    };
    node.addEventListener('wheel',wheel,{passive:false});
    node.addEventListener('touchmove',touchMove,{passive:false});
    return ()=>{
      node.removeEventListener('wheel',wheel);
      node.removeEventListener('touchmove',touchMove);
    };
  },[region?.id,world]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button!==0) return;
    didPan.current=false;
    const button=(e.target as Element).closest('button');
    if (button && !button.closest('.map-markers-layer')) return;
    e.preventDefault();
    // Keep the original marker as the click target, even when its image was pressed.
    const owner=button??e.currentTarget;
    owner.focus({preventScroll:true});
    owner.setPointerCapture(e.pointerId);
    dragRef.current = {id:e.pointerId,x:e.clientX,y:e.clientY};
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const previous=dragRef.current;
    if (!previous || previous.id!==e.pointerId) return;
    if (!(e.buttons&1)) {
      dragRef.current=null;
      return;
    }
    const dx=e.clientX-previous.x, dy=e.clientY-previous.y;
    if (!didPan.current) {
      if (Math.hypot(dx,dy)<4) return;
      didPan.current=true;
      e.currentTarget.focus({preventScroll:true});
    }
    previous.x=e.clientX;
    previous.y=e.clientY;
    setView(current=>({...current,x:current.x+dx,y:current.y+dy}));
  };

  const handlePointerUp = (e:React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id===e.pointerId) dragRef.current=null;
  };
  const zoomBy=(step:number)=>setView(current=>zoomAt(current,current.zoom+step));

  const cover=<ArchiveCover kind="atlas" title="交界地舆图" english="World atlas"
    description="分区查看路线，或在大地图中查找人物、地牢和收集品。" actions={saveControls}/>;
  if (!region) {
    return (
      <section className="view-panel atlas-view">{cover}<p className="atlas-inner" role="status">正在加载交界地舆图数据…</p></section>
    );
  }

  const controls=(counts:LayerCounts)=>onlyStars?null:(
    <div className="map-floating-controls">
      <button
        type="button"
        className={`map-toggle-btn${showBosses ? ' active' : ''}`}
        aria-pressed={showBosses} onClick={() => change(quickGroups.boss,!showBosses)}
      >
        <Swords size={14}/>
        <span>首领 {counts.boss}</span>
      </button>

      <button
        type="button"
        className={`map-toggle-btn${showGraces ? ' active' : ''}`}
        aria-pressed={showGraces} onClick={() => change(quickGroups.grace,!showGraces)}
      >
        <GraceIcon unlocked={showGraces} size={14} />
        <span>赐福点 {counts.grace}</span>
      </button>

      <button
        type="button"
        className={`map-toggle-btn building-toggle${showBuildings ? ' active' : ''}`}
        aria-pressed={showBuildings} onClick={()=>change(quickGroups.building,!showBuildings)}
      >
        <img src={buildingIcon('village')} alt="" width={23} height={16} draggable={false}/>
        <span>建筑 {counts.building}</span>
      </button>

      <button type="button" className={'map-toggle-btn npc-toggle'+(showNpcs?' active':'')}
        aria-pressed={showNpcs} title="按剧情阶段显示 NPC、商人和入侵地点"
        onClick={()=>{change(quickGroups.npc,!showNpcs);setNpcId('');}}>
        <UserRound size={15} aria-hidden="true"/>
        <span>NPC {counts.npc}</span>
      </button>

      <span className="capsule-sep" />

      <button
        type="button"
        className={`hide-switch${hideDefeated ? ' on' : ''}`}
        aria-pressed={hideDefeated} onClick={() => setHideDefeated((v) => !v)}
      >
        <span className="switch-track">
          <span className="switch-thumb" />
        </span>
        <span>隐藏已击杀</span>
      </button>
    </div>
  );

  const levelStatus = (() => {
    if (!selectedBoss || playerLevel === null) return null;
    const [minLv, maxLv] = selectedBoss.recommendedLevel;
    if (playerLevel < minLv - 5) return { text: '越级挑战', color: 'var(--danger-text)' };
    if (playerLevel > maxLv + 8) return { text: '游刃有余', color: 'var(--jade-text)' };
    return { text: '势均力敌', color: 'var(--accent-bright)' };
  })();

  return (
    <section className="view-panel atlas-view">
      {cover}
      <RouteContext.Provider value={routes}>
      <div className="atlas-inner">
        <div className="atlas-mode-bar">
        <div className="atlas-mode" role="group" aria-label="舆图模式">
          <button type="button" aria-pressed={!world} onClick={()=>onMode(false)}><MapIcon size={17}/>分区地图</button>
          <button type="button" aria-pressed={world} onClick={()=>onMode(true)}><Globe2 size={17}/>大地图</button>
        </div>
        {!world&&<LayerSwitch open={regionalOpen} onClick={()=>{setOnlyStars(false);setPlacing(false);setRegionalOpen(!regionalOpen);}}/>}
        </div>
        {world?<Suspense fallback={<div className="jr-blank" role="status">正在展开大地图…</div>}>
          {catalog&&guides.data?<WorldAtlas regions={regions} catalog={catalog} jump={jump} onJumped={onJumped} stars={guides.stars} hasSave={playerLevel!==null}
            controls={controls} db={guides.data.db} all={guides.all} settings={settings}
            onRoute={boss=>{setRegionalOpen(false);onSelectRegion(boss.regionId);onSelectBoss(boss.id);onMode(false);}}/>
          :<div className="jr-blank" role="status">{catalogError||guides.failed?<>地图目录读取失败。<button className="ctrl-btn" onClick={()=>{reloadCatalog();guides.retry();}}>重新读取</button></>:'正在读取地图目录…'}</div>}
        </Suspense>:<>
        <aside ref={railRef} className="region-rail" aria-label="交界地十卷分区">
          {regions.map((r) => {
            const pct = r.bossTotal > 0 ? Math.round((r.bossDefeated / r.bossTotal) * 100) : 0;
            return (
              <button
                key={r.id}
                type="button"
                className={`region-btn${r.id === region.id ? ' active' : ''}`}
                aria-pressed={r.id === region.id} onClick={() => {
                  onSelectRegion(r.id);
                  // Keep the zoom controls in reach on narrow screens after choosing a region.
                  if(window.matchMedia('(max-width:780px)').matches){
                    stageRef.current?.scrollIntoView({block:'nearest'});
                  }
                }}
              >
                <div className="region-btn-row">
                  <span title={r.name}>{r.name}</span>
                  <span className="region-cnt">
                    {playerLevel===null?r.bossTotal+' 位首领':r.bossDefeated+'/'+r.bossTotal}
                  </span>
                </div>
                <div className="region-bar" hidden={playerLevel===null}>
                  <div className="region-bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </aside>

        <div className={'atlas-layout'+(regionalOpen?' layers-open':'')}><section className="atlas-map-sheet" aria-label="地区地图">
          <header className="atlas-map-head"><h2>{region.name}</h2>
            <MapStarTools settings={settings} count={localStars.length}/>
            {controls({boss:region.bossTotal,grace:region.graceTotal,building:sheet.buildings.length,npc:sheet.npcs.length})}
          </header>
        <div
          ref={stageRef}
          className={'map-stage map-pan-surface'+(stageSize.w<720?' route-narrow':'')+(placing?' placing-pin':'')}
          tabIndex={0} role="group" aria-label={region.name+'地图，滚轮缩放，拖动或方向键平移，加减键缩放，Home 复位'}
          onKeyDown={e=>{
            if(e.key==='Escape')choose([]);
            if(e.target!==e.currentTarget)return;
            if(e.key==='Home')setView(initialView);
            else if(['+','=','-'].includes(e.key))zoomBy(e.key==='-'?-.25:.25);
            else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))setView(p=>({...p,x:p.x+(e.key==='ArrowLeft'?36:e.key==='ArrowRight'?-36:0),y:p.y+(e.key==='ArrowUp'?36:e.key==='ArrowDown'?-36:0)}));
            else return;
            e.preventDefault();
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp} onLostPointerCapture={handlePointerUp}
          onDragStartCapture={e=>e.preventDefault()}
          onClickCapture={e=>{
            if (didPan.current && e.detail>0) {
              didPan.current=false;
              e.preventDefault();
              e.stopPropagation();
            }else if(placing&&sheet.frame&&!(e.target as Element).closest('button,a,.guide-card')){
              const bounds=e.currentTarget.querySelector('.map-plane')!.getBoundingClientRect();
              const u=(e.clientX-bounds.left)/bounds.width,v=(e.clientY-bounds.top)/bounds.height;
              if(u<0||v<0||u>1||v>1)return;
              const [l,t,r,b]=sheet.frame.box;
              edit({layer:sheet.frame.layer,x:l+u*(r-l),y:t+v*(b-t),onCreate:id=>choose([id])});
              setPlacing(false);choose([]);e.stopPropagation();
            }else if(!(e.target as Element).closest('button,a,.guide-card'))choose([]);
          }}
        >
          <div
            className="map-plane" data-zoom={zoom}
            style={{
              width: sheetDims.width,
              height: sheetDims.height,
              transform: `translate(${view.x}px, ${view.y}px)`,
            }}
          >
            <img
              src={siteAsset(region.mapImageUrl)}
              alt={region.name}
              className="map-base-img"
              style={sheet.inset}
              draggable={false}
            />
            <AtlasTerrain region={region.id} frame={sheet.frame} plane={sheetDims} stage={stageSize} pan={view} density={density} onError={()=>setTileFailure(region.id)}/>
            <div className="map-parchment-rim" />
            <canvas ref={fxCanvasRef} className="map-fx-canvas" style={sheet.inset} />

            <div className={'map-markers-layer'+(compactPins?' compact-pins':'')}>
              {tip}
              {route&&path&&<Guidance route={route} {...path}/>}
              {showBuildings && <BuildingPins focus={focus?.key} key={region.id} pins={buildingPins} marked={guides.stars.marked} choose={choose}
                plane={sheetDims} stage={stageSize} pan={view}/>}
              {showNpcs && <NpcPins focus={focus?.key} key={region.id+':'+npcId} pins={npcPins} marked={guides.stars.marked} choose={choose}
                compact={compactPins}
                plane={sheetDims} stage={stageSize} pan={view}/>}
              {!!visibleGuides.length&&<GuidePins focus={focus?.key} pins={visibleGuides} occupied={reserved} plane={sheetDims} choose={choose}/>}
              <div className="map-original-markers" style={sheet.inset}>
              {showGraces &&
                graceGroups.map((group) => {
                  const grace=group.find(g=>g.id===selectedBoss?.activeRoute?.originGraceId)??group[0];
                  const isOrigin = routeVisible&&selectedBoss?.activeRoute?.originGraceId === grace.id;
                  const label=group.map(g=>g.name+' · '+graceState(g)).join('、');
                  return (
                    <button
                      key={grace.id}
                      type="button"
                      className={`marker-grace${isOrigin ? ' route-origin' : ''}`}
                      style={{ left: `${grace.x}%`, top: `${grace.y}%` }}
                      data-hint={label} {...hintEvents}
                      data-located={group.some(g=>focus?.entry?.id==='g-'+g.eventFlagId)||undefined}
                      data-starred={group.some(g=>byId.has('g-'+g.eventFlagId))||undefined}
                      onClick={()=>{
                        choose(group.flatMap(g=>{
                          const same=guides.all.filter(p=>p.entry?.id==='g-'+g.eventFlagId);
                          const pin=same.find(p=>p.layer===sheet.frame?.layer)??same[0];
                          return pin?[pin.key]:[];
                        }));
                      }}
                      aria-label={label}
                    >
                      <GraceIcon unlocked={!graceFlagsReadable||(isOrigin?grace.unlocked:group.some(g=>g.unlocked))} size={isOrigin ? 28 : 24} highlight={isOrigin} />
                      {group.length>1&&<small className="grace-count" aria-hidden="true">{group.length}</small>}
                    </button>
                  );
                })}

              {showBosses &&
                visibleBosses.map((boss) => {
                  const isSelected = selectedBoss?.id === boss.id;
                  const isHovered = hoveredBossId === boss.id;
                  const pinOff = bossPinOffsets.get(boss.id);
                  const classes = [
                    'marker-boss',
                    `tier-${boss.tier}`,
                    boss.defeated ? 'defeated' : '',
                    isHovered ? 'hovered' : '',
                    isSelected ? 'selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <button
                      key={boss.id}
                      type="button"
                      className={classes} data-starred={byId.has(bossStar(boss))||undefined} aria-label={boss.name} aria-pressed={isSelected}
                      style={{
                        left: pinOff ? `calc(${boss.x}% + ${pinOff.dx}px)` : `${boss.x}%`,
                        top: pinOff ? `calc(${boss.y}% + ${pinOff.dy}px)` : `${boss.y}%`,
                      }}
                      data-hint={boss.displayNumber+'. '+boss.name+(boss.defeated?' · 已击杀':'')} {...hintEvents}
                      onMouseEnter={() => setHoveredBossId(boss.id)}
                      onMouseLeave={() => setHoveredBossId((prev) => (prev === boss.id ? null : prev))}
                      onClick={(e) => {
                        e.stopPropagation();
                        choose([]);setRegionalOpen(false);onSelectBoss(boss.id);
                      }}
                    >
                      <span>{boss.displayNumber}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <MarkHint placing={placing} empty={onlyStars&&!localStars.length}/>
          {catalog&&!placing&&!!picked.length&&<GuideCard key={chosen.join(',')} pins={picked} choose={choose} catalog={catalog} regions={regions}
            route={route&&<RouteCard route={route} toggle={toggle} fit={fitRoute}/>}/>}
          {routeVisible && selectedBoss?.activeRoute && (
            <div className="route-pill-hud">
              <GraceIcon unlocked={!graceFlagsReadable||selectedBoss.activeRoute.originUnlocked} size={14} />
              <span>
                {selectedBoss.activeRoute.originUnlocked ? '最近已开赐福' : '推荐起点赐福'}{' '}
                <strong>{selectedBoss.activeRoute.originGraceName}</strong> → {selectedBoss.name}
              </span>
              <button type="button" onClick={()=>{
                setRegionalOpen(false);
                requestAnimationFrame(()=>{const title=tacticsTitle.current;if(title){title.scrollIntoView({block:'nearest'});title.focus({preventScroll:true});}});
              }}>查看攻略</button>
            </div>
          )}

          {tileFailure===region.id&&<span className="atlas-tile-error" role="status">部分高清地形未载入，已保留区域底图。</span>}
          <div className="map-zoom-controls">
            <button
              type="button"
              className="zoom-btn"
              onClick={() => zoomBy(.25)} disabled={zoom>=maxZoom}
              aria-label="放大"
            >
              <Plus size={15} />
            </button>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => zoomBy(-.25)} disabled={zoom<=minZoom}
              aria-label="缩小"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setView(initialView)}
              aria-label="复位视角"
            >
              <Crosshair size={14} />
            </button>
          </div>
        </div>

          {regionalOpen&&(guides.failed||catalogError)&&<p role="status">部分图层加载失败。<button type="button" onClick={()=>{reloadCatalog();guides.retry();}}>重试</button></p>}
          {showNpcs&&npcOptions.length>0&&<div className="npc-guide">
            <label><UserRound size={16} aria-hidden="true"/>定位 NPC
              <select aria-label="定位本区 NPC" value={npcId} onChange={e=>locateNpc(e.target.value)}>
                <option value="">本区全部位置（{npcOptions.length}）</option>
                {npcOptions.map(n=><option value={n.id} key={n.id}>{n.name} · {n.place}</option>)}
              </select>
            </label>
            <span aria-live="polite">{npcId&&visibleNpcs[0]?visibleNpcs[0].place:
              '包含不同剧情阶段的地点，点按标记查看详情。'}</span>
          </div>}
          <div className="map-legend">
            <span className="atlas-wheel-hint">滚轮缩放 · 拖动平移 · 悬停看名称 · 点按看路线</span>
            <span className="legend-item">
              <span className="legend-dot" style={{ color: 'var(--boss-main)' }} />
              主线 / 追忆
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ color: 'var(--boss-region)' }} />
              区域 Boss
            </span>
            <span className="legend-item">
              <span className="legend-dot diamond" style={{ color: 'var(--boss-night)' }} />
              夜间限定
            </span>
            <span className="legend-item">
              <GraceIcon unlocked size={18} />
              {playerLevel===null?'赐福位置':!graceFlagsReadable?'赐福位置（点亮状态未知）':'已开赐福'}
            </span>
            {graceFlagsReadable&&<span className="legend-item"><GraceIcon unlocked={false} size={18}/>未开赐福</span>}
            <small className="atlas-map-credit">地图 © FromSoftware / Bandai Namco · Fextralife</small>
          </div>

        </section>
        {regionalOpen&&<LayerPanel key={region.id} settings={settings} hasSave={playerLevel!==null}
          pins={directory} selectedKey={focus?.key} onLocate={locatePoint}
          close={()=>setRegionalOpen(false)}/>}
        <aside className="tome-sidebar" aria-label="区域首领名录与战术详情">
          {!selectedBoss ? (
            <>
              <div className="tome-header">
                <h2 className="tome-region-title">区域首领名录</h2>
                <div className="tome-region-sub">
                  <span>{region.subtitle}</span>
                  <span style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums', color: 'var(--accent-primary)' }}>
                    {playerLevel===null?region.bossTotal+' 位首领':region.bossDefeated+'/'+region.bossTotal}
                  </span>
                </div>
              </div>

              <div className="roster-list">
                {roster.map((boss) => (
                  <div key={boss.id} className="roster-entry">
                  <button
                    type="button"
                    className={`roster-row${boss.defeated ? ' defeated' : ''}${hoveredBossId === boss.id ? ' hovered' : ''}`}
                    onMouseEnter={() => setHoveredBossId(boss.id)}
                    onMouseLeave={() => setHoveredBossId((prev) => (prev === boss.id ? null : prev))}
                    aria-expanded={expandedBoss===boss.id}
                    aria-controls={expandedBoss===boss.id?'boss-route-preview':undefined}
                    onClick={()=>setExpandedBoss(expandedBoss===boss.id?null:boss.id)}
                  >
                    <div className="roster-row-left">
                      <span className={`roster-num tier-${boss.tier}`}>{boss.displayNumber}</span>
                      <div style={{ minWidth: 0 }}>
                        <div className="roster-name">{boss.name}</div>
                        <div className="roster-sub">{boss.subRegion}</div>
                      </div>
                    </div>
                    {boss.defeated ? (
                      <span className="roster-pill slain">已击杀</span>
                    ) : boss.isNightOnly ? (
                      <span className="roster-pill night">夜间</span>
                    ) : null}
                    <ChevronDown className="roster-chevron" size={15} aria-hidden="true"/>
                  </button>
                  <WikiLink subject={boss} variant="roster"/>
                  {expandedBoss===boss.id&&<div className="roster-preview" ref={bossPreview} id="boss-route-preview">
                    <p>建议等级 {boss.recommendedLevel.join('–')} · 从「{boss.activeRoute.originGraceName}」出发</p>
                    {boss.tacticNote&&<p>{boss.tacticNote}</p>}
                    <button type="button" className="ctrl-btn" onClick={()=>{
                      setPlacing(false);choose([]);change([bossCategory(boss)],true);
                      centerPoint(100*sheet.left+boss.x*sheet.width,100*sheet.top+boss.y*sheet.height);
                      onSelectBoss(boss.id);
                    }}><Crosshair size={15}/>定位并查看路线</button>
                  </div>}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="tactic-scroll">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button type="button" className="tactic-back" onClick={() => onSelectBoss(null)}>
                  <ArrowLeft size={14} />
                  <span>返回{region.name}目录</span>
                </button>
                <span className={`roster-pill ${selectedBoss.defeated ? 'slain' : 'night'}`}>
                  {selectedBoss.defeated ? '存档已击杀' : selectedBoss.isNightOnly ? '夜间限定' : playerLevel===null?'首领档案':'待讨伐'}
                </span>
              </div>

              <div>
                <div style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums', fontSize: 11, color: 'var(--accent-primary)' }}>
                  NO.{String(selectedBoss.displayNumber).padStart(2, '0')} · {selectedBoss.subRegion}
                </div>
                <h2 ref={tacticsTitle} tabIndex={-1} className="tactic-title">{selectedBoss.name}</h2>
                <div className="tactic-meta" lang="en">{selectedBoss.enName}</div>
                <div className="tactic-links"><WikiLink subject={selectedBoss}/><StarButton label id={bossStar(selectedBoss)} name={selectedBoss.name}/></div>
              </div>

              <div className="tactic-block">
                <div className="tactic-block-head">
                  <span>不宜 · 高抗性 / 忌讳</span>
                </div>
                <div className="chip-group">
                  {selectedBoss.avoid.map((item) => (
                    <span key={item} className="chip avoid">
                      {item}
                    </span>
                  ))}
                </div>

                <div className="tactic-block-head" style={{ marginTop: 4 }}>
                  <span>适宜 · 弱点 / 推荐配装</span>
                </div>
                <div className="chip-group">
                  {selectedBoss.recommended.map((item) => (
                    <span key={item} className="chip good">
                      {item}
                    </span>
                  ))}
                </div>

                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {selectedBoss.tacticNote}
                </p>
              </div>

              <div className="tactic-block">
                <div className="tactic-block-head">
                  <span>推荐等级对照</span>
                  {levelStatus && <span style={{ color: levelStatus.color }}>{levelStatus.text}</span>}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span>
                    推荐 <strong style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums', color: 'var(--accent-bright)' }}>
                      Lv.{selectedBoss.recommendedLevel[0]}–{selectedBoss.recommendedLevel[1]}
                    </strong>
                  </span>
                  {playerLevel !== null && (
                    <span style={{ color: 'var(--text-secondary)' }}>
                      当前 <strong style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums' }}>Lv.{playerLevel}</strong>
                    </span>
                  )}
                </div>

                <div className="level-bar-wrap">
                  <div
                    className="level-rec-band"
                    style={{
                      left: `${Math.min(95, (selectedBoss.recommendedLevel[0] / 160) * 100)}%`,
                      width: `${Math.max(8, ((selectedBoss.recommendedLevel[1] - selectedBoss.recommendedLevel[0]) / 160) * 100)}%`,
                    }}
                  />
                  {playerLevel !== null && (
                    <div
                      className="level-player-dot"
                      style={{ left: `${Math.min(98, Math.max(2, (playerLevel / 160) * 100))}%` }}
                      title={`当前等级 Lv.${playerLevel}`}
                    />
                  )}
                </div>

                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  武器强化参考：{selectedBoss.recommendedWeaponLevel}
                </div>
              </div>

              <div className="tactic-block">
                <div className="tactic-block-head">
                  <span>{selectedBoss.activeRoute.originUnlocked ? '最近已开赐福路线' : '推荐赐福路线'}</span>
                  <span style={{ color: 'var(--accent-primary)' }}>
                    约 {selectedBoss.activeRoute.estimatedMinutes} 分钟
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 10px',
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12.5,
                  }}
                >
                  <GraceIcon unlocked={!graceFlagsReadable||selectedBoss.activeRoute.originUnlocked} size={16} />
                  <span>
                    起点：<strong>{selectedBoss.activeRoute.originGraceName}</strong>
                  </span>
                  {playerLevel!==null && !selectedBoss.activeRoute.originUnlocked && (
                    <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>{graceFlagsReadable?'未点亮':'点亮状态未知'}</span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {selectedBoss.activeRoute.steps.map((step, i) => (
                    <div key={i} className="route-step-item">
                      <span className="route-step-idx">{i + 1}</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedBoss.drops.length > 0 && (
                <div className="tactic-block">
                  <div className="tactic-block-head">
                    <span>击败掉落</span>
                  </div>
                  <div className="chip-group">
                    {selectedBoss.drops.map((drop) => (
                      <span key={drop} className="chip drop">
                        {drop}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {!hosted&&<button
                type="button"
                className="ctrl-btn"
                style={{ justifyContent: 'center', padding: '10px 14px', borderColor: 'var(--border-medium)' }}
                onClick={() =>
                  onAskAdvisor(
                    `针对「${selectedBoss.name}」（位于${region.name}），结合我当前角色的加点和等级，给一份更具体的武器、护符、骨灰搭配和走位细节。`,
                    region.id,
                    selectedBoss.id,
                  )
                }
              >
                <Sparkles size={14} style={{ color: 'var(--accent-primary)' }} />
                <span>向 Codex 顾问追问打法与配装</span>
              </button>}
            </div>
          )}
        </aside>
        </div>
        </>}
      </div>
      </RouteContext.Provider>
    </section>
  );
}
