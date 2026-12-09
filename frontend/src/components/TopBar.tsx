import { hosted } from '../runtime';
import { BookMarked, Compass, LibraryBig, MoonStar, MountainSnow, Sparkles, Trophy } from 'lucide-react';
import type { ThemeAtmosphere } from '@shared/contract';
import { ArchiveStamp } from './ArchiveCover';

type View='overview'|'achievements'|'atlas'|'collection';
interface TopBarProps {
  activeView:View; onViewChange:(view:View)=>void; theme:ThemeAtmosphere;
  onThemeChange:(theme:ThemeAtmosphere)=>void;missedAchievementsCount:number;onOpenAdvisor:()=>void;
}
const navigation=[
  {id:'collection',name:'全收集',Icon:LibraryBig},{id:'achievements',name:'全成就',Icon:Trophy},
  {id:'atlas',name:'交界地舆图',Icon:Compass},{id:'overview',name:'存档概览',Icon:BookMarked},
] as const;
export function TopBar({activeView,onViewChange,theme,onThemeChange,missedAchievementsCount,onOpenAdvisor}:TopBarProps) {
  return <header className="topbar"><div className="topbar-inner">
    <button type="button" className="brand" aria-label="交界地典籍，打开存档概览" onClick={()=>onViewChange('overview')}>
      <span className="brand-sigil"><ArchiveStamp/></span><span><span className="brand-title">交界地典籍</span><span className="brand-sub" lang="en">Lands Between Archive</span></span>
    </button>
    <nav className="nav-tabs" aria-label="主导航">{navigation.map(({id,name,Icon})=><button key={id} type="button" className={'nav-tab'+(activeView===id?' active':'')} aria-current={activeView===id?'page':undefined} onClick={()=>onViewChange(id)}>
      <Icon size={17} aria-hidden="true"/><span>{name}</span>{id==='achievements'&&missedAchievementsCount>0&&<span className="nav-badge" title="已探索地区遗漏">{missedAchievementsCount}</span>}
    </button>)}</nav>
    <div className="topbar-actions"><div className="theme-switcher" role="group" aria-label="背景切换">
      {([{id:'snowfield',name:'雪原云海',Icon:MountainSnow},{id:'eternal',name:'永恒星空',Icon:MoonStar}] as const).map(({id,name,Icon})=><button key={id} type="button" className="theme-btn" aria-label={name} title={name} aria-pressed={theme===id} onClick={()=>onThemeChange(id)}><Icon size={15}/><span>{name}</span></button>)}
    </div>{!hosted&&<button type="button" className="ai-trigger-btn" aria-label="AI 顾问" onClick={onOpenAdvisor}><Sparkles size={15}/><span>AI 顾问</span></button>}</div>
  </div></header>;
}
