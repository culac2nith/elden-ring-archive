import type {JournalCatalog, JournalEntry, JournalProgress} from '@shared/journal';
import {bearing,distinguishSites} from './atlasNames.ts';
import {entryCategory} from './atlasCategories.ts';
import type {Box, Layer, MapIndex} from './journalMapModel.ts';
import type {WorldPin} from './worldAtlasModel.ts';
import extra from '../../data/atlasExploration.json' with {type:'json'};
import structures from '../../data/atlasBuildings.json' with {type:'json'};
import expansions from '../../data/worldAtlas.json' with {type:'json'};

const planes:Record<string,Layer>={A:'overworld',B:'underground',C:'ashen',D:'dlc'};
type Extra=[number,number,string,string,string,string?];
const locations=extra as unknown as Record<string,Extra>;
const buildings=new Set([...Object.values(structures).flat(),...expansions.buildings].map(b=>b.id));

function progress(entry:JournalEntry,journal:JournalProgress,routeId?:string) {
  if(entry.kind==='material'&&!routeId)return undefined;
  const state=journal.states[routeId??entry.id];
  if(entry.kind==='dungeon'){
    const bosses=entry.finalBosses?.length?entry.finalBosses:entry.bosses;
    return bosses?.length&&bosses.every(id=>journal.states[id]==='flag')?'已通关':undefined;
  }
  // An item in the bag does not establish which of its several sources was visited.
  if(state==='held'&&entry.kind!=='material')return '已持有';
  if(state==='flag')return routeId?'此处已获取':'存档已确认';
  return undefined;
}

export function guidePins(db:MapIndex,catalog:JournalCatalog,journal:JournalProgress,hasSave:boolean){
  const byId=new Map(catalog.entries.map(e=>[e.id,e]));
  const areas=new Map(catalog.regions.map(r=>[r.id,r.name]));
  const paths=new Map(catalog.entries.flatMap(e=>(e.material?.routes??[]).flatMap(r=>
    r.markers.map(id=>[e.id+'/'+id,r] as const))));
  // Older catalogue hints can point at a grace on a different floor. Match
  // approximate place names to an actual grace on this map and in this region.
  const landmarks=new Map<string,{name:string;x:number;y:number}[]>();
  for(const entry of catalog.entries){
    if(entry.kind!=='grace')continue;
    for(const ref of db.entries[entry.id]??[]){
      if(ref.k!=='pin'||!db.points[ref.p])continue;
      const [layer,x,y]=db.points[ref.p],key=layer+'/'+ref.r;
      if(!landmarks.has(key))landmarks.set(key,[]);
      landmarks.get(key)!.push({name:entry.name,x,y});
    }
  }
  function nearby(layer:Layer,region:string,x:number,y:number){
    const candidates=landmarks.get(layer+'/'+region);
    if(!candidates?.length)return '';
    const dist=(p:{x:number;y:number})=>(x-p.x)**2+(y-p.y)**2;
    const g=candidates.reduce((a,b)=>dist(a)<dist(b)?a:b);
    return '「'+g.name+'」赐福'+bearing(x-g.x,y-g.y);
  }
  const pins=new Map<string,WorldPin>();
  const exact=new Set<string>();
  function add(marker:string,layer:Layer,x:number,y:number,region:string,entry?:JournalEntry,reference?:string,
    category=entry?entryCategory(entry):'',name=entry?.name??category,near?:string){
    if(!category||!name||!areas.has(region))return;
    if(entry?.kind==='dungeon'&&buildings.has(marker))return;
    const key=(entry?.id??category)+'/'+marker;
    const route=paths.get(key);
    if(route?.source==='legacy')return;
    if(route?.landmark)reference=route.place;
    const loc=entry?.locations.find(l=>l.region===region);
    const area=region==='leyndell'?(layer==='ashen'?'灰城罗德尔':'王城罗德尔'):areas.get(region)!;
    const specific=entry&&entry.kind!=='material'&&entry.locations.length===1&&loc?.place;
    const hint=entry&&(route?.place===area||near||!loc?.place||loc.place===area||loc.method?.includes('附近赐福'))?nearby(layer,region,x,y):'';
    const place=route?.source==='farm'?'可刷掉落 · '+route.place:
      (route?.place===area&&hint?hint:route?.place)??reference??(hint||specific||(near?'附近赐福 · '+near:loc?.place??''));
    const status=entry&&hasSave?progress(entry,journal,route?.id):undefined;
    pins.set(key,{key,kind:'guide',marker,layer,x,y,regionId:region,entry,name,english:entry?.enName,
      category,area,place,reference,status,note:route?.directions??(specific||!near?loc?.method:undefined)});
    if(entry&&!reference)exact.add(entry.id);
  }
  for(const [id,[x,y,region,near,type,title]] of Object.entries(locations)){
    const entry=byId.get(type);
    // The material catalogue reconciles current rewards, older pins and grouped gathering sites.
    if(entry?.material?.rank)continue;
    if(type.startsWith('i-')&&!entry)continue;
    const category=entry?entryCategory(entry):type;
    add(id,planes[id[0]],x,y,region,entry,undefined,category,
      entry?.name??(title?category+' · '+title:category),byId.get(near)?.name);
  }
  for(const entry of catalog.entries){
    if(!entryCategory(entry))continue;
    const refs=db.entries[entry.id]??[];
    for(const r of refs){
      const point=db.points[r.p];
      if(!point||r.k==='ref'||pins.has(entry.id+'/'+r.p))continue;
      add(r.p,point[0],point[1],point[2],r.r,entry);
    }
    if(exact.has(entry.id)&&!entry.material)continue;
    for(const r of refs){
      const point=db.points[r.p];
      if(!point||r.k!=='ref'||pins.has(entry.id+'/'+r.p))continue;
      add(r.p,point[0],point[1],point[2],r.r,entry,r.n);
    }
  }
  return distinguishSites([...pins.values()]);
}

const regionAliases:Record<string,string>={snowfield:'mountaintops',haligtree:'mountaintops',
  ainsel:'underground',siofra:'underground',deeproot:'underground',mohgwyn:'underground'};

/** Filter by region as well as the calibrated sheet: neighbouring frames overlap. */
export function regionalGuides(pins:WorldPin[],id:string,frame?:{box:Box;layer:Layer}){
  if(!frame)return [];
  const [l,t,r,b]=frame.box;
  return pins.filter(p=>(p.key.startsWith('custom:')||p.regionId&&(regionAliases[p.regionId]??p.regionId)===id)&&
    (p.layer===frame.layer||(p.layer==='ashen'&&id==='leyndell'))&&p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b)
    .map(p=>({...p,x:100*(p.x-l)/(r-l),y:100*(p.y-t)/(b-t)}));
}
