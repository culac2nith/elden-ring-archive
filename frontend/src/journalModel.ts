import type { AchievementEntry, AchievementStepItem, SaveAnalysisPayload } from '@shared/contract';
import type { EntryKind, Evidence, JournalCatalog, JournalEntry, JournalLocation } from '@shared/journal';
import {endings,isEnding} from '../../shared/endings.ts';

export const kindNames: Record<EntryKind,string> = {
  weapon:'武器', shield:'盾牌', armor:'防具', talisman:'护符', ash:'战灰', spirit:'骨灰', sorcery:'魔法', incantation:'祷告',
  tear:'灵药露滴', cookbook:'制作笔记', key:'关键道具', quest:'NPC 支线', dungeon:'地牢与洞窟', boss:'首领', grace:'赐福',material:'强化材料',
};
export const achievementNames: Record<AchievementEntry['category'],string> = {
  legendary_weapons:'传说武器', legendary_ashes:'传说骨灰', legendary_spells:'传说魔法与祷告', legendary_talismans:'传说护符',
  boss:'首领', ending:'结局', progression:'流程与强化',
};
export type Status = Evidence|'history'|'manual'|'unknown'|'untracked'|'static'|'complete'|'steam'|'locked';
export const stateLabels:Record<Status,string> = {
  held:'已持有', flag:'存档已确认', inferred:'后续事件已证实', excluded:'本周目已走另一分支',
  conflict:'分支记录冲突', untracked:'需手动核对', history:'其他存档已确认', manual:'已补记',
  open:'未完成', unknown:'待确认', static:'未导入存档', complete:'已完成',
  steam:'Steam 已解锁', locked:'未解锁',
};
export const done = (s:Status) => ['held','flag','inferred','history','manual','complete','steam'].includes(s);
export const normalize = (s:string) => s.normalize('NFKC').toLowerCase().replace(/【/g,'[').replace(/】/g,']').replace(/[’‘']/g,'').replace(/[·・‐‑–—-]/g,'').replace(/\s+/g,'');
export function searchText(text:string, query:string) {
  const hay=normalize(text);
  return query.trim().split(/\s+/).every(q=>hay.includes(normalize(q)));
}
export function manualKey(id:string, ng:number|string) {return /^(?:q|d|b|g|mr)-/.test(id) ? 'ng'+ng+'/'+id : id;}
export function canonicalMark(id:string){
  for(const [ending,def] of Object.entries(endings))if(id==='as-'+ending+'-'+def.finalStep)return 'a-'+ending;
  return id;
}
export function markStorage(payload:SaveAnalysisPayload){
  return payload.journal?.profileKey?'er.journal.v1.'+payload.source.fileType+'.'+payload.journal.profileKey:null;
}
export function readMarks(key:string|null):Set<string>{
  if(!key)return new Set();
  try{const a=JSON.parse(localStorage.getItem(key)??'[]');return new Set(Array.isArray(a)?a.filter((s:unknown)=>typeof s==='string').map(canonicalMark):[]);}catch{return new Set();}
}
export function createJournalModel(catalog:JournalCatalog, payload:SaveAnalysisPayload, marks:ReadonlySet<string>) {
  const byId=new Map(catalog.entries.map(e=>[e.id,e]));
  const regionNames=new Map(catalog.regions.map(r=>[r.id,r.name+' '+r.enName]));
  const ng=payload.currentCharacter?.ngPlus??payload.currentCharacter?.journeySnapshot??'unverified';
  const confirmed=payload.journal?.states??{};
  const manualSteps=new Set(catalog.entries.flatMap(e=>e.steps?.filter(s=>s.manualNote
    && !((s.firstJourneyFlags?.length || s.firstJourneySpirit!==undefined) && ng===0)).map(s=>s.id)??[]));
  function state(id:string):Status {
    if(!payload.currentCharacter) return 'static';
    const auto=confirmed[id];
    if(auto==='held'||auto==='flag'||auto==='inferred'||auto==='excluded')return auto;
    if(marks.has(manualKey(id,ng)))return 'manual';
    if(auto==='open'||auto==='conflict')return auto;
    return manualSteps.has(id)?'untracked':'unknown';
  }
  function entry(e:JournalEntry):Status {
    const own=state(e.id); if(done(own)||own==='static')return own;
    if(e.material?.costs && byId.get(e.id)?.material?.routes.some(r=>done(state(r.id))))return 'manual';
    if(e.kind==='dungeon'){
      const bosses=e.finalBosses?.length?e.finalBosses:e.bosses;
      if(bosses?.length){const s=bosses.map(state);return s.every(done)?'complete':s.includes('open')?'open':'unknown';}
    }
    if(e.kind==='quest'){
      const ends=e.steps?.filter(s=>s.terminal)??[];
      if(ends.some(s=>done(state(s.id))))return 'complete';
      if(ends.some(s=>state(s.id)==='conflict'))return 'conflict';
    }
    return own;
  }
  function stepId(a:AchievementEntry,s:AchievementStepItem){return s.collectionId??canonicalMark('as-'+a.id+'-'+s.id);}
  function step(a:AchievementEntry,s:AchievementStepItem):Status {
    if(a.endingEvidence==='otherSave'&&isEnding(a.id)&&s.id===endings[a.id].finalStep)return 'history';
    if(a.endingEvidence&&a.endingEvidence!=='otherSave'&&s.obtained)return 'flag';
    const st=state(stepId(a,s));
    return done(st)||st==='static'?st:s.obtained?'flag':st;
  }
  const achStates=new Map<string,Status>();
  for(const a of payload.achievements){
    if(payload.steam){
      achStates.set(a.id,Object.hasOwn(payload.steam.unlocked,a.id)?'steam':'locked');
      continue;
    }
    let s=state('a-'+a.id);
    if(s!=='static'&&a.endingEvidence)s=a.endingEvidence==='otherSave'?'history':'flag';
    if(s!=='static'&&!done(s)){
      if(a.unlocked)s='flag';
      else if(a.category.startsWith('legendary_')&&a.allSteps.length&&a.allSteps.every(t=>done(step(a,t))))s='complete';
      else if(a.category==='boss'&&a.allSteps.length===1){const v=step(a,a.allSteps[0]); if(done(v)||v==='open')s=v;}
    }
    achStates.set(a.id,s);
  }
  if(!payload.steam&&payload.currentCharacter&&payload.achievements.length===42&&[...achStates].every(([id,s])=>id==='elden_ring'||done(s)))achStates.set('elden_ring','complete');
  function locations(a:AchievementEntry,s:AchievementStepItem):JournalLocation[]{
    const item=s.collectionId&&byId.get(s.collectionId);
    if(item&&item.locations.length)return item.locations;
    if(a.id==='roundtable_hold')return [{region:'roundtable',place:'圆桌厅堂'}];
    if(a.id==='god_slaying_armament')return [{region:'roundtable',place:'铁匠修古'},{region:'liurnia',place:'铁匠伊吉'}];
    if(a.id==='great_rune')return [['limgrave_north','宁姆格福神授塔'],['caelid','盖利德神授塔'],['altus_plateau','西亚坛神授塔'],['leyndell','东亚坛神授塔'],['haligtree','孤立神授塔']].map(([region,place])=>({region,place}));
    const alt:Record<string,string>={shardbearer_malenia:'haligtree',loretta_knight_of_the_haligtree:'haligtree',shardbearer_mohg:'mohgwyn',astel_naturalborn_of_the_void:'ainsel',lichdragon_fortissax:'deeproot',dragonkin_soldier_of_nokstella:'ainsel'};
    return [{region:alt[a.id]??(s.regionId==='underground'?'siofra':s.regionId),place:s.regionName}];
  }
  const regionText=(locs:JournalLocation[])=>locs.map(l=>[regionNames.get(l.region),l.place,l.method].join(' ')).join(' ');
  return {byId,state,entry,step,stepId,locations,regionText,achStates,ng};
}
export type JournalModel=ReturnType<typeof createJournalModel>;

