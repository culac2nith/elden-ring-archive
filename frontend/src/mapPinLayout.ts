import type {Building, NpcLocation} from './mapTerrain.ts';

type Point = {x:number; y:number};
type Size = {width:number; height:number};
type Obstacle = Point & {radius?:number};

export function placeBuildings(buildings:Building[], occupied:Point[], plane:Size, compact:boolean) {
  const size=compact ? 22 : Math.round(Math.min(46,Math.max(28,18+plane.width/37)));
  return placeMapPins(buildings,occupied,plane,compact,size);
}
export type BuildingLayout=ReturnType<typeof placeBuildings>;

// Group only neighbours that would cover each other at this zoom.
// Each member keeps its own original coordinates for individual lookup.
export function npcGroups(points:NpcLocation[],plane:Size,compact:boolean) {
  const groups:(Point & {members:NpcLocation[]})[]=[];
  for(const point of points){
    const group=groups.find(g=>g.members.length<4 &&
      Math.hypot((g.x-point.x)*plane.width/100,(g.y-point.y)*plane.height/100)<(compact?24:26));
    if(group)group.members.push(point);
    else groups.push({x:point.x,y:point.y,members:[point]});
  }
  return groups;
}

export function placeNpcs(locations:NpcLocation[],buildings:BuildingLayout,occupied:Point[],plane:Size,compact:boolean){
  const obstacles=[...occupied,...buildings.map(p=>({x:p.x,y:p.y,radius:p.size/2}))];
  return placeMapPins(npcGroups(locations,plane,compact),obstacles,plane,compact,compact?22:24);
}
export type NpcLayout=ReturnType<typeof placeNpcs>;

// Try the surveyed position first. If another pin covers it, find the nearest
// clear space for the artwork and keep a line back to the exact map position.
export function placeMapPins<T extends Point>(sites:T[], occupied:Obstacle[], plane:Size, compact:boolean, size:number) {
  const gap=size/2+(compact?10:13);
  const reserved=occupied.map(p=>({...p,radius:p.radius??(compact?10:13)}));
  return sites.map(site=>{
    const x=site.x*plane.width/100, y=site.y*plane.height/100;
    let best={x,y}, bestScore=Infinity;
    for (let radius=0; radius<=gap*3.6 && radius<bestScore; radius+=gap/3) {
      for (let i=0; i<(radius ? 24 : 1); i++) {
        const angle=i*Math.PI/12;
        const px=x+Math.sin(angle)*radius, py=y-Math.cos(angle)*radius;
        const edge=Math.min(px,py,plane.width-px,plane.height-py);
        if (edge<0) continue;
        let score=radius+Math.max(0,size*.4-edge);
        for (const p of reserved) {
          const dx=Math.abs(p.x-px),dy=Math.abs(p.y-py);
          const gapToPin=Math.max(dx,dy)-p.radius;
          if (gapToPin<1) {
            score=Infinity;
            break;
          }
          const overlap=size*.46+p.radius-Math.hypot(dx,dy);
          if (overlap>0) score+=overlap*overlap;
          if (score>=bestScore) break;
        }
        if (score<bestScore) {
          best={x:px,y:py};
          bestScore=score;
        }
      }
    }
    reserved.push({...best,radius:size/2});
    return {site, size, ...best, dx:x-best.x, dy:y-best.y};
  });
}
