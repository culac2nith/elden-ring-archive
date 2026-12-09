import type {Edition,JournalEntry,MaterialFamily} from '../../shared/journal.ts';

export const materialFamilies:Record<MaterialFamily,string>={
  smith:'锻造石', somber:'失色锻造石', grave:'墓地铃兰', ghost:'灵依墓地铃兰', flask:'圣杯瓶强化', blessing:'DLC 庇佑材料',
};
export const familyOrder=Object.keys(materialFamilies) as MaterialFamily[];
export const gradedFamily=(f:string)=>['smith','somber','grave','ghost'].includes(f);

export function editionEntry(e:JournalEntry,edition:Edition):JournalEntry|undefined{
  if(!e.material)return e.part===edition?e:undefined;
  const routes=e.material.routes.filter(r=>r.part===edition);
  if(!routes.length)return undefined;
  return {...e,material:{...e.material,routes},locations:routes.map(r=>({region:r.region,place:r.place}))};
}
export function entriesForEdition(entries:JournalEntry[],edition:Edition){
  return entries.flatMap(e=>editionEntry(e,edition)??[]);
}
export function materialOrder(a:JournalEntry,b:JournalEntry){
  const am=a.material,bm=b.material;
  return am&&bm?familyOrder.indexOf(am.family)-familyOrder.indexOf(bm.family)||(am.rank??a.item??0)-(bm.rank??b.item??0):0;
}
export function materialAliases(e:JournalEntry){
  const m=e.material;if(!m)return '';
  const plain=(s:string)=>s.normalize('NFKC').replace(/[【】\[\]]/g,'');
  const grade=m.final?'最终级 满级':m.rank?`等级${m.rank} ${m.rank}级`:'';
  return [plain(e.name),plain(e.enName),grade,m.family==='blessing'?'DLC庇佑 幽影之地的庇佑':'',m.family==='flask'?'圣杯瓶强化':''].join(' ');
}
export function materialSearch(e:JournalEntry,region:string,bellName?:string){
  const m=e.material;if(!m)return '';
  return [materialAliases(e),m.usage,m.bellRoute,bellName,...m.routes.filter(r=>region==='all'||r.region===region).map(r=>r.directions)].join(' ');
}
export function materialGrade(e:JournalEntry){
  return e.material?.final?'final':e.material?.rank?String(e.material.rank):'';
}
