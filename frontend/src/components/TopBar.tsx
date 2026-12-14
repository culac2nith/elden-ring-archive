import { hosted } from '../runtime';
import { UserRound, ChevronDown, Compass, ListChecks, Monitor, Moon, MoonStar, MountainSnow, Sparkles, Star, Sun, Trophy } from 'lucide-react';
import type { ThemeAtmosphere } from '@shared/contract';
import type {ColorMode} from '../useColorMode';

type View='stars'|'overview'|'achievements'|'atlas'|'collection';
interface TopBarProps {
  activeView:View; onViewChange:(view:View)=>void; theme:ThemeAtmosphere;
  colorMode:ColorMode; appearance:'dark'|'light'; onColorModeChange:(m:ColorMode)=>void;
  onThemeChange:(theme:ThemeAtmosphere)=>void;missedAchievementsCount:number;onOpenAdvisor:()=>void;
}
const navigation=[
  {id:'collection',name:'全收集',Icon:ListChecks},{id:'achievements',name:'全成就',Icon:Trophy},
  {id:'atlas',name:'交界地舆图',Icon:Compass},{id:'stars',name:'我的星标',Icon:Star},{id:'overview',name:'存档概览',Icon:UserRound},
] as const;
const colorLabels={system:'跟随系统',dark:'月白冷银',light:'冷白浅底'} as const;
export function TopBar({activeView,onViewChange,theme,onThemeChange,colorMode,appearance,onColorModeChange,missedAchievementsCount,onOpenAdvisor}:TopBarProps) {
  const ModeIcon=colorMode==='system'?Monitor:colorMode==='dark'?Moon:Sun;
  return <header className="topbar"><div className="topbar-inner">
    <button type="button" className="brand" aria-label="交界地典籍，打开存档概览" onClick={()=>onViewChange('overview')}>
      <span><span className="brand-title">交界地典籍</span><span className="brand-sub" lang="en">Lands Between Archive</span></span>
    </button>
    <nav className="nav-tabs" aria-label="主导航">{navigation.map(({id,name,Icon})=><button key={id} type="button" className={'nav-tab'+(activeView===id?' active':'')} aria-current={activeView===id?'page':undefined} onClick={()=>onViewChange(id)}>
      <Icon size={17} aria-hidden="true"/><span>{name}</span>{id==='achievements'&&missedAchievementsCount>0&&<span className="nav-badge" title="已探索地区遗漏">{missedAchievementsCount}</span>}
    </button>)}</nav>
    <div className="topbar-actions">
    <label className="color-choice" title={'界面配色 · '+colorLabels[colorMode]+(colorMode==='system'?'（当前为'+colorLabels[appearance]+'）':'')}>
      <ModeIcon aria-hidden="true" size={15}/><span className="mode-long" aria-hidden="true">{colorLabels[colorMode]}</span><span className="mode-short" aria-hidden="true">{colorMode==='system'?'系统':colorMode==='dark'?'深色':'浅色'}</span><ChevronDown size={12} aria-hidden="true"/>
      <select aria-label="界面配色" value={colorMode} onChange={e=>onColorModeChange(e.currentTarget.value as ColorMode)}>
        <option value="system">跟随系统</option><option value="dark">月白冷银（深色）</option><option value="light">冷白浅底（浅色）</option>
      </select>
    </label><div className="theme-switcher" role="group" aria-label="背景切换">
      {([{id:'snowfield',name:'雪原云海',Icon:MountainSnow},{id:'eternal',name:'永恒星空',Icon:MoonStar}] as const).map(({id,name,Icon})=><button key={id} type="button" className="theme-btn" aria-label={name} title={name} aria-pressed={theme===id} onClick={()=>onThemeChange(id)}><Icon size={15}/><span>{name}</span></button>)}
    </div>{!hosted&&<button type="button" className="ai-trigger-btn" aria-label="AI 顾问" onClick={onOpenAdvisor}><Sparkles size={15}/><span>AI 顾问</span></button>}</div>
  </div></header>;
}
