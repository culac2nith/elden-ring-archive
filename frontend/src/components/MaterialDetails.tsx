import {Anvil,Flower2,FlaskConical,Gem,Layers3,Sprout,Trees} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { JournalEntry, MaterialFamily, MaterialRoute, UpgradeMaterial } from '@shared/journal';
import { familyOrder, gradedFamily, materialFamilies } from '../materialModel';
import '../styles/materials.css';

const branchIcons={smith:Anvil,somber:Gem,grave:Sprout,ghost:Flower2,flask:FlaskConical,blessing:Trees};
export function MaterialFilters({entries,family,grade,onFamily,onGrade}:{entries:JournalEntry[];family:string;grade:string;onFamily:(f:string)=>void;onGrade:(s:string)=>void}){
  const counts=new Map<MaterialFamily,number>();
  for(const e of entries)if(e.material)counts.set(e.material.family,(counts.get(e.material.family)??0)+1);
  return <section className="mat-filters" aria-label="强化材料筛选">
    <div className="mat-filter-head"><h3>材料分支</h3>{gradedFamily(family)&&<label>等级 <select aria-label="材料等级" value={grade} onChange={e=>onGrade(e.target.value)}><option value="all">全部等级</option>{Array.from({length:family==='smith'?8:9},(_,i)=><option key={i} value={i+1}>{i+1} 级</option>)}<option value="final">最终级</option></select></label>}</div>
    <div className="mat-branches" role="group" aria-label="材料分支"><button type="button" aria-pressed={family==='all'} onClick={()=>onFamily('all')}><Layers3 size={15} aria-hidden="true"/>全部材料</button>
      {familyOrder.filter(f=>counts.has(f)).map(f=>{const Icon=branchIcons[f];return <button type="button" key={f} aria-pressed={f===family} onClick={()=>onFamily(f)}><Icon size={15} aria-hidden="true"/>{materialFamilies[f]} <small>{counts.get(f)}</small></button>;})}</div>
    <p>按实际拾取地显示路线。锻造石与铃兰在本体和 DLC 共用同一份角色库存。</p>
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
export function MaterialDetails({entry,region,names,stock,bell,routeMap,bellMap,routeControl,routeDone,partial,character,record}:{entry:JournalEntry;region:string;names:Map<string,string>;stock?:{bag:number;chest:number};bell?:JournalEntry;routeMap:(r:MaterialRoute)=>ReactNode;bellMap:()=>ReactNode;routeControl:(r:MaterialRoute)=>ReactNode;routeDone:(r:MaterialRoute)=>boolean;partial?:Record<string,number>;character:boolean;record:ReactNode}){
  const m=entry.material!;
  const [onlyMissing,setOnlyMissing]=useState(false);
  const routes=m.routes.filter(r=>region==='all'||r.region===region);
  const total=routes.reduce((n,r)=>n+(r.quantity??1),0);
  const obtained=routes.reduce((n,r)=>n+(routeDone(r)?r.quantity??1:partial?.[r.id]??0),0);
  const visible=m.costs&&character&&onlyMissing?routes.filter(r=>!routeDone(r)):routes;
  return <div className="mat-details">
    <p className="mat-usage">{m.usage}</p>
    {character&&<div className="jr-fact mat-inventory"><span>当前角色记录{stock&&<small className="mat-stock">随身 {stock.bag} · 仓库 {stock.chest}</small>}</span>{record}</div>}
    {m.costs&&<CostTable key={entry.id} m={m}/>}
    <div className="mat-subhead"><h3>{m.costs?'沿途收集':'推荐获取路线'}</h3><span>{m.costs?(character?`本周目已确认 ${obtained} / ${total} 个 · ${routes.filter(routeDone).length} / ${routes.length} 处`:`${routes.length} 处 · ${total} 个`):`${routes.length} 条`}</span></div>
    {m.costs&&<div className="mat-route-tools"><p className="mat-hint">数字是各处可取得的数量。{m.costUnit==='次'?'推荐地点足以把圣杯瓶升至 14 次。':''}</p>{character&&<label><input type="checkbox" checked={onlyMissing} onChange={e=>setOnlyMissing(e.target.checked)}/> 仅看未取齐地点</label>}</div>}
    {!visible.length&&<p className="mat-hint">当前地区的这些地点已全部取齐。</p>}
    <ol className="mat-routes">{visible.map(r=><li key={r.id}><div><strong>{r.place}{m.costs&&<small> ×{r.quantity??1}</small>}</strong><small className="mat-region">{names.get(r.region)}</small><p>{r.directions}</p>
      <div className="mat-route-actions">{routeMap(r)}{m.costs&&routeControl(r)}</div></div></li>)}</ol>
    {m.rank!=null&&<div className="mat-bell"><h3>{m.final?'最终级材料':'铃珠购买'}</h3>{m.bellId&&bell?<><strong>{bell.name}</strong><p>{m.bellRoute} 把铃珠交给圆桌厅堂的孪生老妪，即可不限量购买这一级材料。</p>{bellMap()}</>:<p>这一级不能通过铃珠无限购买。固定拾取点每周目可取一次。</p>}</div>}
    {character&&<p className="mat-hint">库存只统计尚未消耗的数量。持有材料无法确定拾取地点。</p>}
  </div>;
}
