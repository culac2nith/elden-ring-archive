import type {WorldPin} from './worldAtlasModel.ts';

export function bearing(dx:number,dy:number){
  if(Math.hypot(dx,dy)<.04)return '附近';
  return ['东','东南','南','西南','西','西北','北','东北'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]+'侧';
}

// Assign stable, human-readable distinctions before filtering or projecting to a local sheet.
// A direction is relative to the group of drops at the same named site, not a new game location.
export function distinguishSites(pins:WorldPin[]){
  const sets=new Map<string,WorldPin[]>();
  for(const p of pins){
    const key=[p.layer,p.category,p.name,p.area,p.place].join('|');
    const group=sets.get(key);
    if(group)group.push(p);
    else sets.set(key,[p]);
  }
  for(const group of sets.values()){
    if(group.length===1)continue;
    const x=group.reduce((n,p)=>n+p.x,0)/group.length;
    const y=group.reduce((n,p)=>n+p.y,0)/group.length;
    group.sort((a,b)=>a.y-b.y||a.x-b.x||a.key.localeCompare(b.key));
    group.forEach((p,i)=>{
      const dir=bearing(p.x-x,p.y-y);
      p.site=(dir==='附近'?'':dir+' ')+(i+1)+'/'+group.length;
    });
  }
  return pins;
}

export const pinInfo=(p:WorldPin)=>[p.area,p.place!==p.area&&p.place!==p.name?p.place:'',
  p.site,p.boss?.isNightOnly?'仅夜间':''].filter(Boolean).join(' · ');

// Some categories are also item names (e.g. a Golden Seed). Keep the official
// item title for search and links, and qualify the map caption with its site.
export function pinCaption(pin:WorldPin){
  if(pin.name!==pin.category)return pin.name;
  const site=pin.place.replace(/^附近赐福 · |^可刷掉落 · /,'');
  return pin.name+' · '+(site||pin.area);
}
