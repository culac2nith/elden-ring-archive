import type {RegionProgress} from '@shared/contract';
import {bearing} from './atlasNames.ts';
import type {Frame} from './mapTerrain.ts';
import type {WorldPin} from './worldAtlasModel.ts';

export type PointRoute={
  start:WorldPin;
  end:WorldPin;
  direction:string;
  steps?:string[];
  nearbyBoss?:string;
  alternative?:WorldPin;
  fromLit:boolean;
};

function inFrame(p:WorldPin,frame?:Frame){
  if(!frame)return true;
  const [l,t,r,b]=frame.box;
  return p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b;
}

// The regional index carries projected percentages. Always measure in the
// original map coordinates and include graces hidden by the layer filters.
export function createAtlasRoutes(pins:WorldPin[],regions:RegionProgress[],stars:WorldPin[]=[]){
  const byKey=new Map(pins.map(p=>[p.key,p]));
  for(const point of stars)if(!byKey.has(point.key))byKey.set(point.key,point);
  const graces=pins.filter(p=>p.kind==='grace'&&!p.reference);
  const bosses=pins.filter(p=>p.boss);
  const flags=new Map(regions.flatMap(r=>r.graces.map(g=>[g.id,'g-'+g.eventFlagId] as const)));
  return (key:string,lit=false,frame?:Frame):PointRoute|undefined=>{
    const end=byKey.get(key);
    if(!end)return;
    const candidates=graces.filter(p=>p.layer===end.layer&&p.key!==key&&inFrame(p,frame)
      &&(!end.entry||p.entry?.id!==end.entry.id));
    const distance=(p:WorldPin)=>Math.hypot(p.x-end.x,p.y-end.y);
    const region=end.regionId==='underground'?undefined:end.regionId;
    const nearby=candidates.filter(p=>!region||p.regionId===region).sort((a,b)=>distance(a)-distance(b));
    const guide=end.boss?.activeRoute;
    const flag=guide&&flags.get(guide.originGraceId);
    const recommended=flag&&candidates.find(p=>p.entry?.id===flag);
    const nearest=recommended||nearby[0];
    if(!nearest)return;
    const litGrace=!recommended&&nearest.confirmed===false
      ?nearby.find(p=>p.confirmed&&p.regionId===nearest.regionId):undefined;
    const start=lit&&litGrace?litGrace:nearest;
    // Only reuse an existing dungeon walkthrough for a single nearby boss
    // at the exact same site, and only when the selected grace matches.
    const matches=end.note==='击败敌人'&&!end.reference?bosses.filter(p=>
      p.layer===end.layer&&p.regionId===end.regionId&&p.boss?.subRegion===end.place):[];
    const boss=matches.length===1&&distance(matches[0])<1?matches[0].boss:undefined;
    const related=boss&&flags.get(boss.activeRoute.originGraceId)===start.entry?.id?boss:undefined;
    return {
      start,end,direction:bearing(end.x-start.x,end.y-start.y),
      steps:recommended?guide?.steps:related?.activeRoute.steps,nearbyBoss:related?.name,
      alternative:litGrace&&(start===litGrace?nearest:litGrace),fromLit:start!==nearest,
    };
  };
}

export type AtlasRoutes=ReturnType<typeof createAtlasRoutes>;
