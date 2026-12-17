import {useEffect,useMemo,useState} from 'react';
import type {PointRoute} from './atlasRoute';
import type {Layer,Box} from './journalMapModel';
import {decodePassages,indoors,planTrail,type PassageGrid,type Trail,type Waypoint} from './terrainPath';
import overworld from './art/routes/overworld.bin?url';
import underground from './art/routes/underground.bin?url';
import ashen from './art/routes/ashen.bin?url';
import dlc from './art/routes/dlc.bin?url';

const files:Record<Layer,string>={overworld,underground,ashen,dlc};
const maps=new Map<Layer,Promise<PassageGrid|null>>();
function load(layer:Layer){
  const existing=maps.get(layer);
  if(existing)return existing;
  const task=fetch(files[layer]).then(async response=>{
    if(!response.ok)throw Error('No terrain');
    return decodePassages(new Uint8Array(await response.arrayBuffer()));
  }).catch(()=>{maps.delete(layer);return null;});
  maps.set(layer,task);
  return task;
}

export type Leg={start:Waypoint;end:Waypoint;place:string;origin:string;bossId?:string};
export const pointLeg=({start,end}:PointRoute):Leg=>({
  start,end,origin:start.name,bossId:end.boss?.id,place:end.kind==='building'?'':end.place,
});

export function useTrail(layer?:Layer,leg?:Leg,box?:Box){
  const [loaded,setLoaded]=useState<{layer:Layer;grid:PassageGrid|null}>();
  useEffect(()=>{
    let active=true;
    if(layer)load(layer).then(grid=>{if(active)setLoaded({layer,grid});});
    return ()=>{active=false;};
  },[layer]);
  const grid=loaded?.layer===layer?loaded?.grid:undefined;
  const {start,end,place,origin,bossId}=leg??{};
  const inside=indoors(place??'',origin??'');
  return useMemo(()=>start&&end?planTrail(grid,start,end,inside,box,bossId):undefined,
    [grid,start?.x,start?.y,end?.x,end?.y,inside,box,bossId]);
}

export const trailLabel:Record<Trail['kind'],string>={
  near:'目标在赐福附近',
  direct:'地形估算',
  detour:'已绕行 · 地形估算',
  indoor:'室内仅示意方位',
  transition:'需特殊互动 · 仅示意方位',
  bearing:'地形未载入 · 仅示意方位',
  blocked:'未找到通路 · 仅标起终点',
  loading:'正在计算路线…',
};
