import type {AchievementEntry, BossEntry, SaveAnalysisPayload} from '@shared/contract';
import type {JournalCatalog,JournalEntry} from '@shared/journal';
import {createJournalModel} from './journalModel.ts';
import {entryTarget,layers,spatialResults,trophyTarget,type Layer,type MapIndex} from './journalMapModel.ts';
import type {WorldPin} from './worldAtlasModel.ts';

export type Position={layer:Layer;x:number;y:number};
export type PersonalPin=Position & {name:string;note:string};
export type StarRecord={id:string;point?:PersonalPin;preferred?:string};
export type JournalJump={mode:'collection'|'achievements';id:string};
export type AtlasJump={pin?:WorldPin};
export const starStorage='elden_archive_stars_v1';

export function parseStars(raw:string|null):StarRecord[]{
  if(!raw)return [];
  const parsed:unknown=JSON.parse(raw);
  if(!Array.isArray(parsed))throw new Error('Invalid star list');
  const seen=new Set<string>();
  return parsed.filter(v=>{
    if(!v||typeof v.id!=='string'||!v.id||seen.has(v.id))return false;
    seen.add(v.id);
    if(!v.id.startsWith('custom:'))return !v.point;
    const p=v.point;
    return p&&typeof p.name==='string'&&p.name.trim()&&typeof p.note==='string'
      &&Object.hasOwn(layers,p.layer)&&[p.x,p.y].every(x=>Number.isFinite(x)&&x>=0&&x<=256);
  });
}

// A trophy for a single boss and its journal entry refer to one encounter.
// A set trophy stays independent from the individual objects in its checklist.
export function trophyStar(a:AchievementEntry){
  return (a.category==='boss'&&a.allSteps.at(-1)?.collectionId)||'achievement:'+a.id;
}
export function stepStar(a:AchievementEntry,s:AchievementEntry['allSteps'][number]){
  if(a.id==='age_of_the_stars'&&s.id==='age_of_the_stars_ranni_quest')return 'q-ranni-the-witch';
  return s.collectionId??trophyStar(a);
}

// The ten route sheets predate the journal. Use its encounter IDs for stars
// without changing the flags used by either save reader.
const encounters:Record<number,number>={
  1048390800:1048400800,1052380800:1252380800,1036540810:1036540800,1036540800:1037540810,
  1054560800:1254560800,1048550800:1248550800,12080850:12020830,31190800:31190850,31190850:31190800,
};
export const bossStar=(b:BossEntry)=>'b-'+(encounters[b.eventFlagId]??b.eventFlagId);
export const starId=(p:WorldPin)=>p.starId??p.entry?.id??(p.boss?bossStar(p.boss):'map:'+p.key);
const names:Record<string,string>={
  '菈妮（蕾娜）':'菈妮','菈妮（娇小菈妮）':'菈妮','裁缝师柏克':'裁缝柏克','战士壶亚历山大':'壶战士亚历山大',
  '血指猎人尤拉':'尤拉与夏玻利利','夏玻利利':'尤拉与夏玻利利','罗德莉卡':'调灵师罗德莉卡与修古',
  '骑士贝纳尔':'贝纳尔','“叛律者”贝纳尔':'贝纳尔','“狩猎死亡”Ｄ':'死眠猎人狄','“觐见死亡”Ｄ':'观死者狄',
  '魔法师瑟濂':'瑟濂与杰廉','魔女猎人杰廉':'瑟濂与杰廉','城主杰廉':'瑟濂与杰廉',
  '魔法教授赛尔维斯':'赛尔维斯与毕迪','仆人毕迪':'赛尔维斯与毕迪','伊蕾娜':'伊蕾娜与艾德格',
  '城主艾德格':'伊蕾娜与艾德格','“复仇者”艾德格':'伊蕾娜与艾德格','白金之子勒缇娜':'勒缇娜与艾尔帕斯',
  '艾尔帕斯':'勒缇娜与艾尔帕斯','圣职人员柯林':'柯林与金面具','金面具':'柯林与金面具',
  '死眠少女菲雅':'菲雅','贤者格威':'格威','野兽祭司古兰格':'古兰格','魔法师托普斯':'托普斯',
  '流氓（煮虾人）':'“流氓”煮虾人','火山官邸之主塔妮丝':'塔妮丝与火山官邸','狄亚罗斯':'迪亚罗斯',
  '“大祭司”尤弥尔':'尤弥尔与约兰','“黑夜剑士”约兰':'尤弥尔与约兰','约兰':'尤弥尔与约兰','休里耶':'休里耶与圣女托莉娜',
  '圣女托莉娜':'休里耶与圣女托莉娜','穆尔':'穆尔与集物虫',
};
export function linkAtlas(pins:WorldPin[],db:MapIndex,catalog:JournalCatalog){
  const byMarker=new Map<string,JournalEntry>(),quests=new Map<string,JournalEntry>();
  for(const entry of catalog.entries){
    if(entry.kind==='quest')quests.set(entry.name,entry);
    if(entry.kind!=='quest'&&entry.kind!=='dungeon')continue;
    for(const ref of db.entries[entry.id]??[])if(ref.k==='pin')byMarker.set(entry.kind+'/'+ref.p,entry);
  }
  return pins.map(p=>{
    if(!p.marker||(p.kind!=='npc'&&p.kind!=='building'))return p;
    const entry=p.kind==='npc'?byMarker.get('quest/'+p.marker)??quests.get(names[p.name]??p.name):
      byMarker.get('dungeon/'+p.marker);
    return entry?{...p,starId:entry.id}:p;
  });
}

export function personalMarker(id:string,point:PersonalPin):WorldPin{
  return {...point,key:id,starId:id,kind:'guide',category:'我的标记',area:layers[point.layer],place:'自定义标记'};
}

// Only use known landmarks for conditions outside a discrete item or boss.
// A final arena is a reference for the ending, not proof that the ending occurred.
const conditionSites:Record<string,string[]>={
  elden_lord:['boss_leyndell_10_radagon_elden_beast'],
  age_of_the_stars:['g-76251/A4126','boss_leyndell_10_radagon_elden_beast'],
  lord_of_frenzied_flame:['g-73504/A5968','boss_leyndell_10_radagon_elden_beast'],
  erdtree_aflame:['g-76510/A3682'],god_slaying_armament:['npc/A808'],
};
export type StarRow={
  record:StarRecord;item?:JournalEntry;trophy?:AchievementEntry;related?:AchievementEntry;
  title:string;locations:WorldPin[];
};
export function buildStars(records:StarRecord[],payload:SaveAnalysisPayload,catalog:JournalCatalog|null,db:MapIndex|undefined,all:WorldPin[]){
  const items=new Map(catalog?.entries.map(e=>[e.id,e]));
  const trophies=new Map(payload.achievements.map(a=>[trophyStar(a),a]));
  const related=new Map<string,AchievementEntry>();
  for(const a of payload.achievements)for(const s of a.allSteps){
    const id=stepStar(a,s);
    if(id!==trophyStar(a))related.set(id,a);
  }
  if(!records.length)return {rows:[] as StarRow[],marked:new Map<string,WorldPin>(),points:[] as WorldPin[]};
  const index=new Map<string,WorldPin[]>();
  for(const p of all){
    const key=starId(p);
    if(!index.has(key))index.set(key,[]);
    index.get(key)!.push(p);
  }
  let model:ReturnType<typeof createJournalModel>|undefined;
  const rows:StarRow[]=records.map(record=>{
    const {id,point,preferred}=record;
    const item=items.get(id),trophy=trophies.get(id);
    const title=point?.name??item?.name??trophy?.name??index.get(id)?.[0]?.name??'舆图位置';
    let locations=point?[personalMarker(id,point)]:[...index.get(id)??[]];
    if(trophy?.category.startsWith('legendary_')){
      locations=trophy.allSteps.flatMap(s=>index.get(stepStar(trophy,s))??[]);
    }
    if(trophy&&conditionSites[trophy.id]){
      locations=conditionSites[trophy.id].flatMap((key,i)=>{
        const p=all.find(v=>v.key===key),step=trophy.allSteps[i];
        if(!p||!step)return [];
        return [{key:'condition/'+id+'/'+key,starId:id,layer:p.layer,x:p.x,y:p.y,kind:'guide' as const,
          name:title,category:'成就条件',area:p.area,place:step.name,regionId:p.regionId,reference:p.name}];
      });
    }
    // Some quests and ending conditions only have journal landmarks.
    if(!locations.length&&catalog&&db&&(trophy||item)){
      model??=createJournalModel(catalog,payload,new Set());
      const targets=item?[entryTarget(item,model)]:trophy!.allSteps.map(s=>trophyTarget(trophy!,s,model!,payload));
      locations=spatialResults(db,targets,'all').pins.map(p=>({
        key:'linked/'+id+'/'+p.key,starId:id,entry:item,kind:'guide',category:trophy?'成就条件':'收集地点',
        name:p.target.name,area:catalog.regions.find(r=>r.id===p.region)?.name??layers[p.layer],regionId:p.region,
        place:p.label,reference:p.ref?p.label:undefined,x:p.x,y:p.y,layer:p.layer,
      }));
    }
    const score=(p:WorldPin)=>p.key===preferred||p.marker&&preferred?.endsWith('/'+p.marker)?0:p.reference?2:1;
    locations.sort((a,b)=>score(a)-score(b));
    return {record,title,item,trophy,related:related.get(id),locations};
  });
  const marked=new Map<string,WorldPin>();
  for(const row of rows)for(const p of row.locations)marked.set(p.key,p);
  return {rows,marked,points:[...marked.values()]};
}
