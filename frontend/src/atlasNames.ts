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

type Caption=WorldPin|Pick<WorldPin,'key'|'name'>;
export type LabelPoint={x:number;y:number;pin?:Caption;radius?:number};
type Rect={left:number;right:number;top:number;bottom:number};

// Measure in projected pixels. Check both sides and reserve the space taken by every
// icon, including clusters. Suppressed captions still appear on hover or keyboard focus.
export function labelSlots(points:LabelPoint[],focus?:string,bounds?:Rect){
  const used:Rect[]=points.map(({x,y,radius:r=17})=>({left:x-r,right:x+r,top:y-r,bottom:y+r}));
  const result=new Map<string,'above'|'below'>();
  const targets=points.filter((p):p is LabelPoint & {pin:Caption}=>!!p.pin).sort((a,b)=>Number(b.pin.key===focus)-Number(a.pin.key===focus));
  for(const {pin,x,y,radius=17} of targets){
    const half=Math.min(110,Array.from('category' in pin?pinCaption(pin):pin.name).length*7+11);
    for(const side of ['below','above'] as const){
      const top=side==='below'?y+radius+4:y-radius-29;
      const box={left:x-half,right:x+half,top,bottom:top+25};
      if(bounds&&(box.left<bounds.left||box.right>bounds.right||box.top<bounds.top||box.bottom>bounds.bottom))continue;
      if(used.some(r=>box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top))continue;
      used.push(box);result.set(pin.key,side);break;
    }
  }
  return result;
}
