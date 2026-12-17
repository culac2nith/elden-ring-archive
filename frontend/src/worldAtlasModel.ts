import type {BossEntry, RegionProgress} from '@shared/contract';
import type {JournalCatalog, JournalEntry, JournalProgress} from '@shared/journal';
import type {Box, Layer, MapIndex} from './journalMapModel.ts';
import {regionFrame, type NpcLocation} from './mapTerrain.ts';
import buildings from '../../data/atlasBuildings.json' with {type:'json'};
import characters from '../../data/atlasNpcs.json' with {type:'json'};
import extra from '../../data/worldAtlas.json' with {type:'json'};
import {distinguishSites} from './atlasNames.ts';
import {bossCategory,buildingCategory,npcCategory} from './atlasCategories.ts';

export const kinds={boss:'首领',grace:'赐福',building:'建筑',npc:'NPC'};
export type Kind=keyof typeof kinds;
export type LayerCounts=Record<Kind,number>;
export type Visibility=Record<Kind,boolean>;
export type WorldPin={
  key:string; kind:Kind|'guide'; category:string; name:string; area:string; place:string;
  regionId?:string; marker?:string; site?:string; note?:string; status?:string; starId?:string; starred?:boolean;
  layer:Layer; x:number; y:number; icon?:string; english?:string;
  reference?:string; confirmed?:boolean; boss?:BossEntry; entry?:JournalEntry;
};
type Point={x:number;y:number};
type Supplemental=Point & {id:string;layer?:Layer;reference?:string};
const overrides=extra.entries as Record<string,Supplemental>;
const planes:Record<string,Layer>={A:'overworld',B:'underground',C:'ashen',D:'dlc'};
const npcLabels:Record<NpcLocation['kind'],string>={
  npc:'',merchant:'商人',hostile:'敌对',invasion:'入侵',sign:'召唤记号',reference:'支线参考',
};

function positions(db:MapIndex,id:string) {
  const fixed=overrides[id];
  if(fixed)return [{...fixed,layer:fixed.layer??planes[fixed.id[0]]}];
  return (db.entries[id]??[]).flatMap(ref=>{
    const point=db.points[ref.p];
    if(ref.k!=='pin'||!point)return [];
    const [layer,x,y]=point;
    return [{id:ref.p,layer,x,y,reference:undefined}];
  });
}

// Use the original calibration, before the optional extra margins for NPCs and buildings.
// Match same-name bosses to a precise marker only when it agrees with the regional sheet.
function bossPosition(db:MapIndex,b:BossEntry){
  const frame=regionFrame(b.regionId);
  if(!frame)return;
  const [l,t,r,bottom]=frame.box;
  const x=l+(r-l)*b.x/100,y=t+(bottom-t)*b.y/100;
  const id='b-'+b.eventFlagId;
  if(overrides[id])return positions(db,id)[0];
  const distance=(p:Point)=>Math.hypot(x-p.x,y-p.y);
  return positions(db,id).filter(p=>p.layer===frame.layer&&distance(p)<3.5)
    .sort((a,b)=>distance(a)-distance(b))[0]??{layer:frame.layer,x,y};
}

function nearestArea(db:MapIndex,layer:Layer,point:Point) {
  let area='',best=Infinity;
  for(const [id,boxes] of Object.entries(db.regions)){
    const box=boxes[layer];
    if(!box)continue;
    const [l,t,r,b]=box;
    const score=Math.hypot((2*point.x-l-r)/(r-l),(2*point.y-t-b)/(b-t));
    if(score<best){area=id;best=score;}
  }
  return area;
}

export function worldPins(db:MapIndex,regions:RegionProgress[],catalog:JournalCatalog,journal:JournalProgress,hasSave:boolean) {
  const pins:WorldPin[]=[];
  const names=new Map(catalog.regions.map(r=>[r.id,r.name]));
  for(const region of regions){
    for(const boss of region.bosses){
      const pos=bossPosition(db,boss);
      if(!pos)continue;
      const area=names.get(region.id)??names.get(nearestArea(db,pos.layer,pos))??region.name;
      pins.push({key:boss.id,kind:'boss',category:bossCategory(boss),regionId:region.id,name:boss.name,english:boss.enName,area,
        layer:pos.layer,x:pos.x,y:pos.y,place:boss.subRegion,boss,confirmed:hasSave?boss.defeated:undefined});
    }
  }
  // The journal also covers non-route graces and Shadow of the Erdtree.
  // Shared sewer graces have one flag but a distinct position in each version of Leyndell.
  for(const entry of catalog.entries){
    const kind=entry.kind;
    if(kind!=='grace'&&!(kind==='boss'&&entry.part==='dlc'))continue;
    const state=journal.states[entry.id];
    const confirmed=hasSave?(state==='flag'?true:state==='open'?false:undefined):undefined;
    const loc=entry.locations[0];
    for(const p of positions(db,entry.id)){
      const area=names.get(loc.region)??'';
      pins.push({key:entry.id+'/'+p.id,kind,category:kind==='grace'?'赐福':'幽影之地首领',
        regionId:loc.region,name:entry.name,english:entry.enName,area,
        layer:p.layer,x:p.x,y:p.y,place:loc.place,reference:p.reference,entry,confirmed});
    }
  }
  function addSite(site:Point & {name:string;id:string;icon?:string;place?:string;kind?:string},region?:string){
    const layer=planes[site.id[0]];
    // The northern regional sheet also includes the disconnected Haligtree.
    // Do not send a visitor to Castle Sol to reach a Haligtree NPC.
    const tree=db.regions.haligtree?.[layer];
    if(region==='mountaintops'&&tree&&site.x>=tree[0]&&site.y>=tree[1]&&site.x<=tree[2]&&site.y<=tree[3])
      region='haligtree';
    const area=names.get(region??'')??names.get(nearestArea(db,layer,site))??'';
    const kind=site.icon?'building':'npc';
    const prefix=site.kind?npcLabels[site.kind as NpcLocation['kind']]:'';
    const place=[prefix,site.place].filter(Boolean).join(' · ');
    const category=site.icon?buildingCategory({name:site.name,icon:site.icon}):npcCategory(site.kind as NpcLocation['kind']);
    pins.push({key:kind+'/'+site.id,kind,category,marker:site.id,regionId:region,name:site.name,area,place,layer,x:site.x,y:site.y,icon:site.icon});
  }
  for(const groups of [buildings,characters]){
    for(const [region,sites] of Object.entries(groups))for(const site of sites)addSite(site,region);
  }
  for(const site of [...extra.buildings,...extra.npcs])addSite(site,site.region);
  for(const pin of pins){
    if(pin.area===names.get('leyndell'))pin.area=pin.layer==='ashen'?'灰城罗德尔':'王城罗德尔';
  }
  return distinguishSites(pins);
}

export function searchWorld(pins:WorldPin[],text:string){
  const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\s“”·「」【】\[\]]/g,'');
  const q=normalize(text);
  if(!q)return [];
  const score=(p:WorldPin)=>normalize(p.name)===q?0:normalize(p.name).includes(q)?1:2;
  return pins.filter(p=>normalize([p.name,p.english,p.area,p.place,p.site,p.category,p.kind==='guide'?'':kinds[p.kind]].join(' ')).includes(q))
    .sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name,'zh-CN'));
}

export type Cluster=Point & {pins:WorldPin[]};
export function areaClusters(pins:WorldPin[]){
  const groups=new Map<string,Cluster>();
  for(const pin of pins){
    // The northern snowfield and mountaintop markers share one regional sheet.
    const name=pin.area==='化圣雪原'||pin.area==='巨人山顶'?'巨人山顶与雪原':pin.area.replace('逐渐崩毁的','');
    const group=groups.get(name)??{pins:[],x:0,y:0};
    group.pins.push(pin);group.x+=pin.x;group.y+=pin.y;
    groups.set(name,group);
  }
  return [...groups].map(([name,g])=>({name,x:g.x/g.pins.length,y:g.y/g.pins.length,pins:g.pins}));
}

export function clusters(pins:WorldPin[],zoom:number,overview:boolean,selected?:string){
  // World-space distances avoid rearranging clusters when the viewport pans.
  const gap=(overview?68:zoom<4?49:zoom<6?37:30)/2**zoom;
  const groups:Cluster[]=[];
  const focus=pins.find(p=>p.key===selected);
  for(const pin of pins){
    if(pin===focus)continue;
    let nearest:Cluster|undefined,dist=gap;
    for(const g of groups){
      const d=Math.hypot(g.x-pin.x,g.y-pin.y);
      if(d<dist){dist=d;nearest=g;}
    }
    if(!nearest){groups.push({x:pin.x,y:pin.y,pins:[pin]});continue;}
    nearest.pins.push(pin);
    nearest.x+=(pin.x-nearest.x)/nearest.pins.length;
    nearest.y+=(pin.y-nearest.y)/nearest.pins.length;
  }
  if(focus)groups.push({x:focus.x,y:focus.y,pins:[focus]});
  return groups;
}

// Always frame outlying landmarks as well as the map's nominal playable bounds.
export function fullBounds(box:Box,pins:WorldPin[]):Box{
  const result:Box=[...box];
  for(const p of pins){
    result[0]=Math.min(result[0],p.x);result[1]=Math.min(result[1],p.y);
    result[2]=Math.max(result[2],p.x);result[3]=Math.max(result[3],p.y);
  }
  return result;
}
