import { hosted } from '../runtime';
import { useRef } from 'react';
import { AlertTriangle, Compass, FolderCog, RefreshCw, ShieldCheck, Trophy, Upload } from 'lucide-react';
import type { SaveAnalysisPayload } from '@shared/contract';
import { journeyLabel } from '../../../shared/endings';

interface OverviewViewProps {
  payload: SaveAnalysisPayload;
  loading: boolean;
  onRefresh: () => void;
  onSelectSlot: (slotIndex: number) => void;
  onUploadFile: (file: File) => void;
  onOpenSettings: () => void;
  onNavigate: (view: 'achievements' | 'atlas', filter?: 'explored' | 'missable') => void;
}

function formatPlaytime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return '未读取';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('zh-CN', { hour12: false });
}

function ProgressRing({ current, total }: { current: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  const r = 17;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);
  return (
    <div className="metric-ring">
      <svg width="42" height="42" viewBox="0 0 42 42">
        <circle cx="21" cy="21" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2.4" />
        <circle
          cx="21"
          cy="21"
          r={r}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span>{pct}%</span>
    </div>
  );
}

export function OverviewView({
  payload,
  loading,
  onRefresh,
  onSelectSlot,
  onUploadFile,
  onOpenSettings,
  onNavigate,
}: OverviewViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { source, slots, currentCharacter, metrics } = payload;

  const activeSlots = slots.filter((s) => s.active);

  const handleCardPointer = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section className="view-panel">
      <div className="overview-stage">
        <div className="save-status-strip">
          <div className="save-sync-pill">
            <ShieldCheck size={14} strokeWidth={1.8} style={{ color: 'var(--accent-primary)' }} />
            <span>
              {source.sourceKind === 'auto_local'
                ? '本机只读同步'
                : source.sourceKind === 'uploaded'
                  ? '手动导入档案'
                  : '静态典籍视图'}
            </span>
            <code>{source.fileName}</code>
            {source.isSeamlessCoop && (
              <span className="ach-tag missed" style={{ padding: '1px 7px', fontSize: '10.5px' }}>
                无缝联机 .co2
              </span>
            )}
            {source.modifiedAt && (
              <span style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>
                {formatTimestamp(source.modifiedAt)}
              </span>
            )}
          </div>

          <div className="save-controls">
            {activeSlots.length > 0 && (
              <select
                aria-label="切换角色槽位"
                className="slot-select"
                value={payload.selectedSlotIndex}
                onChange={(e) => onSelectSlot(Number(e.target.value))}
              >
                {activeSlots.map((slot) => (
                  <option key={slot.slotIndex} value={slot.slotIndex} style={{ background: '#0e1118' }}>
                    槽位 {slot.slotIndex + 1} · {slot.name}（Lv.{slot.level}）· {journeyLabel(slot.ngPlus)}
                  </option>
                ))}
              </select>
            )}

            {!hosted&&<button type="button" className="ctrl-btn" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={13} className={loading ? 'spin-icon' : undefined} />
              <span>刷新本机存档</span>
            </button>}

            <button
              type="button"
              className="ctrl-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              <Upload size={13} />
              <span>导入 .co2 / .sl2</span>
            </button>

            {!hosted&&<button
              type="button"
              className="ctrl-btn"
              onClick={onOpenSettings}
              disabled={loading}
            >
              <FolderCog size={13} />
              <span>路径配置</span>
            </button>}

            <input
              ref={fileInputRef}
              type="file"
              accept=".co2,.sl2,.bak"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
                e.currentTarget.value = '';
              }}
            />
          </div>
        </div>

        <div className="overview-hero">
          <div className="hero-eyebrow">
            {currentCharacter ? `SLOT 0${currentCharacter.slotIndex + 1} · TARNISHED RECORD` : 'LANDS BETWEEN ARCHIVE'}
          </div>
          <h1 className="hero-title">
            {currentCharacter ? currentCharacter.name : '交界地个人存档分析馆'}
          </h1>
          <div className="hero-meta-row">
            {currentCharacter ? (
              <>
                <span>
                  等级<strong>Lv.{currentCharacter.level}</strong>
                </span>
                <span className="meta-dot" />
                <span>
                  历时<strong>{formatPlaytime(currentCharacter.playtimeSeconds)}</strong>
                </span>
                <span className="meta-dot" />
                <span>
                  周目<strong>{journeyLabel(currentCharacter.ngPlus,true)}</strong>
                </span>
                <span className="meta-dot" />
                <span>
                  已踏足<strong>{metrics.exploredRegionCount} / {metrics.totalRegionCount}</strong> 区域
                </span>
              </>
            ) : (
              <span>{hosted?'可直接浏览图鉴，或选择 .co2 / .sl2 查看角色进度。文件只在当前浏览器内读取。':'未检测到本机存档，当前可直接浏览本体全 10 区舆图或导入 .co2 / .sl2 存档。'}</span>
            )}
          </div>
        </div>

        <div className="overview-grid">
          <div className="metrics-deck">
            <button
              type="button"
              className="glass-card metric-card"
              onPointerMove={handleCardPointer}
              onClick={() => onNavigate('achievements', 'explored')}
            >
              <div className="metric-head">
                <span className="metric-label">本体成就</span>
                <ProgressRing current={metrics.achievementsUnlocked} total={metrics.achievementsTotal} />
              </div>
              <div className="metric-val-row">
                <span className="metric-val">{metrics.achievementsUnlocked}</span>
                <span className="metric-total">/ {metrics.achievementsTotal}</span>
              </div>
              <div className="metric-foot">
                <span>已探索漏项 {metrics.exploredMissedAchievements}</span>
                <span className="link-accent">查看路线 →</span>
              </div>
            </button>

            <button
              type="button"
              className="glass-card metric-card"
              onPointerMove={handleCardPointer}
              onClick={() => onNavigate('atlas')}
            >
              <div className="metric-head">
                <span className="metric-label">区域首领</span>
                <ProgressRing current={metrics.bossesDefeated} total={metrics.bossesTotal} />
              </div>
              <div className="metric-val-row">
                <span className="metric-val">{metrics.bossesDefeated}</span>
                <span className="metric-total">/ {metrics.bossesTotal}</span>
              </div>
              <div className="metric-foot">
                <span>尚余 {Math.max(0, metrics.bossesTotal - metrics.bossesDefeated)} 位</span>
                <span className="link-accent">打开舆图 →</span>
              </div>
            </button>

            <button
              type="button"
              className="glass-card metric-card"
              onPointerMove={handleCardPointer}
              onClick={() => onNavigate('atlas')}
            >
              <div className="metric-head">
                <span className="metric-label">赐福点亮</span>
                <ProgressRing current={metrics.gracesUnlocked} total={metrics.gracesTotal} />
              </div>
              <div className="metric-val-row">
                <span className="metric-val">{metrics.gracesUnlocked}</span>
                <span className="metric-total">/ {metrics.gracesTotal}</span>
              </div>
              <div className="metric-foot">
                <span>10 卷分区全覆盖</span>
                <span className="link-accent">核对赐福 →</span>
              </div>
            </button>
          </div>

          <div className="glass-card overview-side-card" onPointerMove={handleCardPointer}>
            {currentCharacter ? (
              <>
                <div className="tactic-block-head">
                  <span>角色八维能力</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
                    LV.{currentCharacter.level}
                  </span>
                </div>
                <div className="stats-strip">
                  {[
                    ['生命', currentCharacter.stats.vigor],
                    ['集中', currentCharacter.stats.mind],
                    ['耐力', currentCharacter.stats.endurance],
                    ['力气', currentCharacter.stats.strength],
                    ['灵巧', currentCharacter.stats.dexterity],
                    ['智力', currentCharacter.stats.intelligence],
                    ['信仰', currentCharacter.stats.faith],
                    ['感应', currentCharacter.stats.arcane],
                  ].map(([label, val]) => (
                    <div key={label as string} className="stat-cell">
                      <span>{label}</span>
                      <strong>{val}</strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="tactic-block-head">
                <span>本体图鉴就绪</span>
                <Compass size={14} />
              </div>
            )}

            {metrics.missableUrgentCount > 0 ? (
              <div
                className="urgent-banner"
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('achievements', 'missable')}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('achievements', 'missable')}
              >
                <div>
                  <div className="urgent-title">
                    <AlertTriangle size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                    {metrics.missableUrgentCount} 项烧树 / 灰城前绝版成就尚未完成
                  </div>
                  <div className="urgent-sub">击败黑剑玛利喀斯前优先补齐，避免二周目返工</div>
                </div>
                <span className="locate-btn">排查</span>
              </div>
            ) : (
              <div className="metric-foot" style={{ paddingTop: 4 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Trophy size={13} style={{ color: 'var(--accent-primary)' }} />
                  当前无高危绝版缺口
                </span>
                <button
                  type="button"
                  className="locate-btn"
                  onClick={() => onNavigate('atlas')}
                >
                  进入交界地舆图
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
