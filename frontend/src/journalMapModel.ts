import type { AchievementEntry, AchievementStepItem, SaveAnalysisPayload } from '@shared/contract';
import type { Edition, JournalEntry, JournalLocation, QuestStep, MaterialRoute } from '@shared/journal';
import { kindNames, type JournalModel, type Status } from './journalModel.ts';

export const layers={overworld:'交界地地表',underground:'地下世界',ashen:'灰城罗德尔',dlc:'幽影之地'} as const;
export type Layer=keyof typeof layers;
export type Box=[number,number,number,number];
export interface Reference {p:string;r:string;k:'pin'|'ref';n:string}
export interface MapIndex {
  version:1; bounds:Record<Layer,Box>; regions:Record<string,Partial<Record<Layer,Box>>>;
  points:Record<string,[Layer,number,number,'grace'?]>;entries:Record<string,Reference[]>;places:Record<string,Reference[]>;
}
export interface MapTarget {
  id:string; owner:string; name:string; group:string; status:Status; kind?:JournalEntry['kind'];
  keys:{id:string;asRef?:boolean;status?:Status}[]; locations:JournalLocation[];
}
export interface Pin { key:string;layer:Layer;x:number;y:number;grace:boolean;ref:boolean;label:string;region:string;target:MapTarget }
export const mapStatus:Record<Status,string>={held:'已持有',flag:'存档已确认',history:'其他存档已确认',manual:'已补记',open:'未完成',unknown:'待确认',static:'未导入存档',complete:'已完成'};
export function entryTarget(e:JournalEntry,model:JournalModel):MapTarget{
  return {id:e.id,owner:e.id,name:e.name,group:kindNames[e.kind],kind:e.kind,status:model.entry(e),keys:e.material?e.material.routes.map(r=>({id:r.id,status:model.state(r.id)})):[{id:e.id}],locations:e.locations};
}
export function materialRouteTarget(e:JournalEntry,r:MaterialRoute,model:JournalModel):MapTarget{
  return {id:r.id,owner:e.id,name:r.place,group:e.name,status:model.state(r.id),keys:[{id:r.id}],locations:[{region:r.region,place:r.place,method:r.directions}]};
}
export function questTarget(e:JournalEntry,t:QuestStep,model:JournalModel):MapTarget{
  return {id:t.id,owner:e.id,name:t.name,group:e.name,status:model.state(t.id),keys:[{id:t.id}],locations:[{region:t.region,place:t.place}]};
}
export function trophyTarget(a:AchievementEntry,s:AchievementStepItem,model:JournalModel,payload:SaveAnalysisPayload):MapTarget{
  const location=model.locations(a,s);
  const keys:MapTarget['keys']=[];
  if(s.collectionId) keys.push({id:s.collectionId});
  else if(a.category==='boss' && s.bossId){
    const b=payload.regions.flatMap(r=>r.bosses).find(v=>v.id===s.bossId);
    if(b)keys.push({id:'b-'+b.eventFlagId});
  }
  if(!keys.length&&a.id!=='roundtable_hold'&&a.id!=='elden_ring'&&s.graceId){
    const g=payload.regions.flatMap(r=>r.graces).find(v=>v.id===s.graceId);
    if(g)keys.push({id:'g-'+g.eventFlagId,asRef:true});
  }
  return {id:a.id+'/'+s.id,owner:a.id,name:s.name,group:a.name,status:model.step(a,s),keys,locations:a.id==='elden_ring'?[]:location};
}
export function spatialResults(db:MapIndex,targets:MapTarget[],region:string){
  const pins:Pin[]=[],unplaced:MapTarget[]=[];
  const regions=new Set<string>();
  for(const target of targets){
    const locs=target.locations.filter(l=>region==='all'||l.region===region);
    for(const l of locs)regions.add(l.region);
    let refs:(Reference&{status?:Status})[]=target.keys.flatMap(key=>(db.entries[key.id]??[]).map(r=>({...r,k:key.asRef?'ref' as const:r.k,status:key.status})));
    if(region!=='all')refs=refs.filter(r=>r.r===region);
    if(!refs.length)refs=locs.flatMap(l=>db.places[l.region+'|'+l.place]??[]);
    const seen=new Set<string>();
    for(const r of refs){
      const p=db.points[r.p];if(!p)continue;
      const key=target.id+'/'+r.p;
      if(seen.has(key))continue;
      seen.add(key);pins.push({key,layer:p[0],x:p[1],y:p[2],grace:p[3]==='grace',ref:r.k==='ref',label:r.n,region:r.r,target:r.status?{...target,status:r.status}:target});
    }
    if(!seen.size)unplaced.push(target);
  }
  return {pins,unplaced,regions:[...regions],located:targets.length-unplaced.length};
}
export function defaultLayer(part:Edition,pins:Pin[],regions:string[],db:MapIndex):Layer{
  const preference:Layer[]=part==='dlc'?['dlc','overworld','underground','ashen']:['overworld','underground','ashen','dlc'];
  return preference.find(l=>pins.some(p=>p.layer===l))??preference.find(l=>regions.some(r=>db.regions[r]?.[l]))??preference[0];
}
export function regionBox(db:MapIndex,regions:string[],layer:Layer):Box|undefined{
  const boxes=regions.map(r=>db.regions[r]?.[layer]).filter((b):b is Box=>!!b);
  if(!boxes.length)return undefined;
  return [Math.min(...boxes.map(b=>b[0])),Math.min(...boxes.map(b=>b[1])),Math.max(...boxes.map(b=>b[2])),Math.max(...boxes.map(b=>b[3]))];
}
