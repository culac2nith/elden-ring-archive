import {useMemo} from 'react';
import {atlasTiles,regionFrame,tileFile} from '../mapTerrain';
import {siteAsset} from '../runtime';

interface Props{
  region:string;plane:{width:number;height:number};stage:{w:number;h:number};pan:{x:number;y:number};density:number;onError:()=>void;
}
export function AtlasTerrain({region,plane,stage,pan,density,onError}:Props){
  const frame=regionFrame(region);
  const plan=useMemo(()=>frame?atlasTiles(frame,plane,{width:stage.w,height:stage.h},pan,density):null,[frame,plane,stage,pan,density]);
  if(!frame||!plan)return null;
  return <div className="atlas-native-tiles" aria-hidden="true" data-region={region} data-native-level={plan.level}>
    {plan.tiles.map(t=>{
      const path=tileFile(frame.layer,plan.level,t.x,t.y);
      return <img key={path} src={siteAsset(path)} alt="" draggable={false} decoding="async"
        onError={e=>{e.currentTarget.hidden=true;onError();}}
        style={{left:t.left+'%',top:t.top+'%',width:t.width+'%',height:t.height+'%'}}/>;
    })}
  </div>;
}
