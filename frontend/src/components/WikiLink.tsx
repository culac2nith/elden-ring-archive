import {useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowUpRight, BookOpen, MapPin, X} from 'lucide-react';
import type {AchievementEntry, BossEntry, RegionProgress} from '@shared/contract';
import type {JournalEntry} from '@shared/journal';
import {achievementNames, kindNames} from '../journalModel';
import {wikiKey, wikiReference, wikiSources, type WikiSupplement} from '../wiki';
import {clickedBackdrop, useModalDialog} from './useModalDialog';
import '../styles/wiki.css';

type Subject = JournalEntry | AchievementEntry | BossEntry;
interface Context {
  names: Map<string,string>;
  byId: Map<string,JournalEntry>;
  regions: RegionProgress[];
}
interface Props {
  subject: Subject;
  context?: Context;
  variant?: 'quick' | 'inline' | 'roster';
  onMap?: () => void;
}

const external = {target:'_blank', rel:'noopener noreferrer'} as const;

export function WikiLink({subject,context,variant='inline',onMap}:Props) {
  const [open,setOpen] = useState(false);
  const ref = wikiReference(subject.id);
  if (!ref) return null;
  const label = '查看「'+subject.name+'」的中文 Wiki';
  const style = 'wiki-link '+(variant==='quick'?'jr-quick-wiki':'wiki-'+variant);
  const icon = <><BookOpen size={variant==='inline'?14:16} aria-hidden="true"/>
    {variant!=='roster'&&<span>中文 Wiki</span>}</>;
  if (ref.href) return <a className={style} href={ref.href} {...external}
    aria-label={label} title={'BWIKI · '+(ref.title.startsWith('怪物编号')?subject.name:ref.title)+'（在新标签页打开）'}>{icon}</a>;
  if (!ref.article) return null;
  return <>
    <button type="button" className={style} aria-label={label} aria-haspopup="dialog"
      title={subject.name+' · 站内中文词条'} onClick={()=>setOpen(true)}>{icon}</button>
    {open&&createPortal(<WikiCard subject={subject} context={context} article={ref.article}
      onMap={onMap} close={()=>setOpen(false)}/>,document.body)}
  </>;
}

function SourceLink({href,children}:{href:string;children:ReactNode}) {
  return <a href={href} {...external}>{children}<ArrowUpRight size={14} aria-hidden="true"/></a>;
}

function BossNotes({boss}:{boss:BossEntry}) {
  return <>
    {boss.isNightOnly&&<p>仅在夜间出现。</p>}
    <p>{boss.tacticNote}</p>
    {!!boss.drops.length&&<p><b>掉落物</b>　{boss.drops.join('、')}</p>}
  </>;
}

function CollectionNotes({entry,context,article}:{entry:JournalEntry;context:Context;article:WikiSupplement}) {
  const {byId,names,regions}=context;
  const boss = entry.kind==='boss' && regions.flatMap(r=>r.bosses).find(b=>wikiKey(b.id)===entry.id);
  const named = (ids:string[] = []) => ids.flatMap(id=>byId.get(id)??[]);
  const rewards = named(entry.rewards);
  const links = named(article.related);
  const entrance = entry.discovery && byId.get(entry.discovery);
  const related = entry.kind==='grace' ? [...byId.values()].find(e=>e.kind==='dungeon'&&e.discovery===entry.id) : undefined;
  const routes = entry.kind==='grace' ? regions.flatMap(r=>{
    const grace=r.graces.find(g=>'g-'+g.eventFlagId===entry.id);
    return grace?r.bosses.filter(b=>b.defaultGraceId===grace.id):[];
  }) : [];
  return <>
    {entry.locations.map((l,i)=><p key={i} className="wiki-place"><MapPin size={16} aria-hidden="true"/>
      {[...new Set([names.get(l.region),l.place,l.method].filter(Boolean))].join(' · ')}</p>)}
    {boss&&<BossNotes boss={boss}/>}
    {entry.steps?.map(step=><p key={step.id}>{step.name}</p>)}
    {entrance&&<p><b>入口赐福</b>　{entrance.name} <WikiLink subject={entrance} context={context}/></p>}
    {related&&<p><b>关联地牢</b>　{related.name} {wikiReference(related.id)?.href&&<WikiLink subject={related}/>}</p>}
    {routes.length>0&&<p><b>可从这里前往</b>　{routes.map(b=>b.name).join('、')}</p>}
    {entry.id==='g-71220'&&<p>在希芙拉导水桥击败英雄石像鬼后，前往瀑布边的石棺，可抵达深根底层。</p>}
    {named(entry.bosses).map(b=><p key={b.id}><b>首领</b>　{b.name} <WikiLink subject={b} context={context}/></p>)}
    {rewards.length>0&&<><h3>地牢奖励</h3><ul>{rewards.map(r=>
      <li key={r.id}>{r.name}<WikiLink subject={r} context={context}/></li>)}</ul></>}
    {links.length>0&&<><h3>相关词条</h3><ul>{links.map(r=>
      <li key={r.id}>{r.name}<WikiLink subject={r}/></li>)}</ul></>}
  </>;
}

function WikiCard({subject,article,context,close,onMap}:Props&{article:WikiSupplement;close:()=>void}) {
  const ref=useModalDialog(true);
  const sources=wikiSources(article);
  const [failed,setFailed]=useState(false);
  const kind='category' in subject?'成就 · '+achievementNames[subject.category]:
    'kind' in subject?(subject.part==='dlc'?'DLC':'本体')+' · '+(subject.subtype??kindNames[subject.kind]):'舆图 · 首领';
  return <dialog className="wiki-card" ref={ref} aria-label={subject.name+'的中文词条'}
    onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(clickedBackdrop(e))close();}}>
    <header><span><BookOpen size={16} aria-hidden="true"/>站内词条 · {kind}</span>
      <button type="button" aria-label="关闭词条" onClick={close}><X size={19}/></button></header>
    <h2>{subject.name}</h2><div className="wiki-en" lang="en">{subject.enName}</div>
    {'category' in subject?<><p>{subject.description}</p>
      {subject.routeSummary&&<p>{subject.routeSummary}</p>}
      {subject.allSteps.some(s=>s.collectionId)&&<ul>{subject.allSteps.map(s=>{
        const item=s.collectionId&&context?.byId.get(s.collectionId);
        return <li key={s.id}>{s.name}{item&&<WikiLink subject={item} context={context}/>}</li>;
      })}</ul>}
    </>:'kind' in subject?context&&<CollectionNotes entry={subject} context={context} article={article}/>:
      <><p className="wiki-place"><MapPin size={16} aria-hidden="true"/>{subject.subRegion}</p><BossNotes boss={subject}/></>}
    {sources.photo&&sources.credit&&<figure>
      {!failed&&<img src={sources.photo} alt={subject.name+'的赐福实景'} width={400} height={225}
        referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>}
      <figcaption><SourceLink href={sources.credit}>{failed?'在 Wiki 查看实景图':'实景图 · Eldenpedia'}</SourceLink></figcaption>
    </figure>}
    <footer>
      {onMap&&<button type="button" onClick={()=>{close();onMap();}}><MapPin size={15}/>显示地图</button>}
      {sources.helper&&<SourceLink href={sources.helper}>中文图鉴</SourceLink>}
      <SourceLink href={sources.original}>Wiki 原文（英文）</SourceLink>
    </footer>
  </dialog>;
}
