import {useRef, type CSSProperties} from 'react';
import {ArrowUpRight, Check, ChevronDown, ChevronRight, Compass, FileArchive, Flame, FolderCog, Pause, Play, RefreshCw, ShieldAlert, ShieldCheck, Swords, Trophy, Upload, UserRound} from 'lucide-react';
import type {SaveAnalysisPayload} from '@shared/contract';
import {journeyLabel} from '../../../shared/endings';
import {hosted} from '../runtime';
import {RecordNumber,useRecordNumbers} from './RecordNumber';

interface OverviewViewProps {
  payload:SaveAnalysisPayload;loading:boolean;motion:boolean;onToggleMotion:()=>void;
  onRefresh:()=>void;onSelectSlot:(slotIndex:number)=>void;onUploadFile:(file:File)=>void;onOpenSettings:()=>void;
  onNavigate:(view:'collection'|'achievements'|'atlas',filter?:'explored'|'missable')=>void;
}
function playtime(s:number){return Math.floor(s/3600)+' 小时 '+Math.floor(s%3600/60)+' 分钟';}
function timestamp(s:string){const d=new Date(s);return Number.isNaN(d.getTime())?s:d.toLocaleString('zh-CN',{hour12:false});}
const stats=[['生命','vigor'],['集中','mind'],['耐力','endurance'],['力气','strength'],['灵巧','dexterity'],['智力','intelligence'],['信仰','faith'],['感应','arcane']] as const;

function RecordTrack({value,total,metric=false}:{value:number;total:number;metric?:boolean}){
  const progress=Math.max(0,Math.min(1,value/Math.max(total,1)));
  return <i className={'record-track'+(metric?' metric-track':'')} aria-hidden="true" data-empty={progress===0?'':undefined}>
    <b style={{width:(progress*100)+'%'}}/>
  </i>;
}

export function OverviewView({payload,loading,motion,onToggleMotion,onRefresh,onSelectSlot,onUploadFile,onOpenSettings,onNavigate}:OverviewViewProps){
  const {source,slots,currentCharacter:c,metrics:m}=payload,input=useRef<HTMLInputElement>(null);
  const metrics=[
    {label:'本体成就',Icon:Trophy,have:m.achievementsUnlocked,total:m.achievementsTotal,note:c?'已探索地区尚缺 '+m.exploredMissedAchievements+' 项':'按条件查看传说收藏与结局',go:()=>onNavigate('achievements',c?'explored':undefined)},
    {label:'区域首领',Icon:Swords,have:m.bossesDefeated,total:m.bossesTotal,note:c?'查找尚未击败的首领':'查看首领位置、打法与掉落',go:()=>onNavigate('atlas')},
    {label:'赐福点亮',Icon:Flame,have:m.gracesUnlocked,total:m.gracesTotal,note:c?'核对赐福与出发路线':'在本体舆图中查找赐福',go:()=>onNavigate('atlas')},
  ];
  const identity=[payload.journal.profileKey,payload.selectedSlotIndex,c?.name,c?.ngPlus,...stats.map(([,k])=>c?.stats[k]),...metrics.map(v=>c?v.have:v.total)].join('|');
  const grid=useRecordNumbers(identity);
  return <section className="view-panel overview-view" aria-label="存档概览">
    <div className="overview-inner">
      <header className="record-hero">
        <div className="hero-profile">
          <div className="record-heading"><h1>{c?c.name:'存档概览'}</h1><span lang="en">Character record</span></div>
          {c?<div className="hero-meta-row"><span>等级 <strong>{c.level}</strong></span><span>周目 <strong>{journeyLabel(c.ngPlus,true)}</strong></span><span>游玩 <strong>{playtime(c.playtimeSeconds)}</strong></span></div>
            :<p className="record-intro">读取一名褪色者的旅程，核对周目、角色能力与探索记录。</p>}
          <div className="record-actions" aria-label="存档操作" role="group">
            {slots.some(s=>s.active)&&<label className="record-slot"><UserRound aria-hidden="true" size={16}/><select aria-label="切换角色槽位" disabled={loading} value={payload.selectedSlotIndex} onChange={e=>onSelectSlot(Number(e.target.value))}>{slots.filter(s=>s.active).map(s=><option key={s.slotIndex} value={s.slotIndex}>槽位 {s.slotIndex+1}　{s.name}　{journeyLabel(s.ngPlus)}</option>)}</select><ChevronDown aria-hidden="true" size={14}/></label>}
            <button type="button" className="record-import" disabled={loading} onClick={()=>input.current?.click()}><Upload aria-hidden="true" size={16}/>{loading?'读取中…':'导入 .co2 / .sl2'}</button>
            <input aria-label="选择角色存档" hidden type="file" ref={input} accept=".co2,.sl2,.bak" onChange={e=>{const f=e.target.files?.[0];if(f)onUploadFile(f);e.currentTarget.value='';}}/>
            {!hosted&&<><button type="button" disabled={loading} onClick={onRefresh}><RefreshCw aria-hidden="true" size={15}/>刷新本机存档</button><button type="button" disabled={loading} onClick={onOpenSettings}><FolderCog aria-hidden="true" size={15}/>路径配置</button></>}
          </div>
          <div className="record-last-line">
            <div className="save-ledger"><span className="ledger-state"><ShieldCheck size={15} aria-hidden="true"/>{c?(source.sourceKind==='auto_local'?'本机只读同步':'手动导入存档'):'图鉴模式'}</span>
              {c?<><span className="ledger-file">{source.fileName}</span>{source.isSeamlessCoop&&<small>无缝联机</small>}{source.modifiedAt&&<time dateTime={source.modifiedAt}>{timestamp(source.modifiedAt)}</time>}</>:<small>{hosted?'存档仅在当前浏览器内读取。':'导入文件后可以切换角色，原存档保持不变。'}</small>}
            </div>
            <button type="button" className="scene-motion-toggle" onClick={onToggleMotion} aria-label={motion?'暂停背景动效':'开启背景动效'} title={motion?'暂停背景动效':'开启背景动效'}>{motion?<Pause size={13}/>:<Play size={13}/>}<span>{motion?'暂停动效':'开启动效'}</span></button>
          </div>
        </div>
      </header>
      <div className={'overview-grid'+(c?'':' without-character')} key={identity} ref={grid}>
        <section className="record-section"><div className="section-title"><h2>{c?'角色能力':'角色档案'}</h2>{c&&<span>Lv. {c.level}</span>}</div>
          {c?<div className="character-page"><dl className="stats-strip">{stats.map(([label,k])=><div className="stat-cell" key={k}><dt>{label}</dt><dd><RecordNumber value={c.stats[k]}/></dd><RecordTrack value={c.stats[k]} total={99}/></div>)}</dl>
            <p className="record-foot"><Compass size={16}/>已踏足 {m.exploredRegionCount} / {m.totalRegionCount} 个舆图分区</p></div>:
            <div className="record-empty"><h3>尚未导入角色</h3><p>选择无缝联机的 .co2、原版的 .sl2 或相应的 .bak 备份，即可查看这个角色的记录。</p>
              <button className="record-link" type="button" onClick={()=>onNavigate('collection')}>先浏览全收集 <ArrowUpRight size={15}/></button></div>}
        </section>
        <section className="progress-section"><div className="section-title"><h2>{c?'探索进度':'本体图鉴'}</h2><span>{c?'当前角色':'收录范围'}</span></div>
          <div className="metrics-deck" style={{'--total-width':Math.max(...metrics.map(v=>String(v.total).length))+'ch'} as CSSProperties}>{metrics.map(v=><button className="metric-card" type="button" key={v.label} onClick={v.go}>
            <span className="metric-icon"><v.Icon size={20} strokeWidth={1.6} aria-hidden="true"/></span>
            <span className="metric-head"><strong className="metric-label">{v.label}</strong><small>{v.note}</small></span>
            <span className="metric-val-row"><b><RecordNumber value={c?v.have:v.total}/></b>{c&&<small><span>/</span><span className="metric-total">{v.total}</span></small>}</span><ChevronRight className="metric-arrow" aria-hidden="true" size={16}/>
            {c&&<RecordTrack metric value={v.have} total={v.total}/>}
          </button>)}</div>
          {c&&m.missableUrgentCount>0?<button className="urgent-banner" onClick={()=>onNavigate('achievements','missable')} type="button"><span className="urgent-stamp"><ShieldAlert size={19} strokeWidth={1.6} aria-hidden="true"/></span><span className="urgent-copy"><b>{m.missableUrgentCount} 项可错过的成就仍待核对</b><small>查看受王城变化影响的条件与地点。</small></span><ChevronRight className="metric-arrow" size={16} aria-hidden="true"/></button>:c?<p className="record-foot"><Check size={16}/>当前没有需要优先处理的可错过成就。</p>:<p className="record-foot"><FileArchive size={16}/>导入存档后，这里会显示角色的实际进度。</p>}
        </section>
      </div>
    </div>
  </section>;
}
