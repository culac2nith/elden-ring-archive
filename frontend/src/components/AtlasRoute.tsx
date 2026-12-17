import {createContext,useContext,useMemo,useState} from 'react';
import {Scan} from 'lucide-react';
import type {AtlasRoutes,PointRoute} from '../atlasRoute';
import {GraceIcon} from './GraceIcon';
import {trailLabel} from '../useTrail';
import type {Trail} from '../terrainPath';
import '../styles/atlasRoute.css';

export const RouteContext=createContext<AtlasRoutes>(()=>undefined);

export function usePointRoute(resolve:AtlasRoutes,key?:string){
  const [litKey,setLitKey]=useState('');
  if(litKey&&litKey!==key)setLitKey('');
  const route=useMemo(()=>key?resolve(key,key===litKey):undefined,[resolve,key,litKey]);
  return {route,toggle:()=>setLitKey(route&&!route.fromLit?route.end.key:'')};
}

const title=(route:PointRoute)=>route.steps&&!route.nearbyBoss?'首领推荐赐福':route.fromLit?'最近已点亮赐福':'最近赐福';
const direction=(route:PointRoute)=>{
  const goal=route.end.reference?'参考地标':'目标';
  return goal+'在赐福'+(route.direction==='附近'?'附近':'的'+route.direction);
};

export function RoutePreview({point}:{point:string}){
  const resolve=useContext(RouteContext);
  const route=resolve(point);
  if(!route)return null;
  return <p>{title(route)}「{route.start.name}」 · {direction(route)}</p>;
}

export function RouteCard({route,toggle,fit,trail}:{route:PointRoute;trail:Trail;toggle:()=>void;fit:()=>void}){
  const {start,steps,alternative}=route;
  return <section className="atlas-route" aria-label="赐福与路线">
    <div className="route-source">
      <GraceIcon unlocked={start.confirmed!==false} size={22}/>
      <span>{title(route)}{start.confirmed===false?' · 未点亮':start.confirmed&&!route.fromLit?' · 已点亮':''}
        <strong>{start.name}</strong>
      </span>
      <button type="button" onClick={fit}><Scan size={14}/>查看全程</button>
    </div>
    <p>{direction(route)}{trail.kind!=='near'&&<span> · {trailLabel[trail.kind]}</span>}</p>
    {alternative&&<button className="route-alternate" type="button" onClick={toggle}>
      {route.fromLit?'切回最近赐福':'改从已点亮赐福出发'}「{alternative.name}」
    </button>}
    {!!steps?.length&&<details>
      <summary>{route.nearbyBoss?'同地首领路线 · '+route.nearbyBoss:'路线步骤'}</summary>
      <ol>{steps.map((s,i)=><li key={i}>{s}</li>)}</ol>
    </details>}
  </section>;
}
