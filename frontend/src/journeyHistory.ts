import type {SaveAnalysisPayload} from '@shared/contract';
import {endingIds,endings,isEnding,type EndingId} from '../../shared/endings.ts';

type Key=EndingId|'ranni';
type Records=Partial<Record<Key,number|null>>;
type Store=Pick<Storage,'getItem'|'setItem'>;
const ranniTerminal='q-ranni-the-witch-7';
const keys:Key[]=[...endingIds,'ranni'];

// Save only positive, automatically verified observations. Manual marks remain separate.
export function applyJourneyHistory(raw:SaveAnalysisPayload,store:Store):SaveAnalysisPayload{
  const character=raw.currentCharacter,profile=raw.journal.profileKey;
  if(!character||!profile)return raw;
  const key='er.journeys.v1.'+raw.source.fileType+'.'+profile,records:Records={};
  try{
    const saved:unknown=JSON.parse(store.getItem(key)??'{}');
    if(saved&&typeof saved==='object')for(const id of keys){
      if(!Object.hasOwn(saved,id))continue;
      const n=(saved as Records)[id];
      if(n===null||typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=9999)records[id]=n;
    }
  }catch{/* A missing or unreadable history must never interfere with this save. */}
  let changed=false;
  function remember(id:Key){
    const n=character!.ngPlus,old=records[id];
    if(old===undefined||n!==null&&(old===null||n<old)){records[id]=n;changed=true;}
  }
  for(const a of raw.achievements)if(isEnding(a.id)&&(a.endingEvidence==='finalFlag'||a.endingEvidence==='cutscene'))remember(a.id);
  const ranniNow=raw.journal.states[ranniTerminal]==='flag';
  if(ranniNow)remember('ranni');
  if(changed)try{store.setItem(key,JSON.stringify(records));}catch{/* All current evidence is still available. */}
  let restored=false;
  const achievements=raw.achievements.map(a=>{
    if(!isEnding(a.id)||a.unlocked||records[a.id]===undefined)return a;
    restored=true;
    const final=endings[a.id].finalStep;
    const allSteps=a.allSteps.map(s=>s.id===final?{...s,obtained:true}:s);
    return {...a,unlocked:true,endingEvidence:'otherSave' as const,observedNgPlus:records[a.id],allSteps,
      progressCurrent:a.progressTotal,missingSteps:[]};
  });
  const journal=!ranniNow&&records.ranni!==undefined?{...raw.journal,ranniInOtherSave:{ngPlus:records.ranni}}:raw.journal;
  if(!restored)return journal===raw.journal?raw:{...raw,journal};
  if(achievements.length===42&&achievements.every(a=>a.id==='elden_ring'||a.unlocked)){
    const i=achievements.findIndex(a=>a.id==='elden_ring');
    if(i>=0)achievements[i]={...achievements[i],unlocked:true,progressCurrent:achievements[i].progressTotal,missingSteps:[]};
  }
  const regions=raw.regions.map(r=>({...r,missedAchievementCount:r.explored?achievements.filter(a=>!a.unlocked&&(a.primaryRegionId===r.id||a.regionIds.includes(r.id))).length:0}));
  return {...raw,journal,achievements,regions,metrics:{...raw.metrics,achievementsUnlocked:achievements.filter(a=>a.unlocked).length,
    exploredMissedAchievements:achievements.filter(a=>!a.unlocked&&a.inExploredRegion).length}};
}
export function withJourneyHistory(raw:SaveAnalysisPayload){
  try{return applyJourneyHistory(raw,window.localStorage);}catch{return raw;}
}
