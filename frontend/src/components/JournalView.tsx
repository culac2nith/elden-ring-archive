import { hosted } from '../runtime';
import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, CircleHelp, Compass, MapPin, Search, Trophy, Upload, UserRound, X } from 'lucide-react';
import type { AchievementEntry, SaveAnalysisPayload } from '@shared/contract';
import type { Edition, JournalCatalog, JournalEntry } from '@shared/journal';
import { achievementNames, createJournalModel, done, kindNames, manualKey, normalize, searchText, type Status } from '../journalModel';
import '../styles/journal.css';

type Filter='all'|'missing'|'done'|'unknown'|'explored'|'missable';
interface Props {
  mode:'collection'|'achievements'; catalog:JournalCatalog; payload:SaveAnalysisPayload; edition:Edition;
  changeEdition:(e:Edition)=>void; loading:boolean; onUpload:(file:File)=>void; onSlot:(n:number)=>void;
  onCollection:()=>void; onMap:(id:string,boss?:string|null)=>void; onAsk:(prompt:string,id:string)=>void;
  initial?:'all'|'explored'|'incomplete'|'missable';
}
const stateLabels:Record<Status,string>={held:'已持有',flag:'存档已确认',manual:'已补记',open:'未完成',unknown:'待确认',static:'未导入存档',complete:'已完成'};
const orderedKinds=['quest','dungeon','boss','grace','weapon','shield','armor','talisman','ash','spirit','sorcery','incantation','tear','cookbook','key'] as const;
const PAGE=30;
function EntryName({name,english,context}:{name:string;english:string;context:string}){
  return <span className="jr-item-text"><strong>{name}</strong>
    <span className="jr-item-meta"><span>{context}</span>{english&&<small lang="en">{english}</small>}</span>
  </span>;
}
function Evidence({s,label}:{s:Status;label?:string}){
  return <span className={'jr-state '+(done(s)?'yes':s)}>{done(s)?<Check size={13}/>:s==='unknown'?<CircleHelp size={13}/>:<i/>}{label??stateLabels[s]}</span>;
}
function readMarks(key:string|null):Set<string>{
  if(!key)return new Set();
  try{const a=JSON.parse(localStorage.getItem(key)??'[]');return new Set(Array.isArray(a)?a.filter((s:unknown)=>typeof s==='string'):[]);}catch{return new Set();}
}
function JournalBody({mode,catalog,payload,edition,changeEdition,loading,onUpload,onSlot,onCollection,onMap,onAsk,initial}:Props){
  const achievements=mode==='achievements';
  const [kind,setKind]=useState('all'),[reg,setReg]=useState('all'),[query,setQuery]=useState('');
  const [filter,setFilter]=useState<Filter>(initial==='incomplete'?'missing':initial??'all');
  const [page,setPage]=useState(0),[expanded,setExpanded]=useState<string|null>(null),[fullSet,setFullSet]=useState(false);
  const input=useRef<HTMLInputElement>(null),listTop=useRef<HTMLDivElement>(null);
  const storage=payload.journal?.profileKey?'er.journal.v1.'+payload.source.fileType+'.'+payload.journal.profileKey:null;
  const [markState,setMarkState]=useState(()=>({profile:storage,values:readMarks(storage)}));
  const marks=useMemo(()=>markState.profile===storage ? markState.values : readMarks(storage),[markState,storage]);
  const [storageError,setStorageError]=useState(false);
  const model=useMemo(()=>createJournalModel(catalog,payload,marks),[catalog,payload,marks]);
  const names=useMemo(()=>new Map(catalog.regions.map(r=>[r.id,r.name])),[catalog]);
  const entries=useMemo(()=>catalog.entries.filter(e=>e.part===edition),[catalog,edition]);
  const counts=useMemo(()=>{
    const c:Record<string,number>={};let checked=0;
    if(achievements){for(const a of edition==='base'?payload.achievements:[]){c[a.category]=(c[a.category]??0)+1;if(done(model.achStates.get(a.id)!))checked++;}}
    else for(const e of entries){c[e.kind]=(c[e.kind]??0)+1;if(done(model.entry(e)))checked++;}
    return {c,checked,total:Object.values(c).reduce((n,v)=>n+v,0)};
  },[entries,edition,model,achievements,payload.achievements]);
  const regions=useMemo(()=>{
    const ids=new Set<string>();
    if(achievements){for(const a of payload.achievements)for(const s of a.allSteps)for(const l of model.locations(a,s))ids.add(l.region);}
    else for(const e of entries)for(const l of e.locations)ids.add(l.region);
    return catalog.regions.filter(r=>ids.has(r.id));
  },[catalog,entries,model,payload.achievements,achievements]);
  function mark(id:string,others:string[]=[]){
    if(!storage||loading)return;
    const key=manualKey(id,model.ng),next=new Set(marks);
    if(next.has(key))next.delete(key);else{for(const sibling of others)next.delete(manualKey(sibling,model.ng));next.add(key);}
    try{localStorage.setItem(storage,JSON.stringify([...next]));setStorageError(false);}catch{setStorageError(true);}
    setMarkState({profile:storage,values:next});
  }
  function controls(id:string,s:Status,others:string[]=[]){
    return <span className="jr-check"><Evidence s={s}/>{storage&&(s==='unknown'||s==='open'||s==='manual')&&<button type="button" disabled={loading} onClick={()=>mark(id,others)}>{s==='manual'?'撤销补记':'手动确认'}</button>}</span>;
  }
  function accepts(s:Status){return filter==='done'?done(s):filter==='missing'?!done(s):filter==='unknown'?s==='unknown':true;}
  const results=useMemo(()=>{
    if(achievements||!entries.length)return [];
    return entries.filter(e=>{
      if(kind!=='all'&&kind!==e.kind||!accepts(model.entry(e)))return false;
      const locs=reg==='all'?e.locations:e.locations.filter(l=>l.region===reg);
      if(reg!=='all'&&!locs.length)return false;
      if(!query.trim())return true;
      const steps=e.steps?.filter(s=>reg==='all'||s.region===reg)??[];
      return searchText([e.name,e.enName,kindNames[e.kind],e.subtype,model.regionText(locs),...steps.map(s=>s.name+' '+s.place),
        ...(e.rewards??[]).map(id=>{const r=model.byId.get(id);return r?r.name+' '+r.enName:'';})].join(' '),query);
    }).sort((a,b)=>{
      const q=normalize(query),rank=(e:JournalEntry)=>!q?0:[e.name,e.enName].some(t=>normalize(t)===q)?0:[e.name,e.enName].some(t=>normalize(t).includes(q))?1:2;
      return rank(a)-rank(b)||orderedKinds.indexOf(a.kind)-orderedKinds.indexOf(b.kind)||a.name.localeCompare(b.name,'zh-CN');
    });
  },[achievements,entries,kind,reg,query,filter,model]);
  function stepMatches(a:AchievementEntry,s:AchievementEntry['allSteps'][number]){
    const i=s.collectionId?model.byId.get(s.collectionId):undefined;
    return searchText([s.name,s.id.replaceAll('_',' '),i?.name,i?.enName,s.route,model.regionText(model.locations(a,s))].join(' '),query);
  }
  const trophyRows=useMemo(()=>{
    if(!achievements||edition==='dlc')return [];
    return payload.achievements.flatMap(a=>{
      const s=model.achStates.get(a.id)!;
      const filterSteps=a.category.startsWith('legendary_')&&['done','missing','unknown'].includes(filter);
      if(kind!=='all'&&kind!==a.category||!filterSteps&&!accepts(s)||filter==='explored'&&(!a.inExploredRegion||done(s))||filter==='missable'&&(!a.missable||done(s)))return [];
      const local=a.allSteps.filter(t=>reg==='all'||model.locations(a,t).some(l=>l.region===reg));
      if(reg!=='all'&&!local.length)return [];
      const titleHit=searchText(a.name+' '+a.enName+' '+achievementNames[a.category]+' '+a.description,query);
      const matched=local.filter(t=>(titleHit||stepMatches(a,t))&&(!filterSteps||accepts(model.step(a,t))));
      if((!titleHit||filterSteps)&&!matched.length)return [];
      return [{a,s,matched}];
    });
  },[payload.achievements,achievements,edition,kind,reg,query,filter,model]);
  function reset(){setPage(0);setExpanded(null);setFullSet(false);}
  function pickKind(k:string){setKind(k);reset();}
  function toggle(id:string){setExpanded(expanded===id?null:id);setFullSet(false);}
  const size=achievements?trophyRows.length:results.length;
  const pages=Math.max(1,Math.ceil(size/PAGE)),p=Math.min(page,pages-1);
  function turn(n:number){setPage(n);setExpanded(null);listTop.current?.scrollIntoView({block:'start'});}
  const options=achievements?Object.entries(achievementNames):orderedKinds.map(k=>[k,kindNames[k]]);
  function details(e:JournalEntry){
    const st=model.entry(e),terminals=e.steps?.filter(t=>t.terminal)??[];
    return <div className="jr-details">
      {e.warning&&<p className="jr-warning">{e.warning}</p>}
      {e.kind==='quest'?<>
        <p className="jr-detail-title">支线步骤{terminals.length>1?' · 完成任一结局即可':''}</p>
        <ol className="jr-steps">{e.steps?.map(t=><li key={t.id}>
          <div><strong>{t.name}</strong><small>{names.get(t.region)}　{t.place}</small>{t.branch&&<em>{t.branch}</em>}</div>
          {t.terminal&&!done(model.state(t.id))&&terminals.some(v=>v.id!==t.id&&model.state(v.id)==='flag')?<span className="jr-state">本周目已走另一分支</span>:controls(t.id,model.state(t.id),t.terminal?terminals.filter(v=>v!==t).map(v=>v.id):[])}
        </li>)}</ol>
      </>:e.kind==='dungeon'?<>
        {e.discovery&&<div className="jr-fact"><span>入口赐福</span>{controls(e.discovery,model.state(e.discovery))}</div>}
        {(e.bosses??[]).length>0?<><p className="jr-detail-title">地牢首领</p>{e.bosses!.map(id=><div className="jr-fact" key={id}><span><strong className="jr-fact-name">{model.byId.get(id)?.name}</strong>{e.finalBosses?.includes(id)&&<small className="jr-fact-note">通关目标</small>}</span>{controls(id,model.state(id))}</div>)}</>:
        <div className="jr-fact"><span>{e.subtype==='锻造遗迹'?'调查最深处的祭坛':'探索终点'}</span>{controls(e.id,st)}</div>}
        <p className="jr-detail-title">地牢奖励 <span>{(e.rewards??[]).filter(id=>done(model.state(id))).length} / {(e.rewards??[]).length}</span></p>
        {e.rewards?.length?<ul className="jr-steps">{e.rewards.map(id=>{const item=model.byId.get(id);return item?<li key={id}><div><strong>{item.name}</strong><small>{item.enName}</small></div>{controls(id,model.state(id))}</li>:null;})}</ul>:<p className="jr-note">此处没有单列的约定范围内奖励。</p>}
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
    return <article className={'jr-row'+(isOpen?' is-open':'')} key={e.id}>
      <button className="jr-row-head" type="button" aria-expanded={isOpen} onClick={()=>toggle(e.id)}>
        <EntryName name={e.name} english={e.enName} context={[e.subtype??kindNames[e.kind],names.get(local?.region)].filter(Boolean).join('　')}/>
        <span className="jr-side-status">{e.kind==='dungeon'?<><Evidence s={st} label={done(st)?'已通关':st==='open'?'未通关':stateLabels[st]}/><small>奖励 {r.filter(id=>done(model.state(id))).length} / {r.length}</small></>:<Evidence s={st}/>}</span>
        <ChevronDown size={16} className="jr-caret"/>
      </button>{isOpen&&details(e)}
    </article>;
  }
  function renderTrophy({a,s,matched}:typeof trophyRows[number]){
    const isOpen=expanded===a.id;
    const localList=reg!=='all'||!!query.trim()||(a.category.startsWith('legendary_')&&['done','missing','unknown'].includes(filter));
    const showSteps=fullSet||!localList?a.allSteps:matched;
    const autoPreview=!isOpen&&localList&&a.category.startsWith('legendary_');
    return <article className={'jr-row'+(isOpen?' is-open':'')} key={a.id}>
      <button className="jr-row-head" type="button" aria-expanded={isOpen} onClick={()=>toggle(a.id)}>
        <EntryName name={a.name} english={a.enName} context={achievementNames[a.category]}/>
        <span className="jr-side-status"><Evidence s={s}/>{a.category.startsWith('legendary_')&&<small>全套 {a.allSteps.filter(t=>done(model.step(a,t))).length} / {a.allSteps.length}</small>}</span><ChevronDown size={16} className="jr-caret"/>
      </button>
      {autoPreview&&<div className="jr-match">{matched.map(t=><span key={t.id}>{done(model.step(a,t))?'✓ ':''}{t.name}</span>)}</div>}
      {isOpen&&<div className="jr-details"><p className="jr-note">{a.description}</p>{a.missableWarning&&<p className="jr-warning">{a.missableWarning}</p>}
        {localList&&matched.length<a.allSteps.length&&<button className="jr-link" type="button" onClick={()=>setFullSet(!fullSet)}>{fullSet?'仅看当前匹配':'查看完整清单（'+a.allSteps.length+'）'}</button>}
        <ol className="jr-steps">{showSteps.map(t=>{const linked=t.collectionId?model.byId.get(t.collectionId):null;return <li key={t.id}><div><strong>{t.name}</strong><small>{[...new Set(model.locations(a,t).map(l=>names.get(l.region)??l.place))].join(' / ')}</small>{linked&&<small lang="en">{linked.enName}</small>}<p>{t.route}</p>
          {t.missableWarning&&<em>{t.missableWarning}</em>}<button type="button" className="jr-link" onClick={()=>onMap(t.regionId,t.bossId)}>查看地区舆图</button></div>
          {controls(model.stepId(a,t),model.step(a,t))}
        </li>;})}</ol>
        {(!a.category.startsWith('legendary_')&&a.category!=='boss'&&a.id!=='elden_ring')&&<div className="jr-fact"><span>整项成就</span>{controls('a-'+a.id,s)}</div>}
        {a.routeSummary&&<p className="jr-note">{a.routeSummary}</p>}
        {!hosted&&<button className="jr-link" type="button" onClick={()=>onAsk('怎样完成「'+a.name+'」？',a.id)}>询问顾问</button>}
      </div>}
    </article>;
  }
  return <section className="view-panel jr-panel" aria-label={achievements?'全成就':'全收集'}>
    <div className="jr-wrapper"><header className="jr-header"><div>
      <h1>{achievements?<Trophy aria-hidden/>:<BookOpen aria-hidden/>}{achievements?'全成就':'全收集'}</h1>
      <p>{achievements?'逐地区核对成就条件与传说物品。':'按地区查找装备、支线与地牢，核对这个角色还缺什么。'}</p></div>
      <div className="jr-save">{payload.slots.length>0&&<label><UserRound size={15}/><select aria-label="当前角色" value={payload.selectedSlotIndex} disabled={loading} onChange={e=>onSlot(Number(e.target.value))}>{payload.slots.map(c=><option value={c.slotIndex} key={c.slotIndex}>{c.name} · Lv.{c.level} · 槽位 {c.slotIndex+1}</option>)}</select></label>}
      <button type="button" disabled={loading} onClick={()=>input.current?.click()}><Upload size={14}/>{loading?'读取中…':'导入存档'}</button><input aria-label="导入无缝联机或本体存档" hidden ref={input} type="file" accept=".co2,.sl2" onChange={e=>{const f=e.target.files?.[0];if(f)onUpload(f);e.target.value='';}}/></div>
    </header>
    <div className="jr-editionbar"><div className="jr-editions" role="group" aria-label="游戏内容">{(['base','dlc'] as const).map(x=><button key={x} type="button" aria-pressed={edition===x} onClick={()=>{if(edition!==x)changeEdition(x);}}>{x==='base'?'游戏本体':'黄金树幽影 DLC'}</button>)}</div>
      {counts.total>0&&<div className="jr-meter"><span>{payload.currentCharacter?'角色进度':'图鉴收录'}</span><b>{payload.currentCharacter?counts.checked+' / ':''}{counts.total}</b><span className="jr-track"><i style={{width:(counts.checked/counts.total*100)+'%'}}/></span></div>}
    </div>
    {achievements&&edition==='dlc'?<div className="jr-blank"><Trophy size={32}/><h2>幽影之地没有独立的平台成就</h2><p>本体的 42 项成就单独统计。幽影之地的首领、地牢、装备和支线可以在全收集中查看。</p><button className="jr-action" onClick={onCollection}>查看 DLC 全收集 <ArrowRight size={15}/></button></div>:
    <div className="jr-layout"><aside className="jr-index"><h2>{achievements?'成就分类':'收集目录'}</h2>
      <button type="button" aria-pressed={kind==='all'} onClick={()=>pickKind('all')}>全部{achievements?'成就':'类别'}<span>{counts.total}</span></button>
      {options.filter(([id])=>counts.c[id]).map(([id,n])=><button type="button" key={id} aria-pressed={kind===id} onClick={()=>pickKind(id)}>{n}<span>{counts.c[id]}</span></button>)}</aside>
      <div className="jr-main"><div className="jr-tools" ref={listTop}><label className="jr-search"><Search size={16}/><input aria-label={achievements?'检索成就或条件':'检索收集条目'} value={query} onChange={e=>{setQuery(e.target.value);reset();}} placeholder={achievements?'搜索成就、传说物品或地区':'搜索物品、NPC、地点或英文名'}/>{query&&<button aria-label="清空检索" onClick={()=>{setQuery('');reset();}}><X size={14}/></button>}</label>
        <div className="jr-selects"><label className="jr-mobile-kind">类别<select value={kind} onChange={e=>pickKind(e.target.value)}><option value="all">全部类别</option>{options.filter(([id])=>counts.c[id]).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
        <label>地区<select aria-label="按实际地点筛选地区" value={reg} onChange={e=>{setReg(e.target.value);reset();}}><option value="all">全部地区</option>{regions.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <label>进度<select aria-label="筛选进度" value={filter} onChange={e=>{setFilter(e.target.value as Filter);reset();}}><option value="all">全部状态</option><option value="missing">尚未确认完成</option><option value="done">已完成</option><option value="unknown">待确认</option>{achievements&&<><option value="explored">已探索地区遗漏</option><option value="missable">可错过</option></>}</select></label></div></div>
        <p className="jr-caption">{!payload.currentCharacter?(hosted?'选择 .co2 或 .sl2 即可核对进度。存档仅在你的浏览器内解析。':'当前为图鉴模式。导入 .co2 或 .sl2 后即可核对角色进度。'):!payload.journal.readable?'当前槽位的物品和事件数据未通过校验。可以查看清单或手动补记。':'物品栏、仓库或事件记录可确认进度。没有可靠记录的条目可在展开后补记。'}{achievements?' 此处显示角色记录，无法读取 Steam 账号的成就历史。':''}</p>
        {storageError&&<p role="alert" className="jr-warning">浏览器无法保存补记，本次打开页面期间仍可使用。</p>}
        <div className="jr-results"><h2>{reg==='all'?'全部地区':names.get(reg)}{kind==='all'?'':' / '+(achievements?achievementNames[kind as AchievementEntry['category']]:kindNames[kind as JournalEntry['kind']])}</h2><span aria-live="polite">{size} 项</span></div>
        {!size?<div className="jr-blank"><Compass size={27}/><h3>没有匹配的条目</h3><p>可以换个名称，或清除地区、类别和进度筛选。</p><button className="jr-link" onClick={()=>{setQuery('');setReg('all');setKind('all');setFilter('all');reset();}}>清除筛选</button></div>:
        <div className="jr-list">{achievements?trophyRows.slice(p*PAGE,(p+1)*PAGE).map(renderTrophy):results.slice(p*PAGE,(p+1)*PAGE).map(renderEntry)}</div>}
        {size>PAGE&&<div className="jr-pagination"><button disabled={p===0} onClick={()=>turn(p-1)}><ArrowLeft size={14}/>上一页</button><span>{p+1} / {pages}</span><button disabled={p>=pages-1} onClick={()=>turn(p+1)}>下一页<ArrowRight size={14}/></button></div>}
      </div></div>}</div></section>;
}
export function JournalView(props:Props) {
  // Keep a comparison on the same region, query and expanded row when switching characters.
  return <JournalBody key={[props.mode,props.edition].join('/')} {...props}/>;
}

