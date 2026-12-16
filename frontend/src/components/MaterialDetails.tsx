import {Anvil,Flower2,FlaskConical,Gem,Layers3,MapPin,Sprout,Trees} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { JournalEntry, MaterialFamily, MaterialRoute, MaterialSource, UpgradeMaterial } from '@shared/journal';
import { familyOrder, gradedFamily, materialFamilies, sourceNames, trackableRoute } from '../materialModel';
import { searchText } from '../journalModel';
import '../styles/materials.css';

const branchIcons={smith:Anvil,somber:Gem,grave:Sprout,ghost:Flower2,flask:FlaskConical,blessing:Trees};
export function MaterialFilters({entries,family,grade,onFamily,onGrade}:{entries:JournalEntry[];family:string;grade:string;onFamily:(f:string)=>void;onGrade:(s:string)=>void}){
  const counts=new Map<MaterialFamily,number>();
  for(const e of entries)if(e.material)counts.set(e.material.family,(counts.get(e.material.family)??0)+1);
  return <section className="mat-filters" aria-label="强化材料筛选">
    <div className="mat-filter-head"><h3>材料分支</h3>{gradedFamily(family)&&<label>等级 <select aria-label="材料等级" value={grade} onChange={e=>onGrade(e.target.value)}><option value="all">全部等级</option>{Array.from({length:family==='smith'?8:9},(_,i)=><option key={i} value={i+1}>{i+1} 级</option>)}<option value="final">最终级</option></select></label>}</div>
    <div className="mat-branches" role="group" aria-label="材料分支"><button type="button" aria-pressed={family==='all'} onClick={()=>onFamily('all')}><Layers3 size={15} aria-hidden="true"/>全部材料</button>
      {familyOrder.filter(f=>counts.has(f)).map(f=>{const Icon=branchIcons[f];return <button type="button" key={f} aria-pressed={f===family} onClick={()=>onFamily(f)}><Icon size={15} aria-hidden="true"/>{materialFamilies[f]} <small>{counts.get(f)}</small></button>;})}</div>
    <p>展开材料可筛选获取方式、搜索地点或在地图上查看。锻造石与铃兰在本体和 DLC 共用库存。</p>
  </section>;
}
function CostTable({m}:{m:UpgradeMaterial}){
  const costs=m.costs!;
  const [target,setTarget]=useState(costs[0].target);
  const i=Math.max(0,costs.findIndex(v=>v.target===target)),label=(n:number)=>m.costUnit==='次'?n+' 次':'+'+n;
  const total=costs.reduce((n,x)=>n+x.amount,0);
  return <div className="mat-cost"><div className="mat-cost-main">
    <label>目标{m.costUnit==='次'?'使用次数':'等级'} <select aria-label="目标强化等级" value={costs[i].target} onChange={e=>setTarget(Number(e.target.value))}>{costs.map(c=><option key={c.target} value={c.target}>{label(c.target)}</option>)}</select></label>
    <span>本次消耗 <b>{costs[i].amount}</b></span><span>累计消耗 <b>{costs.slice(0,i+1).reduce((n,c)=>n+c.amount,0)}</b></span></div>
    <details><summary>查看逐级用量 · 满级共需 {total} 个</summary><table><thead><tr><th>升至</th><th>本次消耗</th><th>累计消耗</th></tr></thead><tbody>{costs.map((c,i)=><tr key={c.target}><th>{label(c.target)}</th><td>{c.amount}</td><td>{costs.slice(0,i+1).reduce((n,x)=>n+x.amount,0)}</td></tr>)}</tbody></table></details>
  </div>;
}
type Inventory={bag:number;chest:number};
function BatchCost({m,stock}:{m:UpgradeMaterial;stock?:Inventory}){
  const [count,setCount]=useState('1');
  const stones=m.family==='smith'||m.family==='somber',unit=stones?'块':'朵';
  const amount=m.family==='smith'&&!m.final?12:1;
  const needed=amount*Number(count);
  const missing=stock?Math.max(0,needed-stock.bag-stock.chest):undefined;
  return <div className="mat-batch">
    <label>{stones?'武器件数':'骨灰份数'}<input aria-label="计划强化数量" type="number" min="1" max="999" inputMode="numeric"
      value={count} onChange={e=>setCount(e.target.value===''?'':String(Math.min(999,Math.max(1,Math.floor(Number(e.target.value))))))}
      onBlur={()=>{if(!count)setCount('1');}}/></label>
    {count&&<span aria-live="polite">本级共需 <b>{needed}</b> {unit}
      {missing!=null&&<> · {missing>0?<>还差 <b>{missing}</b> {unit}</>:'库存足够'}</>}</span>}
  </div>;
}

type DetailsProps={
  entry:JournalEntry;region:string;names:Map<string,string>;stock?:Inventory;bell?:JournalEntry;
  routeMap:(r:MaterialRoute)=>ReactNode;showRoutes:(routes:MaterialRoute[])=>void;bellMap:()=>ReactNode;
  routeControl:(r:MaterialRoute)=>ReactNode;routeDone:(r:MaterialRoute)=>boolean;
  partial?:Record<string,number>;character:boolean;record:ReactNode;
};
export function MaterialDetails({entry,region,names,stock,bell,routeMap,showRoutes,bellMap,routeControl,routeDone,partial,character,record}:DetailsProps){
  const m=entry.material!;
  const [onlyMissing,setOnlyMissing]=useState(false);
  const [query,setQuery]=useState('');
  const [source,setSource]=useState('all');
  const routes=m.routes.filter(r=>region==='all'||r.region===region);
  const current=routes.filter(r=>r.source!=='legacy');
  const finite=current.filter(trackableRoute);
  const total=finite.reduce((n,r)=>n+(r.quantity??1),0);
  const obtained=finite.reduce((n,r)=>n+(routeDone(r)?r.quantity??1:partial?.[r.id]??0),0);
  const options=(Object.keys(sourceNames) as MaterialSource[]).map(id=>({id,count:routes.filter(r=>r.source===id).length})).filter(o=>o.count);
  const selected=!current.length?'legacy':source;
  const missing=character&&onlyMissing;
  const visible=(selected==='all'?current:routes.filter(r=>r.source===selected)).filter(r=>
    (!missing||trackableRoute(r)&&!routeDone(r))&&(!query.trim()||searchText([names.get(r.region),r.place,r.directions].join(' '),query)));
  const doneCount=finite.filter(routeDone).length;
  const sourceLabel=(s:MaterialSource)=>s==='gather'?(m.family==='smith'||m.family==='somber'?'矿脉采集':'铃兰采集'):sourceNames[s];
  function reset(){setQuery('');setSource('all');setOnlyMissing(false);}
  return <div className="mat-details">
    <p className="mat-usage">{m.usage}</p>
    {character&&<div className="jr-fact mat-inventory"><span>当前角色记录{stock&&<small className="mat-stock">随身 {stock.bag} · 仓库 {stock.chest}</small>}</span>{record}</div>}
    {m.costs?<CostTable key={entry.id} m={m}/>:<>
      <BatchCost m={m} stock={character?stock:undefined}/>
      <div className="mat-bell"><h3>{m.final?'最终级材料':'铃珠购买'}</h3>
        {m.bellId&&bell?<><strong>{bell.name}</strong><p>{m.bellRoute} 把铃珠交给圆桌厅堂的孪生老妪，即可不限量购买这一级材料。</p>{bellMap()}</>:<p>这一级不能通过铃珠无限购买。固定拾取点每周目可取一次。</p>}
      </div>
    </>}
    <div className="mat-subhead"><h3>{m.costs?'沿途收集':'获取地点'}</h3>
      <span aria-live="polite">{m.costs?(character?`本周目已确认 ${obtained} / ${total} 个 · ${doneCount} / ${finite.length} 处`:`${routes.length} 处 · ${total} 个`):
        <>{selected==='legacy'?'旧版参考':'当前版本'} · {visible.length} 处{character&&finite.length>0&&selected!=='legacy'&&`　有限来源已确认 ${doneCount} / ${finite.length} 处`}</>}</span>
    </div>
    {m.costs&&<p className="mat-hint">数字是各处可取得的数量。{m.costUnit==='次'?'强化到 14 次只需 30 颗黄金种子。':''}</p>}
    <div className="mat-route-tools">
      {!m.costs&&options.length>1&&<select aria-label="获取方式" value={selected} onChange={e=>{setSource(e.target.value);setOnlyMissing(false);}}>
        <option value="all">全部来源 · {current.length}</option>
        {options.map(o=><option key={o.id} value={o.id}>{sourceLabel(o.id)} · {o.count}</option>)}
      </select>}
      <input aria-label="检索获取地点" type="search" value={query} placeholder="搜索地点、赐福或敌人" onChange={e=>setQuery(e.target.value)}/>
      {visible.length>0&&<button type="button" className="mat-filter-map" onClick={()=>showRoutes(visible)}><MapPin size={15} aria-hidden="true"/>查看 {visible.length} 处地图</button>}
    </div>
    {character&&<div className="mat-route-tools mat-completion">
      {routes.some(r=>(selected==='all'||r.source===selected)&&trackableRoute(r))&&<label><input type="checkbox" checked={missing} onChange={e=>setOnlyMissing(e.target.checked)}/> 仅看未取齐地点</label>}
      <span className="mat-hint">库存不代表地点已取齐。{!m.costs&&'可刷和不限购来源不计进度。'}</span>
    </div>}
    {m.rank!=null&&selected!=='legacy'&&<p className="mat-hint mat-route-note">{selected==='farm'?'同一赐福附近的同类敌人合并为一组，地图可查看各出没点。掉落有随机性。':'数量按该处可取得的份数标注。区域参考标在入口或附近地标，距离和高差为估算值。'}</p>}
    {selected==='legacy'&&<p className="mat-hint">{!current.length&&'这个地区没有查到本级材料的现行来源。'}以下为旧版位置，请留意版本变化。</p>}
    {!visible.length&&<p className="mat-hint">{missing&&!query?'当前筛选下没有未取齐的有限来源。':'没有符合条件的地点。'} <button type="button" className="jr-link" onClick={reset}>重置地点筛选</button></p>}
    <ol className="mat-routes">{visible.map(r=><li key={r.id}><div>
      <div className="mat-place"><strong>{r.place}{(r.quantity||m.costs)&&<small> ×{r.quantity??1}</small>}</strong>
        <small className="mat-region">{names.get(r.region)}{r.source&&' · '+sourceLabel(r.source)}{r.landmark&&' · 区域参考'}</small>
      </div>
      <p>{r.directions}</p>
      <div className="mat-route-actions">{routeMap(r)}{trackableRoute(r)&&routeControl(r)}</div>
    </div></li>)}</ol>
  </div>;
}
