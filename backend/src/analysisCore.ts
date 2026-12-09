import type {
  AchievementEntry, AchievementStepItem, BossEntry, BossRouteGuide, GracePoint, RegionStatic,
  SaveAnalysisPayload, SaveSourceInfo,
} from '../../shared/contract.ts';
import { ApiProblem } from './errors.ts';
import type { ParsedSave } from './saveCodec.ts';
import type { JournalCatalog } from '../../shared/journal.ts';
import { journalProgress } from './journalProgress.ts';
import { endingProof,isEnding,ranniTerminalFlags } from '../../shared/endings.ts';

export type BossDefinition = Omit<BossEntry, 'defeated' | 'activeRoute'>;
export type GraceDefinition = Omit<GracePoint, 'unlocked'>;
export type AchievementCondition = {
  bossId?: string | null;
  graceId?: string | null;
  eventFlagId?: number | null;
  eventFlagIds?: number[];
  itemId?: number;
  itemIds?: number[];
  maxWeapon?: boolean;
};
export type StepDefinition = Omit<AchievementStepItem, 'obtained'> & AchievementCondition;
export type AchievementDefinition = Omit<AchievementEntry,
  'unlocked' | 'inExploredRegion' | 'progressCurrent' | 'missingSteps' | 'allSteps'> & AchievementCondition & {
    allSteps: StepDefinition[];
    requiresAllAchievements?: boolean;
    checkRule?: CheckRule;
  };

export interface CheckRule {
  type: 'all_achievements' | 'event_flag' | 'event_flag_any' | 'item_collection' | 'max_upgrade';
  eventFlagIds: number[];
  itemIds: number[];
}

export type CatalogAchievement = Omit<AchievementDefinition, 'allSteps' | 'progressTotal'> & {
  steps: StepDefinition[];
};

export interface KnowledgeBase {
  journal?: JournalCatalog;
  regions: RegionStatic[];
  bosses: BossDefinition[];
  graces: GraceDefinition[];
  achievements: AchievementDefinition[];
}

const mapFlags: Record<string, number[]> = {
  limgrave_north: [102, 130, 62010, 62012],
  weeping_peninsula: [131, 62011],
  liurnia: [132, 133, 62020, 62021, 62022],
  caelid: [62040, 62041],
  mt_gelmir: [134, 135, 62032],
  altus_plateau: [62030],
  leyndell: [136, 137, 62031],
  mountaintops: [138, 139, 62050, 62051, 62052],
  underground: [62060, 62061, 62062, 62063, 62064],
};

// Global defeat flags supplement the map-local IDs in the atlas.
const globalBossFlags: Record<string, number> = {
  shardbearer_godrick: 9100, margit_the_fell_omen: 9101, shardbearer_morgott: 9104,
  godfrey_the_first_lord: 9105, hoarah_loux_the_warrior: 9107, astel_naturalborn_of_the_void: 9108,
  dragonkin_soldier_of_nokstella: 9109, lichdragon_fortissax: 9111, shardbearer_mohg: 9112,
  dragonlord_placidusax: 9115, maliketh_the_black_blade: 9116, rennala_queen_of_the_full_moon: 9118,
  royal_knight_loretta: 9119, shardbearer_malenia: 9120, shardbearer_rykard: 9122,
  shardbearer_radahn: 9130, starscourge_radahn: 9130, fire_giant: 9131,
  regal_ancestor_spirit: 9133, elemer_of_the_briar: 9182, commander_niall: 9184,
};

const restoredRuneIds = [0x400000bf, 0x400000c0, 0x400000c1, 0x400000c2, 0x400000c3, 0x400000c4];

function distanceSquared(boss: BossDefinition, grace: GracePoint, region: RegionStatic) {
  return ((boss.x - grace.x) * region.mapWidth / 100) ** 2 +
    ((boss.y - grace.y) * region.mapHeight / 100) ** 2;
}

function subClusterFor(regionId: string, x: number, y: number, label = ''): string {
  if (regionId === 'underground') {
    if (/深根|deeproot/i.test(label) || (y < 48 && x > 32)) return 'deeproot';
    if (/安瑟尔|诺克史黛拉|腐败湖|艾丝缇|ainsel|nokstella|rot/i.test(label) || x < 38) return 'ainsel';
    if (/蒙格温|王朝|mohg/i.test(label) || (x > 53 && y > 72)) return 'mohgwyn';
    return 'siofra';
  }
  if (regionId === 'mountaintops') {
    if (/圣树|艾布雷菲尔|haligtree|elphael/i.test(label) || (y < 16 && x < 42)) return 'haligtree';
    return 'snow_main';
  }
  return regionId;
}

function routeFor(boss: BossDefinition, region: RegionStatic, unlocked: GracePoint[], graces: Map<string, GracePoint>): BossRouteGuide {
  const defaultGrace = graces.get(boss.defaultGraceId);
  const bossCluster = subClusterFor(region.id, boss.x, boss.y, `${boss.subRegion} ${boss.name}`);
  const reachableUnlocked = unlocked.filter(grace =>
    subClusterFor(region.id, grace.x, grace.y, `${grace.name} ${grace.enName}`) === bossCluster);

  let nearest: GracePoint | undefined;
  let distance = Infinity;
  for (const grace of reachableUnlocked) {
    const candidate = distanceSquared(boss, grace, region);
    if (candidate < distance || (candidate === distance && grace.id === boss.defaultGraceId)) {
      nearest = grace;
      distance = candidate;
    }
  }
  const origin = nearest ?? defaultGrace;
  const sameOrigin = !nearest || origin?.id === boss.defaultGraceId;
  const sameMap = origin?.regionId === region.id;
  return {
    originGraceId: origin?.id ?? boss.defaultGraceId,
    originGraceName: origin?.name ?? '推荐起点',
    originGraceX: origin?.x ?? boss.x,
    originGraceY: origin?.y ?? boss.y,
    originUnlocked: nearest !== undefined,
    estimatedMinutes: sameMap && origin ? Math.max(1, Math.round(Math.sqrt(distanceSquared(boss, origin, region)) / 30) / 2) : 0,
    steps: sameOrigin ? boss.routeSteps : [
      `从已点亮的「${nearest?.name}」出发，先前往「${defaultGrace?.name ?? boss.subRegion}」方向。`,
      ...boss.routeSteps,
    ],
  };
}

export function analyzeSave(kb: KnowledgeBase, source: SaveSourceInfo, save?: ParsedSave, slotIndex?: number): SaveAnalysisPayload {
  const selected = slotIndex === undefined ? save?.characters[0] :
    save?.characters.find(character => character.summary.slotIndex === slotIndex);
  if (slotIndex !== undefined && !selected) throw new ApiProblem('SLOT_NOT_FOUND', '指定的角色槽位不存在或为空。');

  const hasFlag = (id: number) => selected?.hasFlag(id) ?? false;
  const endRecords=endingProof(id=>selected?.sectionsVerified!==false && hasFlag(id));
  const journal = journalProgress(kb.journal, selected,endRecords);
  const graces = new Map(kb.graces.map(grace => [grace.id, { ...grace, unlocked: journal.readable && hasFlag(grace.eventFlagId) }]));
  const bosses = new Map(kb.bosses.map(boss => {
    const global = boss.achievementId ? globalBossFlags[boss.achievementId] : undefined;
    return [boss.id, { ...boss, defeated: hasFlag(boss.eventFlagId) || (global !== undefined && hasFlag(global)) }];
  }));
  const explored = new Set<string>();
  const defeatedAchievements = new Set<string>();
  for (const region of kb.regions) {
    if (mapFlags[region.id]?.some(hasFlag)) explored.add(region.id);
  }
  for (const grace of graces.values()) if (grace.unlocked) explored.add(grace.regionId);
  for (const boss of bosses.values()) {
    if (!boss.defeated) continue;
    explored.add(boss.regionId);
    if (boss.achievementId) defeatedAchievements.add(boss.achievementId);
  }

  const hasItem = (id: number, category: AchievementEntry['category']) => {
    if (!selected) return false;
    const base = id & 0x0fffffff;
    if (category === 'legendary_weapons') return selected.weapons.has(Math.floor(base / 100) * 100);
    if (selected.weapons.has(Math.floor(base / 100) * 100) && id === base &&
        (category === 'ending' || category === 'progression')) return true;
    if (category === 'legendary_ashes') {
      return selected.items.has(0x40000000 + base) || Array.from({ length: 11 }, (_, level) => (
        selected.items.has(0x40000000 + base + level)
      )).some(Boolean);
    }
    if (id !== base) return selected.items.has(id);
    const prefix = category === 'legendary_talismans' ? 0x20000000 : 0x40000000;
    return selected.items.has(prefix + base);
  };

  function matches(condition: AchievementCondition, category: AchievementEntry['category'], allowGrace: boolean) {
    if (condition.itemId !== undefined) return hasItem(condition.itemId, category);
    if (condition.itemIds?.length) return condition.itemIds.some(id => hasItem(id, category));
    if (condition.maxWeapon) return selected?.hasMaxWeapon ?? false;
    if (condition.eventFlagId != null || condition.eventFlagIds?.length) {
      return (condition.eventFlagId != null && hasFlag(condition.eventFlagId)) ||
        (condition.eventFlagIds?.some(hasFlag) ?? false);
    }
    if (condition.bossId) return bosses.get(condition.bossId)?.defeated ?? false;
    return !!(allowGrace && condition.graceId && graces.get(condition.graceId)?.unlocked);
  }

  const ashen = hasFlag(9116) || hasFlag(13000800) ||
    [...bosses.values()].some(boss => boss.defeated && /maliketh/i.test(boss.enName));
  let missableUrgentCount = 0;
  const achievements = kb.achievements.map((definition): AchievementEntry => {
    const { id, name, enName, category, description, regionIds, primaryRegionId, primaryBossId, routeSummary } = definition;
    const inExploredRegion = regionIds.some(region => explored.has(region)) ||
      (!!primaryRegionId && explored.has(primaryRegionId));
    const rule = definition.checkRule;
    const global = globalBossFlags[id];
    const ending=isEnding(id)?endRecords[id]:undefined;
    const complete = isEnding(id)?!!ending : id === 'great_rune' && rule ? restoredRuneIds.some(item => selected?.items.has(item)) :
      matches(definition, category, false) ||
      (rule?.type === 'max_upgrade' && selected?.hasMaxWeapon === true) ||
      ((rule?.type === 'event_flag_any' || rule?.type === 'event_flag') && rule.eventFlagIds.some(hasFlag)) ||
      (id === 'roundtable_hold' && hasFlag(104)) ||
      (category === 'boss' && ((global !== undefined && hasFlag(global)) ||
        defeatedAchievements.has(id) || (!!primaryBossId && bosses.get(primaryBossId)?.defeated === true)));
    const isCollection = category.startsWith('legendary_');
    const allSteps = (definition.allSteps ?? []).map((step): AchievementStepItem => {
      const { id, name, regionId, regionName, bossId, graceId, missable, route } = step;
      const num = step.itemIds?.[0];
      const collectionId = isCollection && num != null ? 'i-' + ((category === 'legendary_weapons' ? 0 :
        category === 'legendary_talismans' ? 0x20000000 : 0x40000000) + (num & 0x0fffffff)) :
        category === 'boss' && step.eventFlagId && kb.journal?.entries.some(e => e.id === 'b-' + step.eventFlagId)
          ? 'b-' + step.eventFlagId : undefined;
      const evidence = collectionId && journal.states[collectionId];
      const stepEvidence=id==='age_of_the_stars_ranni_quest'?ranniTerminalFlags.some(hasFlag):
        definition.id !== 'great_rune' && matches(step, category, !isCollection);
      const obtained = complete || evidence === 'held' || evidence === 'flag' || stepEvidence;
      const missableWarning = isCollection && missable && regionId === 'leyndell' && ashen && !obtained
        ? '王城已化为灰城，此步骤在当前周目可能无法完成。'
        : step.missableWarning;
      return { id, name, collectionId, regionId, regionName: regionName || kb.regions.find(region => region.id === regionId)?.name || '',
        bossId, graceId, obtained, missable, missableWarning, route };
    });
    const progressTotal = Math.max(allSteps.length, definition.progressTotal || 1);
    const obtainedSteps = allSteps.filter(step => step.obtained).length;
    const unlocked = complete || (obtainedSteps === progressTotal && (isCollection || category === 'progression'));
    const missingSteps = allSteps.filter(step => !step.obtained);
    const ashenThreat = (step: AchievementStepItem) =>
      category!=='ending' && step.missable && (step.regionId === 'leyndell' || /灰城|黑剑|玛利喀斯|烧树/.test(step.missableWarning ?? ''));
    const hasAshenMissing = missingSteps.some(ashenThreat);
    const missable = (definition.missable && !isCollection) || missingSteps.some(step => step.missable);
    if (!unlocked && hasAshenMissing) missableUrgentCount++;
    const missableWarning = hasAshenMissing && ashen
      ? '王城已化为灰城，请在下一周目于击败玛利喀斯前补齐。'
      : hasAshenMissing
        ? (missingSteps.find(ashenThreat)?.missableWarning ?? definition.missableWarning)
        : (missable ? definition.missableWarning : null);
    return {
      id, name, enName, category, description, unlocked, ...(ending?{endingEvidence:ending}:{}), inExploredRegion, missable, missableWarning,
      regionIds, primaryRegionId, primaryBossId, progressCurrent: unlocked ? progressTotal : obtainedSteps,
      progressTotal, routeSummary, missingSteps, allSteps,
    };
  });
  const platinum = kb.achievements.findIndex(entry => entry.requiresAllAchievements || entry.checkRule?.type === 'all_achievements');
  if (platinum >= 0 && achievements.length === 42) {
    const unlocked = achievements.every((entry, index) => index === platinum || entry.unlocked);
    achievements[platinum].unlocked = unlocked;
    achievements[platinum].progressCurrent = unlocked ? achievements[platinum].progressTotal : 0;
  }

  const regions = [...kb.regions].sort((a, b) => a.order - b.order).map(region => {
    const regionalGraces = [...graces.values()].filter(grace => grace.regionId === region.id);
    const unlocked = regionalGraces.filter(grace => grace.unlocked);
    const regionalBosses = [...bosses.values()].filter(boss => boss.regionId === region.id)
      .sort((a, b) => a.displayNumber - b.displayNumber)
      .map(boss => ({ ...boss, activeRoute: routeFor(boss, region, unlocked, graces) }));
    return {
      ...region, explored: explored.has(region.id), bosses: regionalBosses, graces: regionalGraces,
      bossTotal: regionalBosses.length, bossDefeated: regionalBosses.filter(boss => boss.defeated).length,
      graceTotal: regionalGraces.length, graceUnlocked: unlocked.length,
      missedAchievementCount: explored.has(region.id) ? achievements.filter(entry => !entry.unlocked &&
        (entry.primaryRegionId === region.id || entry.regionIds.includes(region.id))).length : 0,
    };
  });
  return {
    source, slots: save?.characters.map(character => character.summary) ?? [],
    selectedSlotIndex: selected?.summary.slotIndex ?? 0, currentCharacter: selected?.summary ?? null,
    achievements, regions, journal,
    metrics: {
      achievementsUnlocked: achievements.filter(entry => entry.unlocked).length, achievementsTotal: achievements.length,
      exploredMissedAchievements: achievements.filter(entry => !entry.unlocked && entry.inExploredRegion).length,
      missableUrgentCount,
      bossesDefeated: regions.reduce((n, region) => n + region.bossDefeated, 0),
      bossesTotal: regions.reduce((n, region) => n + region.bossTotal, 0),
      gracesUnlocked: regions.reduce((n, region) => n + region.graceUnlocked, 0),
      gracesTotal: regions.reduce((n, region) => n + region.graceTotal, 0),
      exploredRegionCount: regions.filter(region => region.explored).length, totalRegionCount: regions.length,
    },
  };
}

