import type { JournalProgress } from './journal.ts';
export type ThemeAtmosphere = 'snowfield' | 'eternal';

export type BossTier = 'main' | 'region' | 'night';

export type AchievementCategory =
  | 'ending'
  | 'boss'
  | 'legendary_weapons'
  | 'legendary_ashes'
  | 'legendary_spells'
  | 'legendary_talismans'
  | 'progression';

export type ApiErrorCode =
  | 'SAVE_NOT_FOUND'
  | 'INVALID_SAVE_FORMAT'
  | 'SLOT_NOT_FOUND'
  | 'CODEX_UNAVAILABLE'
  | 'CODEX_TIMEOUT'
  | 'INTERNAL_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export interface ApiFailure {
  ok: false;
  error: ApiError;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface HealthData {
  status: 'ok';
  autoSavePath: string | null;
  autoSaveFound: boolean;
  autoSaveModifiedAt: string | null;
  autoSaveType: 'co2' | 'sl2' | null;
  codexAvailable: boolean;
  codexVersion: string | null;
  dataSummary: {
    regions: number;
    bosses: number;
    graces: number;
    achievements: number;
  };
}

export interface CharacterStats {
  vigor: number;
  mind: number;
  endurance: number;
  strength: number;
  dexterity: number;
  intelligence: number;
  faith: number;
  arcane: number;
}

export interface CharacterSlotSummary {
  slotIndex: number;
  name: string;
  level: number;
  playtimeSeconds: number;
  /** Zero-based GameDataMan clear count. Null means the slot could not be verified. */
  ngPlus: number | null;
  journeySnapshot?: string;
  active: boolean;
  stats: CharacterStats;
}

export interface SaveSourceInfo {
  sourceKind: 'auto_local' | 'uploaded' | 'static_fallback';
  fileName: string;
  filePath: string | null;
  fileType: 'co2' | 'sl2' | 'none';
  isSeamlessCoop: boolean;
  modifiedAt: string | null;
  sessionId: string | null;
  parserConfidence: 'verified' | 'partial' | 'none';
  parserNotes: string[];
}

export interface RegionStatic {
  id: string;
  name: string;
  enName: string;
  order: number;
  mapImageUrl: string;
  mapWidth: number;
  mapHeight: number;
  subtitle: string;
  recommendedLevelRange: [number, number];
}

export interface GracePoint {
  id: string;
  regionId: string;
  name: string;
  enName: string;
  x: number;
  y: number;
  eventFlagId: number;
  unlocked: boolean;
}

export interface BossRouteGuide {
  originGraceId: string;
  originGraceName: string;
  originGraceX: number;
  originGraceY: number;
  originUnlocked: boolean;
  estimatedMinutes: number;
  steps: string[];
}

export interface BossEntry {
  id: string;
  regionId: string;
  displayNumber: number;
  name: string;
  enName: string;
  subRegion: string;
  tier: BossTier;
  isNightOnly: boolean;
  x: number;
  y: number;
  eventFlagId: number;
  defeated: boolean;
  recommendedLevel: [number, number];
  recommendedWeaponLevel: string;
  avoid: string[];
  recommended: string[];
  tacticNote: string;
  drops: string[];
  achievementId: string | null;
  defaultGraceId: string;
  routeSteps: string[];
  activeRoute: BossRouteGuide;
}

export interface RegionProgress extends RegionStatic {
  explored: boolean;
  bossTotal: number;
  bossDefeated: number;
  graceTotal: number;
  graceUnlocked: number;
  missedAchievementCount: number;
  bosses: BossEntry[];
  graces: GracePoint[];
}

export interface AchievementStepItem {
  collectionId?: string;
  id: string;
  name: string;
  regionId: string;
  regionName: string;
  bossId: string | null;
  graceId: string | null;
  obtained: boolean;
  missable: boolean;
  missableWarning: string | null;
  route: string;
}

export interface AchievementEntry {
  endingEvidence?: 'finalFlag' | 'cutscene' | 'otherSave';
  observedNgPlus?: number | null;
  id: string;
  name: string;
  enName: string;
  category: AchievementCategory;
  description: string;
  unlocked: boolean;
  inExploredRegion: boolean;
  missable: boolean;
  missableWarning: string | null;
  regionIds: string[];
  primaryRegionId: string | null;
  primaryBossId: string | null;
  progressCurrent: number;
  progressTotal: number;
  routeSummary: string;
  missingSteps: AchievementStepItem[];
  allSteps: AchievementStepItem[];
}

export interface OverviewMetrics {
  achievementsUnlocked: number;
  achievementsTotal: number;
  exploredMissedAchievements: number;
  missableUrgentCount: number;
  bossesDefeated: number;
  bossesTotal: number;
  gracesUnlocked: number;
  gracesTotal: number;
  exploredRegionCount: number;
  totalRegionCount: number;
}

export interface SteamProgress {
  modifiedAt: string;
  /** Account-wide unlocks keyed by catalogue ID. Unix seconds, or 0 if the time is unknown. */
  unlocked: Record<string, number>;
}

export interface SaveAnalysisPayload {
  steam?: SteamProgress;
  journal: JournalProgress;
  source: SaveSourceInfo;
  slots: CharacterSlotSummary[];
  selectedSlotIndex: number;
  currentCharacter: CharacterSlotSummary | null;
  metrics: OverviewMetrics;
  achievements: AchievementEntry[];
  regions: RegionProgress[];
}

export interface AdvisorFocusContext {
  activeView: 'overview' | 'achievements' | 'atlas' | 'collection' | 'stars';
  regionId?: string | null;
  bossId?: string | null;
  achievementId?: string | null;
}

export interface AdvisorChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AdvisorChatRequest {
  message: string;
  history: AdvisorChatMessage[];
  includeSaveContext: boolean;
  slotIndex?: number | null;
  sessionId?: string | null;
  focus?: AdvisorFocusContext | null;
}

export interface AdvisorChatResponse {
  reply: string;
  model: string | null;
  durationMs: number;
  contextInjected: boolean;
}

export interface LocalConfigData {
  savePath: string | null;
  codexPath: string | null;
  resolvedSavePath: string | null;
  codexAvailable: boolean;
  codexVersion: string | null;
}

export interface LocalConfigUpdateRequest {
  savePath: string | null;
  codexPath: string | null;
}
