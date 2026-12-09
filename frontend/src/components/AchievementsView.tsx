import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, MapPin, Search, Trophy } from 'lucide-react';
import type { AchievementEntry } from '@shared/contract';

type FilterMode = 'explored' | 'incomplete' | 'missable' | 'all';

interface AchievementsViewProps {
  achievements: AchievementEntry[];
  initialFilter?: FilterMode;
  onLocateOnMap: (regionId: string, bossId?: string | null) => void;
  onAskAdvisor: (prompt: string, achievementId: string) => void;
}

const CATEGORY_LABELS: Record<AchievementEntry['category'], string> = {
  ending: '结局',
  boss: '首领',
  legendary_weapons: '传说武器',
  legendary_ashes: '传说骨灰',
  legendary_spells: '传说魔祷',
  legendary_talismans: '传说护符',
  progression: '流程',
};

const ASHEN_PATTERN = /灰城|黑剑|玛利喀斯|烧树/;

function isAshenMissableAchievement(ach: AchievementEntry): boolean {
  if (ach.unlocked) return false;
  return ach.missingSteps.some(
    (step) => step.missable && (step.regionId === 'leyndell' || ASHEN_PATTERN.test(step.missableWarning ?? '')),
  );
}

export function AchievementsView({
  achievements,
  initialFilter = 'explored',
  onLocateOnMap,
  onAskAdvisor,
}: AchievementsViewProps) {
  const [filter, setFilter] = useState<FilterMode>(initialFilter);
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const explored = achievements.filter((a) => !a.unlocked && a.inExploredRegion).length;
    const incomplete = achievements.filter((a) => !a.unlocked).length;
    const missable = achievements.filter(isAshenMissableAchievement).length;
    return { explored, incomplete, missable, all: achievements.length };
  }, [achievements]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return achievements.filter((a) => {
      if (filter === 'explored' && (a.unlocked || !a.inExploredRegion)) return false;
      if (filter === 'incomplete' && a.unlocked) return false;
      if (filter === 'missable' && !isAshenMissableAchievement(a)) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.enName.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.missingSteps.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [achievements, filter, query]);

  return (
    <section className="view-panel">
      <div className="ach-stage">
        <div className="ach-toolbar">
          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill${filter === 'explored' ? ' active' : ''}`}
              onClick={() => setFilter('explored')}
            >
              <span>已探索地区遗漏</span>
              <span className="nav-badge">{counts.explored}</span>
            </button>

            <button
              type="button"
              className={`filter-pill${filter === 'incomplete' ? ' active' : ''}`}
              onClick={() => setFilter('incomplete')}
            >
              <span>全部未达成</span>
              <span className="nav-badge">{counts.incomplete}</span>
            </button>

            <button
              type="button"
              className={`filter-pill warn${filter === 'missable' ? ' active' : ''}`}
              onClick={() => setFilter('missable')}
            >
              <AlertTriangle size={13} />
              <span>灰城绝版高危</span>
              <span className="nav-badge">{counts.missable}</span>
            </button>

            <button
              type="button"
              className={`filter-pill${filter === 'all' ? ' active' : ''}`}
              onClick={() => setFilter('all')}
            >
              <span>本体全部</span>
              <span className="nav-badge">{counts.all}</span>
            </button>
          </div>

          <div className="search-box">
            <Search size={14} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="检索成就或传说装备..."
            />
          </div>
        </div>

        <div className="ach-list">
          {filtered.length === 0 ? (
            <div className="glass-card" style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              当前筛选下没有遗漏项。
            </div>
          ) : (
            filtered.map((ach) => {
              const isOpen = expandedId === ach.id;
              const isAshenRisk = isAshenMissableAchievement(ach);

              return (
                <article
                  key={ach.id}
                  className={`glass-card ach-card${ach.unlocked ? ' unlocked' : ''}`}
                >
                  <button
                    type="button"
                    className="ach-head"
                    onClick={() => setExpandedId(isOpen ? null : ach.id)}
                  >
                    <div className="ach-left">
                      <span className="ach-icon-box">
                        {ach.unlocked ? <CheckCircle2 size={17} /> : <Trophy size={16} />}
                      </span>
                      <div>
                        <div className="ach-title-row">
                          <span className="ach-name">{ach.name}</span>
                          <span className="ach-tag">{CATEGORY_LABELS[ach.category]}</span>
                          {!ach.unlocked && ach.inExploredRegion && (
                            <span className="ach-tag missed">已探索地区遗漏</span>
                          )}
                          {isAshenRisk && (
                            <span className="ach-tag danger">灰城前绝版</span>
                          )}
                        </div>
                        <p className="ach-desc">{ach.description}</p>
                      </div>
                    </div>

                    <div className="ach-right">
                      <span className="ach-prog">
                        {ach.unlocked
                          ? '已达成'
                          : `${ach.progressCurrent} / ${ach.progressTotal}`}
                      </span>
                      <ChevronDown
                        size={16}
                        style={{
                          color: 'var(--text-muted)',
                          transform: isOpen ? 'rotate(180deg)' : undefined,
                          transition: 'transform 0.3s var(--ease-spring)',
                        }}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="ach-body">
                      {ach.unlocked ? (
                        <p className="ach-route-summary" style={{ color: 'var(--jade-text)' }}>
                          此成就已在当前存档中达成，无需重复收集。
                        </p>
                      ) : (
                        <>
                          {ach.missableWarning && (
                            <div className="ach-step-row warn">
                              <span style={{ fontSize: '12.5px', color: 'var(--amber-text)' }}>
                                <AlertTriangle size={13} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                                {ach.missableWarning}
                              </span>
                            </div>
                          )}

                          {ach.missingSteps.length > 0 ? (
                            ach.missingSteps.map((step) => (
                              <div
                                key={step.id}
                                className={`ach-step-row${step.missable ? ' warn' : ''}`}
                              >
                                <div>
                                  <div className="ach-step-name">
                                    <span>{step.name}</span>
                                    <span className="ach-tag">{step.regionName}</span>
                                    {step.missable && (
                                      <span className="ach-tag danger">防错过</span>
                                    )}
                                  </div>
                                  {step.missableWarning && (
                                    <p className="ach-step-route" style={{ color: 'var(--amber-text)' }}>
                                      {step.missableWarning}
                                    </p>
                                  )}
                                  <p className="ach-step-route">{step.route}</p>
                                </div>

                                <button
                                  type="button"
                                  className="locate-btn"
                                  onClick={() => onLocateOnMap(step.regionId, step.bossId)}
                                >
                                  <MapPin size={13} />
                                  <span>定位</span>
                                </button>
                              </div>
                            ))
                          ) : (
                            <p className="ach-route-summary">{ach.routeSummary}</p>
                          )}
                        </>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                        {!ach.unlocked && ach.primaryRegionId && (
                          <button
                            type="button"
                            className="locate-btn"
                            onClick={() => onLocateOnMap(ach.primaryRegionId!, ach.primaryBossId)}
                          >
                            <MapPin size={13} />
                            <span>在舆图中查看</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="ctrl-btn"
                          onClick={() =>
                            onAskAdvisor(
                              `结合我当前的存档进度，帮我规划达成「${ach.name}」成就的最顺路流程。`,
                              ach.id,
                            )
                          }
                        >
                          <span>向 AI 顾问追问细则</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
