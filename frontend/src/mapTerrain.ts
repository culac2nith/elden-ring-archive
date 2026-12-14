import registered from '../../shared/atlasFrames.json' with {type:'json'};
import sites from '../../data/atlasBuildings.json' with {type:'json'};
import encounters from '../../data/atlasNpcs.json' with {type:'json'};
import type {Box, Layer} from './journalMapModel.ts';

export type TileLevel=4|5|6;
export type Frame={layer:Layer;box:Box};
export function regionFrame(id:string):Frame|undefined{
  return (registered as unknown as Record<string,Frame>)[id];
}

export type Building={id:string;name:string;icon:string;x:number;y:number};
export type NpcLocation={
  id:string; name:string; place:string; x:number; y:number;
  kind:'npc'|'merchant'|'hostile'|'invasion'|'sign'|'reference';
};
export function atlasSheet(id:string) {
  const source=regionFrame(id);
  const locations:Building[]=(sites as Record<string,Building[]>)[id] ?? [];
  const characters=(encounters as Record<string,NpcLocation[]>)[id] ?? [];
  if (!source) return {frame:undefined, buildings:[], npcs:[], width:1, height:1, left:0, top:0, inset:undefined};

  // The original Limgrave and Liurnia sheets stop just short of several landmarks.
  // Extend the terrain there, keeping the old image, routes and pins in their calibrated frame.
  const [left,top,right,bottom]=source.box;
  const box:Box=[...source.box];
  // Fit both layers even when disabled so toggling never moves the terrain.
  for (const {x,y} of [...locations,...characters]) {
    if (x<left) box[0]=Math.min(box[0],x-2);
    if (y<top) box[1]=Math.min(box[1],y-2);
    if (x>right) box[2]=Math.max(box[2],x+2);
    if (y>bottom) box[3]=Math.max(box[3],y+2);
  }
  const w=box[2]-box[0], h=box[3]-box[1];
  const width=(right-left)/w, height=(bottom-top)/h;
  const x0=(left-box[0])/w, y0=(top-box[1])/h;
  const inset={left:100*x0+'%',top:100*y0+'%',width:100*width+'%',height:100*height+'%'};
  const project=<T extends {x:number;y:number}>(site:T)=>({...site,
    x:100*(site.x-box[0])/w, y:100*(site.y-box[1])/h
  });
  return {frame:{layer:source.layer,box},buildings:locations.map(project),npcs:characters.map(project),
    width,height,left:x0,top:y0,inset};
}
export function tileFile(layer:Layer,z:TileLevel,x:number,y:number){
  return 'assets/journal-map/'+layer+'/'+(z===5?'':'z'+z+'/')+x+'-'+y+'.webp';
}
export function densityShift(dpr:number){return dpr>2?2:dpr>1.05?1:0;}
type Size={width:number;height:number};
export function nearbyGraces<T extends {x:number;y:number}>(points:T[],plane:Size):T[][]{
  const groups:T[][]=[];
  for(const point of points){
    const group=groups.find(([p])=>Math.hypot((p.x-point.x)*plane.width/100,(p.y-point.y)*plane.height/100)<12);
    if(group)group.push(point);else groups.push([point]);
  }
  return groups;
}
type Tile={x:number;y:number;left:number;top:number;width:number;height:number};
export function atlasTiles(frame:Frame,plane:Size,stage:Size,pan:{x:number;y:number},dpr:number){
  const [l,t,r,b]=frame.box,w=r-l,h=b-t;
  const density=Math.max(plane.width/w,plane.height/h)*dpr;
  const level=Math.max(4,Math.min(6,Math.ceil(Math.log2(Math.max(1,density))))) as TileLevel;
  const n=2**(level-2),span=256/n;
  // The plane stays centred in the stage. Request only the visible piece plus a narrow pan margin.
  const left=(plane.width-stage.width)/2-pan.x,top=(plane.height-stage.height)/2-pan.y;
  const visible=(s:number,length:number,a:number,scale:number)=>a+Math.max(0,Math.min(length,s))/length*scale;
  const x0=Math.max(0,Math.floor(visible(left-24,plane.width,l,w)/span));
  const y0=Math.max(0,Math.floor(visible(top-24,plane.height,t,h)/span));
  const x1=Math.min(n,Math.ceil(visible(left+stage.width+24,plane.width,l,w)/span));
  const y1=Math.min(n,Math.ceil(visible(top+stage.height+24,plane.height,t,h)/span));
  const tiles:Tile[]=[];
  if(left<plane.width+24 && top<plane.height+24 && left+stage.width> -24 && top+stage.height> -24)
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)tiles.push({x,y,left:(x*span-l)/w*100,top:(y*span-t)/h*100,width:span/w*100,height:span/h*100});
  return {level,tiles};
}
