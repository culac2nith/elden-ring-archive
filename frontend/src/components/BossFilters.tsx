import { Castle, Crown, Layers3, MoonStar, Sparkles, Swords } from 'lucide-react';
import type { JournalEntry } from '@shared/journal';
import { bossLabels, bossOrder, type BossFilter, type BossGroup } from '../bossGroups';
import '../styles/bosses.css';

const icons = {all:Layers3, shard:Crown, night:MoonStar, remembrance:Sparkles, dungeon:Castle, other:Swords};
export function BossGlyph({group,size}:{group:BossFilter;size:number}) {
  const Icon=icons[group];
  return <Icon size={size} strokeWidth={1.7} aria-hidden="true"/>;
}

const tips = {
  all:'同名首领按地点区分，每场战斗只计一次。',
  shard:'按大卢恩归类，包含满月女王蕾娜菈。',
  night:'在赐福处消磨时间到晚上。若铃珠猎人没有出现，可再坐一次赐福。',
  remembrance:'碎片君王已单列。在「全部首领」中搜索「追忆」可同时找到两组。',
  dungeon:'按「地牢与洞窟」收录的战斗归类，碎片君王和追忆首领已单列。',
  other:'查看野外首领及其余未单列的战斗。',
};

interface Props {
  groups:Map<string,BossGroup>;
  matches:JournalEntry[];
  active:BossFilter;
  select:(next:BossFilter)=>void;
  completed?:number;
}

export function BossFilters({groups,matches,active,select,completed}:Props) {
  const available = new Set(groups.values());
  const options = bossOrder.filter(k=>k==='all'||available.has(k));
  const counts = new Map<BossFilter,number>([['all', matches.length]]);
  for (const e of matches) {
    const k = groups.get(e.id)!;
    counts.set(k,(counts.get(k)??0)+1);
  }
  const tip = !available.has('shard') && active==='remembrance' ? '击败后可获得追忆。神兽舞狮只计入塔之镇的战斗。'
    : !available.has('shard') && active==='dungeon' ? '按「地牢与洞窟」收录的战斗归类，追忆首领已单列。'
    : tips[active];
  return <section className="boss-filters" aria-label="首领分区">
    <div className="boss-branches" role="group" aria-label="筛选首领分区" style={{'--groups':options.length} as React.CSSProperties}>
      {options.map(k=><button type="button" key={k} aria-pressed={active===k} onClick={()=>select(k)}>
        <BossGlyph group={k} size={16}/>
        <span>{bossLabels[k]}</span><small>{counts.get(k)??0}</small>
      </button>)}
    </div>
    <div className="boss-caption">
      <span>{tip}</span>
      {completed!==undefined&&<span aria-live="polite">已击败 <b>{completed}</b> / {counts.get(active)??0}</span>}
    </div>
  </section>;
}
