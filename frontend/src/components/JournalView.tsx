import { hosted, siteAsset } from '../runtime';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, CircleHelp, Compass, Map as MapIcon, MapPin, MoonStar, Search, Sprout, Trophy, X } from 'lucide-react';
import type { AchievementEntry, SaveAnalysisPayload } from '@shared/contract';
import type { Edition, JournalCatalog, JournalEntry } from '@shared/journal';
import { achievementNames, markStorage, readMarks, createJournalModel, done, kindNames, manualKey, normalize, searchText, stateLabels, type Status } from '../journalModel';
import {journeyLabel} from '../../../shared/endings';
import {entryTarget, questTarget, trophyTarget, materialRouteTarget, type MapTarget} from '../journalMapModel';
import { editionEntry, entriesForEdition, materialOrder, materialGrade, materialSearch, materialAliases, materialSummary } from '../materialModel';
import { MaterialFilters, MaterialDetails } from './MaterialDetails';
import { bossGroups, bossLabels, bossOrder, bossSearch, type BossFilter } from '../bossGroups';
import { BossFilters, BossGlyph } from './BossFilters';
import { ArchiveCover } from './ArchiveCover';
import { AchievementSource, type SourceActions } from './AchievementSource';
import { CatalogGlyph } from './CatalogGlyph';
import { WikiLink } from './WikiLink';
import {StarButton,useStars} from './Stars';
import {trophyStar,stepStar,type JournalJump} from '../starModel';
import {CompletionMark} from './CompletionMark';
import '../styles/journal.css';
const JournalMap=lazy(()=>import('./JournalMap').then(m=>({default:m.JournalMap})));
const MapDialog=lazy(()=>import('./JournalMap').then(m=>({default:m.MapDialog})));
type Focus={kind:'entry'|'quest'|'achievement'|'route'|'routes';id:string;step?:string;routes?:string[]};

type Filter='all'|'missing'|'done'|'unknown'|'explored'|'missable';
interface Props extends SourceActions {
  mode:'collection'|'achievements'; catalog:JournalCatalog; payload:SaveAnalysisPayload; edition:Edition;
  changeEdition:(e:Edition)=>void; loading:boolean; saveControls:ReactNode;
  onCollection:()=>void; onMap:(id:string,boss?:string|null)=>void; onAsk:(prompt:string,id:string)=>void;
  initial?:'all'|'explored'|'incomplete'|'missable';
  initialSection?:'material'|'boss';jump?:JournalJump|null;onJumped:()=>void;
}
const orderedKinds=['quest','dungeon','material','boss','grace','weapon','shield','armor','talisman','ash','spirit','sorcery','incantation','tear','cookbook','key'] as const;
const PAGE=30;
const collectionSections=[['探索',['quest','dungeon','boss','grace']],['物品',['material','tear','cookbook','key']],['装备与法术',['weapon','shield','armor','talisman','ash','spirit','sorcery','incantation']]] as const;
const trophySections=[['成就要素',['legendary_weapons','legendary_ashes','legendary_spells','legendary_talismans']],['冒险历程',['boss','ending','progression']]] as const;
function EntryName({name,english,context}:{name:string;english:string;context:string}){
  return <span className="jr-item-text"><strong>{name}</strong>
    <span className="jr-item-meta"><span>{context}</span>{english&&<small lang="en">{english}</small>}</span>
  </span>;
}
function Evidence({s,label}:{s:Status;label?:string}){
  if(done(s))return <CompletionMark journal label={label??stateLabels[s]}/>;
  return <span className={'jr-state '+s}>{['unknown','untracked','conflict'].includes(s)?<CircleHelp size={13}/>:<i/>}{label??stateLabels[s]}</span>;
}
interface CollectionSelection { section:'all'|'material'|'boss'; family:string; grade:string }
function JournalBody({mode,catalog,payload,jump,onJumped,edition,changeEdition,loading,saveControls,onCollection,onMap,onAsk,initial,mapOpen,setMapOpen,selection,setSelection,steamAvailable,onSteamMode,onSteamFile,onRefresh}:Props&{mapOpen:boolean;setMapOpen:(v:boolean)=>void;selection:CollectionSelection;setSelection:(v:CollectionSelection)=>void}){
  const achievements=mode==='achievements';
  const {byId:stars}=useStars();
  const [onlyStars,setOnlyStars]=useState(false);
  const steam=achievements?payload.steam:undefined;
  const [kind,setKind]=useState<string>(achievements?'all':selection.section),[reg,setReg]=useState('all'),[query,setQuery]=useState('');
  const browsingBosses=!achievements&&kind==='boss';
  const [bossFilter,setBossFilter]=useState<BossFilter>('all');
  const [filter,setFilter]=useState<Filter>(initial==='incomplete'?'missing':initial??'all');
  useEffect(()=>{if(steam&&filter==='unknown')setFilter('all');},[steam,filter]);
  const [page,setPage]=useState(0),[expanded,setExpanded]=useState<string|null>(null),[fullSet,setFullSet]=useState(false);
  const [focusMap,setFocusMap]=useState<Focus|null>(null);
  const listTop=useRef<HTMLDivElement>(null);
  const searchRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    function shortcut(ev:KeyboardEvent){
      if(ev.key!=='/'||ev.defaultPrevented||ev.isComposing||ev.altKey||ev.ctrlKey||ev.metaKey||document.querySelector('dialog[open]')||(ev.target instanceof Element&&ev.target.closest('input,textarea,select,[contenteditable="true"]')))return;
      if(!searchRef.current)return;ev.preventDefault();searchRef.current.focus();searchRef.current.select();
    }
    document.addEventListener('keydown',shortcut);return()=>document.removeEventListener('keydown',shortcut);
  },[]);
  const storage=markStorage(payload);
  const [markState,setMarkState]=useState(()=>({profile:storage,values:readMarks(storage)}));
  const marks=useMemo(()=>markState.profile===storage ? markState.values : readMarks(storage),[markState,storage]);
  const [storageError,setStorageError]=useState(false);
  const model=useMemo(()=>createJournalModel(catalog,payload,marks),[catalog,payload,marks]);
  const names=useMemo(()=>new Map(catalog.regions.map(r=>[r.id,r.name])),[catalog]);
  const entries=useMemo(()=>entriesForEdition(catalog.entries,edition),[catalog,edition]);
  const groups=useMemo(()=>bossGroups(entries,payload.regions),[entries,payload.regions]);
  const family=entries.some(e=>e.material?.family===selection.family)?selection.family:'all';
  const grade=family==='all'?'all':selection.grade;
  const counts=useMemo(()=>{
    const c:Record<string,number>={};let checked=0;
    if(achievements){for(const a of edition==='base'?payload.achievements:[]){c[a.category]=(c[a.category]??0)+1;if(done(model.achStates.get(a.id)!))checked++;}}
    else for(const e of entries){c[e.kind]=(c[e.kind]??0)+1;if(done(model.entry(e)))checked++;}
    return {c,checked,total:Object.values(c).reduce((n,v)=>n+v,0)};
  },[entries,edition,model,achievements,payload.achievements]);
  const regions=useMemo(()=>{
    const ids=new Set<string>();
    if(achievements){for(const a of payload.achievements)for(const s of a.allSteps)for(const l of model.locations(a,s))ids.add(l.region);}
    else for(const e of entries)if(kind!=='material'||e.material&&(family==='all'||e.material.family===family))for(const l of e.locations)ids.add(l.region);
    return catalog.regions.filter(r=>ids.has(r.id));
  },[catalog,entries,model,payload.achievements,achievements,kind,family]);
  function mark(id:string,others:string[]=[]){
    if(!storage||loading)return;
    const key=manualKey(id,model.ng),next=new Set(marks);
    if(next.has(key))next.delete(key);else{for(const sibling of others)next.delete(manualKey(sibling,model.ng));next.add(key);}
    try{localStorage.setItem(storage,JSON.stringify([...next]));setStorageError(false);}catch{setStorageError(true);}
    setMarkState({profile:storage,values:next});
  }
  function controls(id:string,s:Status,others:string[]=[]){
    const editable=['unknown','open','untracked','conflict','manual'].includes(s);
    return <span className="jr-check"><Evidence s={s}/>{storage&&editable&&<button type="button" disabled={loading} onClick={()=>mark(id,others)}>{s==='manual'?'撤销补记':'手动确认'}</button>}</span>;
  }
  function accepts(s:Status){return filter==='done'?done(s):filter==='missing'?!done(s):filter==='unknown'?['unknown','untracked','conflict'].includes(s):true;}
  const matches=useMemo(()=>{
    if(achievements||!entries.length)return [];
    return entries.filter(e=>{
      if(onlyStars&&!stars.has(e.id))return false;
      if(kind!=='all'&&kind!==e.kind||!accepts(model.entry(e)))return false;
      if(kind==='material'&&(family!=='all'&&e.material?.family!==family||grade!=='all'&&materialGrade(e)!==grade))return false;
      const locs=reg==='all'?e.locations:e.locations.filter(l=>l.region===reg);
      if(reg!=='all'&&!locs.length)return false;
      if(!query.trim())return true;
      const steps=e.steps?.filter(s=>reg==='all'||s.region===reg)??[];
      const group=groups.get(e.id);
      return searchText([e.name,e.enName,kindNames[e.kind],e.subtype,group&&bossSearch(group,e.id),model.regionText(locs),materialSearch(e,reg,model.byId.get(e.material?.bellId??'')?.name),...steps.map(s=>s.name+' '+s.place),
        ...(e.rewards??[]).map(id=>{const r=model.byId.get(id);return r?r.name+' '+r.enName:'';})].join(' '),query);
    }).sort((a,b)=>{
      const groupRank=(e:JournalEntry)=>kind==='boss'?bossOrder.indexOf(groups.get(e.id)!):0;
      const q=normalize(query),rank=(e:JournalEntry)=>!q?0:[e.name,e.enName].some(t=>normalize(t)===q)?0:normalize(e.name+' '+e.enName+' '+materialAliases(e)).includes(q)?1:2;
      return rank(a)-rank(b)||orderedKinds.indexOf(a.kind)-orderedKinds.indexOf(b.kind)||groupRank(a)-groupRank(b)||materialOrder(a,b)||a.name.localeCompare(b.name,'zh-CN');
    });
  },[achievements,entries,kind,reg,query,filter,model,family,grade,stars,onlyStars,groups]);
  const results=useMemo(()=>browsingBosses&&bossFilter!=='all'
    ?matches.filter(e=>groups.get(e.id)===bossFilter):matches,[browsingBosses,bossFilter,groups,matches]);
  function stepMatches(a:AchievementEntry,s:AchievementEntry['allSteps'][number]){
    const i=s.collectionId?model.byId.get(s.collectionId):undefined;
    return searchText([s.name,s.id.replaceAll('_',' '),i?.name,i?.enName,s.route,model.regionText(model.locations(a,s))].join(' '),query);
  }
  const trophyRows=useMemo(()=>{
    if(!achievements||edition==='dlc')return [];
    return payload.achievements.flatMap(a=>{
      const s=model.achStates.get(a.id)!;
      const filterSteps=!steam&&a.category.startsWith('legendary_')&&['done','missing','unknown'].includes(filter);
      if(kind!=='all'&&kind!==a.category||!filterSteps&&!accepts(s)||filter==='explored'&&(!a.inExploredRegion||done(s))||filter==='missable'&&(!a.missable||done(s)))return [];
      const stepsOnly=onlyStars&&!stars.has(trophyStar(a));
      const local=a.allSteps.filter(t=>(!stepsOnly||stars.has(stepStar(a,t)))&&(reg==='all'||model.locations(a,t).some(l=>l.region===reg)));
      if(stepsOnly&&!local.length)return [];
      if(reg!=='all'&&!local.length)return [];
      const titleHit=searchText(a.name+' '+a.enName+' '+achievementNames[a.category]+' '+a.description,query);
      const matched=local.filter(t=>(titleHit||stepMatches(a,t))&&(!filterSteps||accepts(model.step(a,t))));
      if((!titleHit||filterSteps)&&!matched.length)return [];
      return [{a,s,matched}];
    });
  },[payload.achievements,achievements,edition,kind,reg,query,filter,model,steam,stars,onlyStars]);
  function reset(){setPage(0);setExpanded(null);setFullSet(false);}
  function pickKind(k:string){
    setKind(k);setBossFilter('all');
    if(!achievements)setSelection({section:k==='material'||k==='boss'?k:'all',family:'all',grade:'all'});
    if(k==='material')setReg('all');
    reset();
  }
  function toggle(id:string){setExpanded(expanded===id?null:id);setFullSet(false);}
  const size=achievements?trophyRows.length:results.length;
  const pages=Math.max(1,Math.ceil(size/PAGE)),p=Math.min(page,pages-1);
  function trophyLocations(a:AchievementEntry,steps:AchievementEntry['allSteps']):MapTarget[]{
    if(steps.length)return steps.map(s=>({...trophyTarget(a,s,model,payload),starId:stepStar(a,s)}));
    return [{id:a.id,owner:a.id,name:a.name,group:'成就',status:model.achStates.get(a.id)??'static',keys:[],locations:[]}];
  }
  const mapTargets=useMemo(()=>!mapOpen?[]:achievements?trophyRows.flatMap(({a,matched})=>trophyLocations(a,matched)):results.map(e=>entryTarget(e,model)),[mapOpen,achievements,trophyRows,results,model,payload]);
  const focused=useMemo(()=>{
    if(!focusMap)return null;
    if(focusMap.kind==='achievement'){
      const a=payload.achievements.find(v=>v.id===focusMap.id);if(!a)return null;
      const steps=focusMap.step?a.allSteps.filter(s=>s.id===focusMap.step):a.allSteps;
      return {title:focusMap.step?steps[0]?.name??a.name:a.name,targets:trophyLocations(a,steps)};
    }
    const canonical=model.byId.get(focusMap.id);if(!canonical)return null;
    const e=editionEntry(canonical,edition)??canonical;
    if(focusMap.kind==='routes'){
      const ids=new Set(focusMap.routes);
      const selected=e.material?.routes.filter(r=>ids.has(r.id))??[];
      return {title:e.name+' · '+selected.length+' 处来源',targets:selected.map(r=>materialRouteTarget(e,r,model))};
    }
    if(focusMap.kind==='route'){
      const route=e.material?.routes.find(r=>r.id===focusMap.step);if(!route)return null;
      return {title:e.name+' · '+route.place,targets:[materialRouteTarget(e,route,model)]};
    }
    if(e.material&&reg!=='all'&&e.material.routes.some(r=>r.region===reg)){
      const scoped={...e,locations:e.locations.filter(l=>l.region===reg),material:{...e.material,routes:e.material.routes.filter(r=>r.region===reg)}};
      return {title:e.name,targets:[entryTarget(scoped,model)]};
    }
    const s=focusMap.kind==='quest'?e.steps?.find(v=>v.id===focusMap.step):undefined;
    return {title:s?.name??e.name,targets:[s?questTarget(e,s,model):entryTarget(e,model)]};
  },[focusMap,model,payload,edition,reg]);
  function reveal(id:string){
    const i=achievements?trophyRows.findIndex(v=>v.a.id===id):results.findIndex(e=>e.id===id);
    if(i<0)return;
    setPage(Math.floor(i/PAGE));setExpanded(id);setFullSet(false);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{const row=document.getElementById('jr-row-'+id);row?.scrollIntoView({block:'center'});row?.querySelector<HTMLButtonElement>('.jr-row-head')?.focus({preventScroll:true});}));
  }
  useEffect(()=>{
    if(jump?.mode!==mode)return;
    if(jump.id)reveal(jump.id);
    onJumped();
  },[jump,mode]);
  function mapLink(label:string,focus:Focus,quick=false){
    return <button type="button" className={quick?'jr-quick-map':'jr-link jr-open-map'} aria-label={'显示「'+label+'」的地图'} title={'显示「'+label+'」的地图'} onClick={()=>setFocusMap(focus)}><MapPin size={quick?16:13} aria-hidden="true"/><span>{quick?'地图':'显示地图'}</span></button>;
  }
  const wikiContext={byId:model.byId,names,regions:payload.regions};
  function rowActions(subject:JournalEntry|AchievementEntry){
    const focus:Focus={kind:'category' in subject?'achievement':'entry',id:subject.id};
    return <div className="jr-row-actions">
      <WikiLink subject={subject} variant="quick" context={wikiContext} onMap={()=>setFocusMap(focus)}/>
      {mapLink(subject.name,focus,true)}
      <StarButton id={'category' in subject?trophyStar(subject):subject.id} name={subject.name}/>
    </div>;
  }
  function itemWiki(id:string){
    const item=model.byId.get(id);
    return item&&<><WikiLink subject={item} context={wikiContext} onMap={()=>setFocusMap({kind:'entry',id})}/>
      {!achievements&&<StarButton id={id} name={item.name}/>}</>;
  }
  function turn(n:number){setPage(n);setExpanded(null);listTop.current?.scrollIntoView({block:'start'});}
  const options=achievements?Object.entries(achievementNames):orderedKinds.map(k=>[k,kindNames[k]]);
  const sectionNames=new Map(options.map(([id,n])=>[id,n]));
  const resetFilters=()=>{setOnlyStars(false);setQuery('');setReg('all');pickKind(browsingBosses?'boss':'all');setFilter('all');};
  function indexButton(id:string,label:string,n:number){return <button type="button" key={id} aria-pressed={kind===id} onClick={()=>pickKind(id)}><CatalogGlyph kind={id}/><span>{label}</span><small>{n}</small></button>;}
  function details(e:JournalEntry){
    const st=model.entry(e),terminals=e.steps?.filter(t=>t.terminal)??[];
    return <div className="jr-details">
      {e.warning&&<p className="jr-warning">{e.warning}</p>}
      {e.material?<MaterialDetails key={e.id+'/'+reg} entry={e} region={reg} names={names} character={!!payload.currentCharacter} partial={payload.journal?.materialRouteCounts} stock={payload.journal?.materialStock?(payload.journal.materialStock[e.id]??{bag:0,chest:0}):undefined}
        bell={model.byId.get(e.material.bellId??'')} bellMap={()=>{const id=e.material!.bellId!;return <>{mapLink(model.byId.get(id)!.name,{kind:'entry',id})}{itemWiki(id)}</>;}}
        showRoutes={routes=>setFocusMap({kind:'routes',id:e.id,routes:routes.map(r=>r.id)})}
        routeMap={r=>mapLink(r.place,{kind:'route',id:e.id,step:r.id})} routeDone={r=>done(model.state(r.id))}
        routeControl={r=>{const s=model.state(r.id),n=payload.journal?.materialRouteCounts?.[r.id];return s==='static'?null:<span className="jr-check"><Evidence s={s} label={n&&s!=='manual'?('存档已取 '+n+' / '+r.quantity):undefined}/>{storage&&s!=='flag'&&<button type="button" disabled={loading} onClick={()=>mark(r.id)}>{s==='manual'?'撤销地点补记':'标记此处已取齐'}</button>}</span>;}}
        record={st==='manual'&&model.state(e.id)!=='manual'?<Evidence s={st}/>:controls(e.id,st)}/>
      :e.kind==='quest'?<>
        {e.id==='q-ranni-the-witch'&&payload.currentCharacter&&<p className="jr-note">{payload.journal.ranniInOtherSave?'同一角色的其他存档已确认菈妮支线终点。下列步骤仍按这份存档逐项核对。':'下列步骤按这份存档逐项核对。为菈妮戴上戒指后，还需要在终战选择召唤她，才会达成「星星时代」。'}</p>}
        {e.id==='q-melina'&&payload.journal?.erdtreeBurned&&terminals.every(t=>model.state(t.id)==='unknown')&&<p className="jr-note">存档已记录黄金树燃烧。点火者仍需核对。</p>}
        <p className="jr-detail-title">支线步骤{terminals.length>1?' · 完成任一结局即可':''}</p>
        <ol className="jr-steps">{e.steps?.map(t=><li key={t.id}>
          <div><strong>{t.name}</strong><small>{names.get(t.region)}　{t.place}</small>{t.branch&&<em>{t.branch}</em>}{t.manualNote&&<small>{t.manualNote}</small>}{mapLink(t.name,{kind:'quest',id:e.id,step:t.id})}</div>
          {controls(t.id,model.state(t.id),t.terminal?terminals.filter(v=>v!==t).map(v=>v.id):[])}
        </li>)}</ol>
      </>:e.kind==='dungeon'?<>
        {e.discovery&&<div className="jr-fact"><span>入口赐福　{itemWiki(e.discovery)}</span>{controls(e.discovery,model.state(e.discovery))}</div>}
        {(e.bosses??[]).length>0?<><p className="jr-detail-title">地牢首领</p>{e.bosses!.map(id=><div className="jr-fact" key={id}><span><strong className="jr-fact-name">{model.byId.get(id)?.name}</strong>{e.finalBosses?.includes(id)&&<small className="jr-fact-note">通关目标</small>}　{itemWiki(id)}</span>{controls(id,model.state(id))}</div>)}</>:
        <div className="jr-fact"><span>{e.subtype==='锻造遗迹'?'调查最深处的祭坛':'探索终点'}</span>{controls(e.id,st)}</div>}
        <p className="jr-detail-title">地牢奖励 <span>{(e.rewards??[]).filter(id=>done(model.state(id))).length} / {(e.rewards??[]).length}</span></p>
        {e.rewards?.length?<ul className="jr-steps">{e.rewards.map(id=>{const item=model.byId.get(id);return item?<li key={id}><div><strong>{item.name}</strong><small lang="en">{item.enName}</small>{mapLink(item.name,{kind:'entry',id})}{itemWiki(id)}</div>{controls(id,model.state(id))}</li>:null;})}</ul>:<p className="jr-note">此处没有单列的约定范围内奖励。</p>}
      </>:<>
        <p className="jr-detail-title">{e.kind==='grace'?'赐福所在地点':e.kind==='boss'?'首领所在地点':'获取地点'}</p>
        <ul className="jr-places">{e.locations.map((l,i)=><li key={i}><MapPin size={14}/><strong>{l.place||names.get(l.region)}</strong>{l.place&&l.place!==names.get(l.region)&&<span>{names.get(l.region)}</span>}{l.method&&<small>{l.method}</small>}</li>)}</ul>
        <div className="jr-fact"><span>当前角色记录</span>{controls(e.id,st)}</div>
      </>}
    </div>;
  }
  function renderEntry(e:JournalEntry){
    const st=model.entry(e);const local=(reg==='all'?e.locations:e.locations.filter(l=>l.region===reg))[0];
    const isOpen=expanded===e.id;const r=e.rewards??[];
    const group=groups.get(e.id),region=names.get(local?.region);
    const regionCount=e.material&&reg==='all'?new Set(e.material.routes.filter(r=>r.source!=='legacy').map(r=>r.region)).size:0;
    const context=group?[bossFilter==='all'&&bossLabels[group],region,local?.place!==region?local?.place:null]:[e.subtype??kindNames[e.kind],regionCount>1?regionCount+' 个地区':region];
    return <article className={'jr-row'+(isOpen?' is-open':'')} key={e.id} id={'jr-row-'+e.id}><div className="jr-row-line">
      <button className="jr-row-head" type="button" aria-expanded={isOpen} onClick={()=>toggle(e.id)}>
        <span className="entry-glyph">{group?<BossGlyph group={group} size={20}/>:<CatalogGlyph kind={e.kind} size={20}/>}</span>
        <EntryName name={e.name} english={e.enName} context={context.filter(Boolean).join('　')}/>
        {!(group&&st==='static'&&e.locations.length===1)&&<span className="jr-side-status">{st==='static'?<small>{e.steps?.length?e.steps.length+' 个步骤':e.kind==='dungeon'?r.length+' 项奖励':e.material?materialSummary(e.material.routes.filter(r=>reg==='all'||r.region===reg)):new Set(e.locations.map(l=>l.region+'|'+l.place)).size+' 处地点'}</small>:e.kind==='dungeon'?<><Evidence s={st} label={done(st)?'已通关':st==='open'?'未通关':stateLabels[st]}/><small>奖励 {r.filter(id=>done(model.state(id))).length} / {r.length}</small></>:<Evidence s={st} label={group&&st==='open'?'未击败':undefined}/>}</span>}
        <ChevronDown size={16} className="jr-caret"/>
      </button>{rowActions(e)}</div>{isOpen&&details(e)}
    </article>;
  }
  function renderTrophy({a,s,matched}:typeof trophyRows[number]){
    const isOpen=expanded===a.id;
    const localList=(onlyStars&&!stars.has(trophyStar(a)))||reg!=='all'||!!query.trim()||(!steam&&a.category.startsWith('legendary_')&&['done','missing','unknown'].includes(filter));
    const unlockTime=steam?.unlocked[a.id];
    const showSteps=fullSet||!localList?a.allSteps:matched;
    const autoPreview=!isOpen&&localList&&a.category.startsWith('legendary_');
    return <article className={'jr-row'+(isOpen?' is-open':'')} key={a.id} id={'jr-row-'+a.id}><div className="jr-row-line">
      <button className="jr-row-head jr-trophy-head" type="button" aria-expanded={isOpen} onClick={()=>toggle(a.id)}>
        <img className="jr-trophy-art" src={siteAsset('assets/achievements/'+a.id+'.webp')}
          alt="" width={64} height={64} loading="lazy" decoding="async"/>
        <EntryName name={a.name} english={a.enName} context={achievementNames[a.category]}/>
        <span className="jr-side-status">{s==='static'?<small>{a.category.startsWith('legendary_')?'全套 '+a.allSteps.length+' 件':a.allSteps.length?a.allSteps.length+' 项条件':'成就条件'}</small>:<><Evidence s={s}/>{a.category.startsWith('legendary_')&&<small>{steam?'角色 ':'全套 '}{a.allSteps.filter(t=>done(model.step(a,t))).length} / {a.allSteps.length}</small>}</>}</span><ChevronDown size={16} className="jr-caret"/>
      </button>{rowActions(a)}</div>
      {autoPreview&&<div className="jr-match">{matched.map(t=><span key={t.id}>{done(model.step(a,t))?'✓ ':''}{t.name}<StarButton id={stepStar(a,t)} name={t.name}/></span>)}</div>}
      {isOpen&&<div className="jr-details"><p className="jr-note">{a.description}</p>
        {s==='steam'&&<p className="jr-note jr-steam-proof">Steam 账号已解锁{unlockTime?' · '+new Date(unlockTime*1000).toLocaleString('zh-CN',{hour12:false}):''}。{!a.unlocked&&'当前角色的存档还不能确认全部条件。'}</p>}
        {s==='locked'&&a.unlocked&&<p className="jr-note">当前角色已满足条件，Steam 本机记录尚未显示解锁。</p>}
        {a.category==='ending'&&payload.currentCharacter&&<p className="jr-note jr-ending-proof">{a.endingEvidence==='finalFlag'?'这份存档记录了该结局的通关标记。':a.endingEvidence==='cutscene'?'这份存档同时记录了通关和「'+a.name+'」的结局过场。':a.endingEvidence==='otherSave'?'同一角色的其他存档已确认这个结局'+(a.observedNgPlus!=null?'（在'+journeyLabel(a.observedNgPlus)+'存档中读取）':'')+'。下方的支线准备步骤仍按当前存档核对。':s==='manual'?'已为这个角色手动补记此结局。':'这份存档没有能确认该结局的记录。若在其他周目达成，可导入当时的存档，或确认属于此角色后手动补记。'}</p>}
        {a.missableWarning&&!done(s)&&<p className="jr-warning">{a.missableWarning}</p>}
        {localList&&matched.length<a.allSteps.length&&<button className="jr-link" type="button" onClick={()=>setFullSet(!fullSet)}>{fullSet?'仅看当前匹配':'查看完整清单（'+a.allSteps.length+'）'}</button>}
        <ol className="jr-steps">{showSteps.map(t=>{const linked=t.collectionId?model.byId.get(t.collectionId):null;return <li key={t.id}><div><strong>{t.name}</strong><small>{[...new Set(model.locations(a,t).map(l=>names.get(l.region)??l.place))].join(' / ')}</small>{linked&&<small lang="en">{linked.enName}</small>}<p>{t.route}</p>
          {t.missableWarning&&<em>{t.missableWarning}</em>}{mapLink(t.name,{kind:'achievement',id:a.id,step:t.id})}{linked&&itemWiki(linked.id)}{stepStar(a,t)!==trophyStar(a)&&<StarButton label id={stepStar(a,t)} name={linked?.name??t.name}/>}{t.bossId&&<button type="button" className="jr-link" onClick={()=>onMap(t.regionId,t.bossId)}>查看首领舆图</button>}</div>
          {controls(model.stepId(a,t),model.step(a,t))}
        </li>;})}</ol>
        {(!steam&&!a.category.startsWith('legendary_')&&a.category!=='boss'&&a.id!=='elden_ring')&&<div className="jr-fact"><span>整项成就</span>{controls('a-'+a.id,s)}</div>}
        {a.routeSummary&&<p className="jr-note">{a.routeSummary}</p>}
        {!hosted&&<button className="jr-link" type="button" onClick={()=>onAsk('怎样完成「'+a.name+'」？',a.id)}>询问顾问</button>}
      </div>}
    </article>;
  }
  return <section className="view-panel jr-panel" aria-label={achievements?'全成就':'全收集'}>
    <ArchiveCover kind={achievements?'achievements':'collection'} title={achievements?'全成就':kind==='material'?'强化材料':'全收集'} english={achievements?'Achievements':kind==='material'?'Upgrade materials':'Collection catalogue'}
      description={achievements?'逐项核对传说收藏、首领与结局，查看达成条件。':kind==='material'?'按等级查看强化用量、拾取路线与铃珠。':browsingBosses?'按分区和地点查找首领，核对击败进度。':'按地区查找装备、人物支线与地牢。'} actions={saveControls}/>
    <div className="jr-wrapper"><div className="jr-editionbar"><div className="jr-editions" role="group" aria-label="游戏内容">{(['base','dlc'] as const).map(x=><button key={x} type="button" aria-pressed={edition===x} onClick={()=>{if(edition!==x)changeEdition(x);}}>{x==='base'?<Sprout size={17}/>:<MoonStar size={16}/>}<span>{x==='base'?'游戏本体':'黄金树幽影 DLC'}</span></button>)}</div>
      {counts.total>0&&<div className="jr-meter"><span>{steam?'Steam':payload.currentCharacter?'角色进度':'图鉴收录'}</span><b>{payload.currentCharacter?counts.checked+' / ':''}{counts.total}</b>{payload.currentCharacter?<span className="jr-track"><i style={{width:(counts.checked/counts.total*100)+'%'}}/></span>:<span>项</span>}</div>}
    </div>
    {achievements&&edition==='dlc'?<div className="jr-blank"><Trophy size={32}/><h2>幽影之地没有独立的平台成就</h2><p>本体的 42 项成就单独统计。幽影之地的首领、地牢、装备和支线可以在全收集中查看。</p><button className="jr-action" onClick={onCollection}>查看 DLC 全收集 <ArrowRight size={15}/></button></div>:
    <div className="jr-layout"><aside className="jr-index" aria-label={achievements?'成就分类':'收集目录'}><h2>{achievements?'成就分类':'收集目录'}</h2>
      {indexButton('all',achievements?'全部成就':'全部类别',counts.total)}
      {(achievements?trophySections:collectionSections).map(([title,ids])=><div className="index-group" key={title}><h3>{title}</h3>{ids.filter(id=>counts.c[id]).map(id=>indexButton(id,sectionNames.get(id)!,counts.c[id]))}</div>)}</aside>
      <div className="jr-main"><div className="jr-tools" ref={listTop}><div className="jr-search"><Search size={18} aria-hidden/><input ref={searchRef} aria-label={achievements?'检索成就或条件':'检索收集条目'} value={query} onChange={e=>{setQuery(e.target.value);reset();}} placeholder={achievements?'搜索成就、传说物品或地区':browsingBosses?'搜索首领、分区、地点或英文名':'搜索物品、NPC、地点或英文名'}/>{query?<button aria-label="清空检索" onClick={()=>{setQuery('');reset();searchRef.current?.focus();}}><X size={15}/></button>:<kbd aria-hidden="true">/</kbd>}</div>
        <div className="jr-selects"><label className="jr-mobile-kind">类别<select value={kind} onChange={e=>pickKind(e.target.value)}><option value="all">全部类别</option>{options.filter(([id])=>counts.c[id]).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
        <label>地区<select aria-label="按实际地点筛选地区" value={reg} onChange={e=>{setReg(e.target.value);if(kind==='material')setPage(0);else reset();}}><option value="all">全部地区</option>{regions.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <label>进度<select aria-label="筛选进度" value={filter} onChange={e=>{setFilter(e.target.value as Filter);reset();}}><option value="all">全部状态</option><option value="missing">{steam?'未解锁':browsingBosses?'未确认击败':'尚未确认完成'}</option><option value="done">{steam?'已解锁':browsingBosses?'已击败':'已完成'}</option>{!steam&&<option value="unknown">待确认</option>}{achievements&&<><option value="explored">已探索地区遗漏</option><option value="missable">可错过</option></>}</select></label></div></div>
        {(!payload.currentCharacter||!payload.journal.readable)&&<p className="jr-caption">{!payload.currentCharacter?'可直接查阅图鉴。导入 .co2 或 .sl2 后可核对角色进度。':'此槽位的物品或事件数据未通过校验，仍可查看或补记。'}</p>}
        {achievements&&payload.currentCharacter&&<AchievementSource steam={steam} steamAvailable={steamAvailable}
          onSteamMode={enabled=>{onSteamMode(enabled);reset();}} onRefresh={onRefresh} onSteamFile={onSteamFile} loading={loading}/>}
        {!achievements&&kind==='material'&&<MaterialFilters entries={entries} family={family} grade={grade} onFamily={f=>{setSelection({section:'material',family:f,grade:'all'});setReg('all');reset();}} onGrade={g=>{setSelection({section:'material',family,grade:g});reset();}}/>}
        {browsingBosses&&<BossFilters groups={groups} matches={matches} active={bossFilter}
          select={next=>{setBossFilter(next);reset();}}
          completed={payload.currentCharacter&&payload.journal.readable?results.filter(e=>done(model.entry(e))).length:undefined}/>}
        {storageError&&<p role="alert" className="jr-warning">浏览器无法保存补记，本次打开页面期间仍可使用。</p>}
        <div className="jr-results"><div className="jr-result-title"><h2>{kind==='all'?(achievements?'成就清单':'收集清单'):browsingBosses&&bossFilter!=='all'?bossLabels[bossFilter]:sectionNames.get(kind)}</h2><span aria-live="polite">{size} 项</span>{reg!=='all'&&<small>{names.get(reg)}</small>}</div><div className="jr-result-actions"><button className="jr-stars-toggle" type="button" aria-pressed={onlyStars}
            onClick={()=>{setOnlyStars(!onlyStars);reset();}}>只看星标</button>{(query||reg!=='all'||filter!=='all'||grade!=='all'||family!=='all'||bossFilter!=='all')&&<button className="jr-reset" onClick={resetFilters} type="button">重置筛选</button>}<button className="jr-toggle-map" type="button" aria-expanded={mapOpen} aria-controls="jr-filter-map" onClick={()=>setMapOpen(!mapOpen)}><MapIcon size={16}/>{mapOpen?'收起地图':'显示地图'}</button></div></div>
        {mapOpen&&<div id="jr-filter-map"><Suspense fallback={<p className="jr-caption">正在载入地图…</p>}><JournalMap targets={mapTargets} region={reg} edition={edition} viewKey={JSON.stringify([mode,edition,kind,family,grade,bossFilter,reg,filter,query.trim(),payload.journal?.profileKey,onlyStars])} names={names} onReveal={reveal} conditions={achievements}/></Suspense></div>}
        {!size?<div className="jr-blank"><Compass size={27}/><h3>{onlyStars?'当前筛选下没有星标':'没有匹配的条目'}</h3><p>可以换个名称，或清除地区、类别和进度筛选。</p><button className="jr-link" onClick={resetFilters}>清除筛选</button></div>:
        <div className="jr-list">{achievements?trophyRows.slice(p*PAGE,(p+1)*PAGE).map(renderTrophy):results.slice(p*PAGE,(p+1)*PAGE).map(renderEntry)}</div>}
        {size>PAGE&&<div className="jr-pagination"><button disabled={p===0} onClick={()=>turn(p-1)}><ArrowLeft size={14}/>上一页</button><span>{p+1} / {pages}</span><button disabled={p>=pages-1} onClick={()=>turn(p+1)}>下一页<ArrowRight size={14}/></button></div>}
      </div></div>}</div>
    {focusMap&&focused&&<Suspense fallback={<p className="jr-map-loading" role="status">正在载入条目地图…</p>}><MapDialog title={focused.title} onClose={()=>setFocusMap(null)}><JournalMap targets={focused.targets} region="all" edition={edition} viewKey={JSON.stringify(focusMap)} names={names} individual conditions={focusMap.kind==='achievement'}/></MapDialog></Suspense>}
    </section>;
}
export function JournalView(props:Props) {
  const [mapOpen,setMapOpen]=useState(false);
  const [selection,setSelection]=useState<CollectionSelection>({section:props.initialSection??'all',family:'all',grade:'all'});
  // Keep a comparison on the same region, query and expanded row when switching characters.
  return <JournalBody key={[props.mode,props.edition].join('/')} {...props} mapOpen={mapOpen} setMapOpen={setMapOpen} selection={selection} setSelection={setSelection}/>;
}

