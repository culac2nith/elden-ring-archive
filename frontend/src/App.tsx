import { hosted } from './runtime';
import { withJourneyHistory } from './journeyHistory';
import { achievementView } from './achievementProgress';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  AdvisorFocusContext,
  HealthData,
  SaveAnalysisPayload,
  ThemeAtmosphere,
} from '@shared/contract';
import { fetchAutoSave, fetchHealth, fetchStaticAtlas, uploadSaveFile, fetchJournal } from './api';
import type { Edition, JournalCatalog } from '@shared/journal';
import { TopBar } from './components/TopBar';
import {StarProvider} from './components/Stars';
import {StarsView} from './components/StarsView';
import type {JournalJump,AtlasJump} from './starModel';
import { useColorMode } from './useColorMode';
import { WorldScenery } from './components/WorldScenery';
import { OverviewView } from './components/OverviewView';
import { CoverSaveActions } from './components/ArchiveCover';
import { JournalView } from './components/JournalView';
import { AtlasView } from './components/AtlasView';
import { AdvisorDrawer } from './components/AdvisorDrawer';
import { SettingsModal } from './components/SettingsModal';

const THEME_KEY = 'elden_archive_theme';
const MOTION_KEY='elden_archive_scene_motion';

export function App() {
  const colors=useColorMode();
  const [theme, setTheme] = useState<ThemeAtmosphere>(() => {
    try{return localStorage.getItem(THEME_KEY)==='eternal'?'eternal':'snowfield';}catch{return 'snowfield';}
  });

  const requestedView=new URLSearchParams(window.location.search).get('view');
  const collectionLink=requestedView==='materials'?'material':requestedView==='bosses'?'boss':undefined;
  const [activeView, setActiveView] = useState<AdvisorFocusContext['activeView']>(requestedView==='stars'||requestedView==='atlas'||requestedView==='overview'||requestedView==='achievements'||requestedView==='collection'?requestedView:hosted||collectionLink?'collection':'overview');
  const [journalJump,setJournalJump]=useState<JournalJump|null>(null);
  const [atlasJump,setAtlasJump]=useState<AtlasJump|null>(null);
  const [sceneMotion,setSceneMotion]=useState(()=>{try{return localStorage.getItem(MOTION_KEY)!=='off';}catch{return true;}});
  function toggleSceneMotion(){
    const next=!sceneMotion;setSceneMotion(next);
    try{localStorage.setItem(MOTION_KEY,next?'on':'off');}catch{/* Keep the choice for this session. */}
  }
  const [achInitialFilter, setAchInitialFilter] = useState<'explored' | 'incomplete' | 'missable' | 'all'>('all');
  const [edition,setEdition]=useState<Edition>(collectionLink&&new URLSearchParams(window.location.search).get('edition')==='dlc'?'dlc':'base');
  const [catalog,setCatalog]=useState<JournalCatalog|null>(null);
  const [catalogError,setCatalogError]=useState('');
  const requestId=useRef(0);
  const loadCatalog=useCallback(async()=>{setCatalogError('');const res=await fetchJournal();if(res.ok)setCatalog(res.data);else setCatalogError(res.error.message);},[]);

  const [record, setPayload] = useState<SaveAnalysisPayload | null>(null);
  const [useSteam,setUseSteam] = useState(true);
  const payload=useMemo(()=>record && achievementView(record,useSteam),[record,useSteam]);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [world,setWorld]=useState(()=>requestedView==='atlas'&&new URLSearchParams(window.location.search).get('mode')==='world');
  const [selectedRegionId, setSelectedRegionId] = useState('caelid');
  const [selectedBossId, setSelectedBossId] = useState<string | null>(null);

  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [focusedAchievementId, setFocusedAchievementId] = useState<string | null>(null);

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try{localStorage.setItem(THEME_KEY,theme);}catch{/* The theme still applies in this session. */}
  }, [theme]);

  useLayoutEffect(() => {
    document.body.classList.remove('view-overview', 'view-achievements', 'view-atlas','view-collection','view-stars');
    document.body.classList.add(`view-${activeView}`);
  }, [activeView]);

  const loadAutoSave = useCallback(
    async (opts?: { slotIndex?: number; force?: boolean; sessionId?: string | null }) => {
      const request=++requestId.current;
      setLoading(true);
      setErrorBanner(null);
      let res = await fetchAutoSave(opts);

      if (!res.ok && res.error.code === 'SLOT_NOT_FOUND' && !opts?.sessionId && opts?.slotIndex !== undefined) {
        res = await fetchAutoSave({ force: opts.force });
      }

      if(request!==requestId.current)return;
      if (res.ok) {
        setPayload(withJourneyHistory(res.data));
        setLoading(false);
        return;
      }

      if(opts?.sessionId){
        setErrorBanner(res.error.code==='SAVE_NOT_FOUND'?'这份导入存档的临时会话已结束。请重新导入文件，已保存的角色补记会恢复。':'未能切换角色。'+res.error.message);
        setLoading(false);return;
      }
      const reason =
        res.error.code === 'SAVE_NOT_FOUND'
          ? '未发现本机存档。可以浏览本体与 DLC 图鉴，也可以导入 .co2 / .sl2 查看进度。'
          : `本机存档解析异常（${res.error.code}）：${res.error.message}。已切至静态图鉴，可手动刷新或重新导入。`;

      setErrorBanner(reason);
      setPayload((prev) => {
        if (prev) return prev;
        return null;
      });

      const fallback = await fetchStaticAtlas();
      if(request!==requestId.current)return;
      if (fallback.ok) {
        setPayload((prev) => prev ?? fallback.data);
      }
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    void loadCatalog();
    if(!hosted)fetchHealth().then((res) => {
      if (res.ok) setHealth(res.data);
    });
    loadAutoSave({ force: false });
  }, [loadAutoSave,loadCatalog]);

  // Recheck the local files after returning from the game. A slot change or
  // a new import always wins over an outstanding background request.
  const previousView=useRef(activeView);
  useEffect(()=>{
    const viewChanged=previousView.current!==activeView;
    previousView.current=activeView;
    if(hosted || loading || !record?.currentCharacter ||
       (activeView!=='overview' && activeView!=='achievements'))return;
    const request=requestId.current;
    let disposed=false, busy=false;
    async function refresh(current:SaveAnalysisPayload) {
      if(document.hidden || busy || request!==requestId.current)return;
      busy=true;
      const result=await fetchAutoSave({slotIndex:current.selectedSlotIndex,sessionId:current.source.sessionId});
      busy=false;
      if(disposed || request!==requestId.current || !result.ok)return;
      const next=result.data;
      if(next.journal.profileKey!==current.journal.profileKey || next.source.fileType!==current.source.fileType)return;
      if(next.source.modifiedAt!==current.source.modifiedAt || next.steam?.modifiedAt!==current.steam?.modifiedAt)
        setPayload(withJourneyHistory(next));
    }
    const onReturn=()=>void refresh(record);
    if(viewChanged)onReturn();
    window.addEventListener('focus',onReturn);
    document.addEventListener('visibilitychange',onReturn);
    const timer=window.setInterval(onReturn,30000);
    return ()=>{
      disposed=true;
      window.removeEventListener('focus',onReturn);
      document.removeEventListener('visibilitychange',onReturn);
      window.clearInterval(timer);
    };
  },[record,activeView,loading]);

  const handleThemeChange = (next: ThemeAtmosphere) => {
    setTheme(next);
  };

  const handleSelectSlot = (slotIndex: number) => {
    loadAutoSave({
      slotIndex,
      sessionId: payload?.source.sessionId ?? null,
    });
  };

  const handleUploadFile = async (file: File) => {
    const request=++requestId.current;
    setLoading(true);
    setErrorBanner(null);
    const res = await uploadSaveFile(file);
    if(request!==requestId.current)return;
    if (res.ok) {
      setUseSteam(true);
      setPayload(withJourneyHistory(res.data));
    } else {
      setErrorBanner(`导入失败（${res.error.code}）：${res.error.message}`);
    }
    setLoading(false);
  };

  const handleSteamFile = async(file:File) => {
    if(!hosted || !record?.source.sessionId)return;
    const request=++requestId.current;
    setLoading(true);
    setErrorBanner(null);
    const api=await import('./hostedApi');
    const res=await api.openSteamStats(file,record.source.sessionId,record.selectedSlotIndex);
    if(request!==requestId.current)return;
    if(res.ok){
      setPayload(withJourneyHistory(res.data));
      setUseSteam(true);
    }else setErrorBanner(res.error.message);
    setLoading(false);
  };

  const handleLocateOnMap = (regionId: string, bossId?: string | null) => {
    setWorld(false);
    setSelectedRegionId(regionId);
    setSelectedBossId(bossId ?? null);
    setActiveView('atlas');
  };

  const focusContext: AdvisorFocusContext = useMemo(
    () => ({
      activeView,
      regionId: activeView === 'atlas' ? selectedRegionId : null,
      bossId: activeView === 'atlas' ? selectedBossId : null,
      achievementId: activeView === 'achievements' ? focusedAchievementId : null,
    }),
    [activeView, selectedRegionId, selectedBossId, focusedAchievementId],
  );

  const focusLabel = useMemo(() => {
    if (!payload) return '';
    if (activeView === 'atlas') {
      const reg = payload.regions.find((r) => r.id === selectedRegionId);
      const boss = reg?.bosses.find((b) => b.id === selectedBossId);
      if (boss) return `${reg?.name} · ${boss.name}`;
      return reg?.name ?? '';
    }
    if (activeView === 'achievements' && focusedAchievementId) {
      return payload.achievements.find((a) => a.id === focusedAchievementId)?.name ?? '';
    }
    return '';
  }, [payload, activeView, selectedRegionId, selectedBossId, focusedAchievementId]);

  const saveControls=payload&&<CoverSaveActions payload={payload} loading={loading} onUpload={handleUploadFile} onSlot={handleSelectSlot}/>;
  return (
    <StarProvider>
      <a className="skip-content" href="#archive-content">跳到主要内容</a>
      <div className="app-shell">
        <WorldScenery theme={theme} overview={activeView==='overview'} motion={sceneMotion}/>
        <TopBar
          activeView={activeView}
          onViewChange={v=>{setJournalJump(null);setAtlasJump(null);setAchInitialFilter('all');setActiveView(v);}}
          theme={theme}
          colorMode={colors.mode}
          appearance={colors.appearance}
          onColorModeChange={colors.choose}
          onThemeChange={handleThemeChange}
          missedAchievementsCount={payload?.metrics.exploredMissedAchievements ?? 0}
          onOpenAdvisor={() => setAdvisorOpen(true)}
        />

        {errorBanner && (
          <div className="save-notice" role="status">
            <div className="save-notice-inner">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
            >
              关闭
            </button>
            </div>
          </div>
        )}

        <main className="viewport" id="archive-content" tabIndex={-1}>
          {!payload ? (
            <div className="scene-loading">
              {errorBanner ? <button className="ctrl-btn" type="button" onClick={()=>{void loadAutoSave();void loadCatalog();}}>重新载入</button> : <span role="status">{hosted ? '正在载入交界地图鉴…' : '正在只读解析本机存档与交界地典籍…'}</span>}
            </div>
          ) : activeView === 'overview' ? (
            <OverviewView
              payload={payload}
              loading={loading}
              motion={sceneMotion} onToggleMotion={toggleSceneMotion}
              onRefresh={() =>
                loadAutoSave({
                  slotIndex: payload.source.sourceKind === 'auto_local' ? payload.selectedSlotIndex : undefined,
                  force: true,
                })
              }
              saveControls={saveControls}
              onOpenSettings={() => setSettingsOpen(true)}
              onNavigate={(view, filter) => {
                setAchInitialFilter(filter??'all');
                if(view==='achievements')setEdition('base');
                setActiveView(view);
              }}
            />
          ) : activeView==='stars' ? (
            <StarsView payload={payload} catalog={catalog} saveControls={saveControls}
              catalogError={catalogError} reloadCatalog={loadCatalog}
              onJournal={(jump,part)=>{
                setJournalJump(jump);setEdition(part);setAchInitialFilter('all');setActiveView(jump.mode);
              }}
              onMap={jump=>{setAtlasJump(jump);setWorld(true);setActiveView('atlas');}}/>
          ) : activeView === 'achievements' || activeView==='collection' ? (
            catalog ? <JournalView mode={activeView} payload={payload} catalog={catalog} edition={edition} changeEdition={setEdition} initialSection={journalJump?undefined:collectionLink} jump={journalJump} onJumped={()=>setJournalJump(null)}
              initial={activeView==='achievements'?achInitialFilter:'all'} loading={loading} saveControls={saveControls}
              steamAvailable={!!record?.steam} onSteamMode={setUseSteam} onSteamFile={handleSteamFile}
              onRefresh={()=>loadAutoSave({force:true,slotIndex:payload.selectedSlotIndex,sessionId:payload.source.sessionId})}
              onCollection={()=>setActiveView('collection')} onMap={handleLocateOnMap}
              onAsk={(prompt, achId) => {
                setFocusedAchievementId(achId);
                setPendingPrompt(prompt);
                setAdvisorOpen(true);
              }}
            /> : <div className="jr-blank">{catalogError?<><p>收集目录读取失败。{catalogError}</p><button className="ctrl-btn" onClick={loadCatalog}>重新读取目录</button></>:'正在读取离线收集目录…'}</div>
          ) : (
            <AtlasView
              world={world} onMode={setWorld} catalog={catalog} payload={payload} jump={atlasJump} onJumped={()=>setAtlasJump(null)}
              catalogError={catalogError} reloadCatalog={loadCatalog}
              saveControls={saveControls}
              regions={payload.regions}
              selectedRegionId={selectedRegionId}
              selectedBossId={selectedBossId}
              playerLevel={payload.currentCharacter?.level ?? null}
              onSelectRegion={(id) => {
                setSelectedRegionId(id);
                setSelectedBossId(null);
              }}
              onSelectBoss={setSelectedBossId}
              onAskAdvisor={(prompt, regId, bossId) => {
                setSelectedRegionId(regId);
                setSelectedBossId(bossId);
                setPendingPrompt(prompt);
                setAdvisorOpen(true);
              }}
            />
          )}
        </main>
      </div>

      <AdvisorDrawer
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        currentCharacter={payload?.currentCharacter ?? null}
        slotIndex={payload?.selectedSlotIndex ?? 0}
        sessionId={payload?.source.sessionId ?? null}
        focus={focusContext}
        focusLabel={focusLabel}
        codexAvailable={health?.codexAvailable ?? false}
        pendingPrompt={pendingPrompt}
        onConsumePendingPrompt={() => setPendingPrompt(null)}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={(cfg) => {
          setHealth((prev) =>
            prev
              ? {
                  ...prev,
                  autoSavePath: cfg.resolvedSavePath,
                  autoSaveFound: cfg.resolvedSavePath !== null,
                  codexAvailable: cfg.codexAvailable,
                  codexVersion: cfg.codexVersion,
                }
              : prev,
          );
          loadAutoSave({ force: true });
        }}
      />
    </StarProvider>
  );
}
