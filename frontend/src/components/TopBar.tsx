import { hosted } from '../runtime';
import { Compass, Moon, MountainSnow, Sparkles, Trophy, BookOpen, Library } from 'lucide-react';
import type { ThemeAtmosphere } from '@shared/contract';

interface TopBarProps {
  activeView: 'overview' | 'achievements' | 'atlas' | 'collection';
  onViewChange: (view: 'overview' | 'achievements' | 'atlas' | 'collection') => void;
  theme: ThemeAtmosphere;
  onThemeChange: (theme: ThemeAtmosphere) => void;
  missedAchievementsCount: number;
  onOpenAdvisor: () => void;
}

export function TopBar({
  activeView,
  onViewChange,
  theme,
  onThemeChange,
  missedAchievementsCount,
  onOpenAdvisor,
}: TopBarProps) {
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={() => onViewChange('overview')}>
        <span className="brand-sigil">
          <Compass size={17} strokeWidth={1.6} />
        </span>
        <span>
          <span className="brand-title">交界地典籍</span>
          <span className="brand-sub">Lands Between Archive</span>
        </span>
      </button>

      <nav className="nav-tabs" aria-label="主导航">
        <button
          type="button"
          className={`nav-tab${activeView === 'overview' ? ' active' : ''}`}
          onClick={() => onViewChange('overview')}
        >
          <BookOpen size={14} strokeWidth={1.6} />
          <span>存档概览</span>
        </button>

        <button
          type="button"
          className={`nav-tab${activeView === 'achievements' ? ' active' : ''}`}
          onClick={() => onViewChange('achievements')}
        >
          <Trophy size={14} strokeWidth={1.6} />
          <span>全成就</span>
          {missedAchievementsCount > 0 && <span className="nav-badge">{missedAchievementsCount}</span>}
        </button>
        <button type="button" className={'nav-tab'+(activeView==='collection'?' active':'')} onClick={()=>onViewChange('collection')}>
          <Library size={14} strokeWidth={1.6}/><span>全收集</span>
        </button>

        <button
          type="button"
          className={`nav-tab${activeView === 'atlas' ? ' active' : ''}`}
          onClick={() => onViewChange('atlas')}
        >
          <Compass size={14} strokeWidth={1.6} />
          <span>交界地舆图</span>
        </button>
      </nav>

      <div className="topbar-actions">
        <div className="theme-switcher" role="group" aria-label="背景切换">
          <button
            type="button"
            className={`theme-btn${theme === 'snowfield' ? ' active' : ''}`}
            aria-label="雪原云海" title="雪原云海" aria-pressed={theme === 'snowfield'}
            onClick={() => onThemeChange('snowfield')}
          >
            <MountainSnow size={13} strokeWidth={1.7} />
            <span>雪原云海</span>
          </button>
          <button
            type="button"
            className={`theme-btn${theme === 'eternal' ? ' active' : ''}`}
            aria-label="永恒星空" title="永恒星空" aria-pressed={theme === 'eternal'}
            onClick={() => onThemeChange('eternal')}
          >
            <Moon size={13} strokeWidth={1.7} />
            <span>永恒星空</span>
          </button>
        </div>

        {!hosted&&<button type="button" className="ai-trigger-btn" onClick={onOpenAdvisor}>
          <span className="pulse-dot" />
          <Sparkles size={13} strokeWidth={1.7} />
          <span>AI 顾问</span>
        </button>}
      </div>
    </header>
  );
}
