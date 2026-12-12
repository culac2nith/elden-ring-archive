import type {SaveAnalysisPayload} from '@shared/contract';

// Only the achievement totals and filters use the account. Inventory, bosses,
// individual steps, ending evidence and saved journey history always belong to a slot.
export function achievementView(raw:SaveAnalysisPayload, useSteam:boolean):SaveAnalysisPayload {
  const {steam}=raw;
  if(!steam)return raw;
  if(!useSteam)return {...raw,steam:undefined};
  const remaining=raw.achievements.filter(a=>!Object.hasOwn(steam.unlocked,a.id));
  const regions=raw.regions.map(r=>({...r,missedAchievementCount:r.explored?
    remaining.filter(a=>a.primaryRegionId===r.id||a.regionIds.includes(r.id)).length:0}));
  return {...raw,regions,metrics:{...raw.metrics,
    achievementsUnlocked:raw.achievements.length-remaining.length,
    exploredMissedAchievements:remaining.filter(a=>a.inExploredRegion).length,
    missableUrgentCount:remaining.filter(a=>a.category!=='ending'&&a.missingSteps.some(t=>
      t.missable&&(t.regionId==='leyndell'||/灰城|黑剑|玛利喀斯|烧树/.test(t.missableWarning??'')))).length,
  }};
}
