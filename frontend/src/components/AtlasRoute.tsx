import {createContext,useContext,useMemo,useState} from 'react';
import {Scan} from 'lucide-react';
import type {AtlasRoutes,PointRoute} from '../atlasRoute';
import {GraceIcon} from './GraceIcon';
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

export function RouteCard({route,toggle,fit}:{route:PointRoute;toggle:()=>void;fit:()=>void}){
  const {start,steps,alternative}=route;
  return <section className="atlas-route" aria-label="赐福与路线">
    <div className="route-source">
      <GraceIcon unlocked={start.confirmed!==false} size={22}/>
      <span>{title(route)}{start.confirmed===false?' · 未点亮':start.confirmed&&!route.fromLit?' · 已点亮':''}
        <strong>{start.name}</strong>
      </span>
      <button type="button" onClick={fit}><Scan size={14}/>查看全程</button>
    </div>
    <p>{direction(route)}{route.direction==='附近'?'':' · 金线仅示意方位'}</p>
    {alternative&&<button className="route-alternate" type="button" onClick={toggle}>
      {route.fromLit?'切回最近赐福':'改从已点亮赐福出发'}「{alternative.name}」
    </button>}
    {!!steps?.length&&<details>
      <summary>{route.nearbyBoss?'同地首领路线 · '+route.nearbyBoss:'路线步骤'}</summary>
      <ol>{steps.map((s,i)=><li key={i}>{s}</li>)}</ol>
    </details>}
  </section>;
}

type Point={x:number;y:number};

// The path is in the marker pane, so pan and zoom move the endpoints together.
export function Guidance({start,end,route}:{start:Point;end:Point;route:PointRoute}){
  const dx=end.x-start.x,dy=end.y-start.y;
  const d='M0 0 Q '+(dx*.5-dy*.16)+' '+(dy*.5+dx*.16)+' '+dx+' '+dy;
  const mid='translate('+(dx*.5-dy*.08)+' '+(dy*.5+dx*.08)+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')';
  const distance=Math.hypot(dx,dy);
  return <div className="atlas-guidance" aria-hidden="true" style={{left:start.x,top:start.y}}>
    {route.direction!=='附近'&&<svg width="1" height="1" overflow="visible" fill="none">
      <path d={d} stroke="#2e1c0dbc" strokeWidth="5"/>
      <path d={d} stroke="#dfb665" strokeWidth="2.6"/>
      <path d={d} className="route-trail" stroke="#fff9cb" strokeWidth="2.4" strokeDasharray="6 9"/>
      {distance>55&&<path transform={mid} d="M-4 -5 L4 0 L-4 5" stroke="#443312" strokeWidth="4"/>}
      {distance>55&&<path transform={mid} d="M-4 -5 L4 0 L-4 5" stroke="#fffbd9" strokeWidth="2.4"/>}
      <circle cx={dx} cy={dy} r={4} fill="#fffcd4" stroke="#715c32"/>
    </svg>}
    <span className="route-start">{route.direction!=='附近'&&distance>26&&<GraceIcon unlocked={route.start.confirmed!==false} size={26} highlight/>}</span>
  </div>;
}
