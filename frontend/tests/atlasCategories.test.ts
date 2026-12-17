import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {analyzeSave,loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {layers,type MapIndex} from '../src/journalMapModel.ts';
import {worldPins,searchWorld} from '../src/worldAtlasModel.ts';

import {pinCaption,pinInfo} from '../src/atlasNames.ts';
import {createAtlasRoutes} from '../src/atlasRoute.ts';
import {decodePassages,indoors,planTrail,type PassageGrid} from '../src/terrainPath.ts';
import {guidePins,regionalGuides} from '../src/atlasGuide.ts';
import {categoryGroups,categoryNames,entryCategory} from '../src/atlasCategories.ts';
import {atlasSheet} from '../src/mapTerrain.ts';

const root=join(import.meta.dirname,'../..');
const [kb,raw]=await Promise.all([loadKnowledgeBase(join(root,'data')),readFile(join(root,'assets/journal-map/index.json'),'utf8')]);
const db=JSON.parse(raw) as MapIndex;
const atlas=analyzeSave(kb,{sourceKind:'static_fallback',fileName:'',filePath:null,fileType:'none',isSeamlessCoop:false,modifiedAt:null,sessionId:null,parserConfidence:'none',parserNotes:[]});
const catalog=kb.journal!;
const pins=worldPins(db,atlas.regions,catalog,atlas.journal,false);

const guides=guidePins(db,catalog,atlas.journal,false);
const all=[...pins,...guides];
const standard=all.filter(p=>p.kind!=='guide'||!p.reference);

test('the atlas has one filter per category and one key per marker record',()=>{
  assert.equal(Object.keys(categoryGroups).length,11);
  assert.equal(categoryNames.length,132);
  assert.equal(categoryNames.length,new Set(categoryNames).size);
  assert.deepEqual(new Set(standard.map(p=>p.category)),new Set(categoryNames));
  assert.equal(standard.length,8017);
  assert.equal(all.length,9099);
  assert.equal(new Set(all.map(p=>p.key)).size,all.length);
  for(const p of all){
    assert.ok(p.name&&p.area&&p.layer in layers&&categoryNames.includes(p.category),p.key);
    assert.ok(p.x>0&&p.x<256&&p.y>0&&p.y<256,p.key);
    if(p.reference)assert.ok(p.reference.trim());
  }
  for(const e of catalog.entries){
    if(!['grace','quest','boss'].includes(e.kind))assert.ok(categoryNames.includes(entryCategory(e)),e.id);
  }
  const structures=new Set(pins.filter(p=>p.kind==='building').map(p=>p.marker));
  assert.ok(!guides.some(p=>p.entry?.kind==='dungeon'&&structures.has(p.marker)));
});

test('every directory row identifies an individual site, including same-name drops',()=>{
  const labels=new Set<string>();
  for(const p of all){
    const label=[p.layer,p.category,p.name,pinInfo(p)].join('|');
    assert.ok(!labels.has(label),label);
    labels.add(label);
    assert.notEqual(pinCaption(p),p.category,p.key);
    if(p.kind==='guide'&&!p.entry)assert.ok(p.name.includes(' · '),p.key);
    if(p.name===p.category)assert.ok(p.place&&p.place!==p.area,p.key);
  }
  assert.equal(searchWorld(all,'诺克史黛拉之月')[0].place.includes('雷亚卢卡利亚'),false);
  assert.equal(searchWorld(all,'刀')[0].name.includes('刀'),true);
  assert.equal(searchWorld(all,'Moonveil')[0].name,'名刀月隐');
  assert.equal(guides.find(p=>p.marker==='D659211')?.name,'追忆复制石棺 · 利亚指头遗迹');
});

test('routes use the same map layer, real graces and recorded boss paths',()=>{
  const resolve=createAtlasRoutes(all,atlas.regions);
  for(const p of all){
    const r=resolve(p.key);
    assert.ok(r,p.key);
    assert.equal(r.start.kind,'grace');
    assert.equal(r.start.layer,p.layer,p.key);
    assert.equal(r.start.reference,undefined);
    assert.notEqual(r.start.key,p.key);
    if(p.boss)assert.deepEqual(r.steps,p.boss.activeRoute.steps);
    else if(p.regionId!=='underground')assert.equal(r.start.regionId,p.regionId,p.key);
  }
  assert.equal(resolve('npc/A4')?.start.name,'艾雷教堂');
  assert.equal(resolve('npc/A8847')?.start.regionId,'haligtree');
  assert.equal(resolve('npc/A3361')?.start.name,'排水通道');
  const sword=resolve('i-9060000/A2909')!;
  assert.equal(sword.start.name,'盖尔坑道');
  assert.equal(sword.direction,'西南侧');
  assert.equal(sword.nearbyBoss,'熔岩土龙');
  assert.match(sword.steps!.join(''),/盖尔坑道/);
  assert.equal(resolve('missing'),undefined);
});

test('a projected regional point resolves by key, with optional lit origin and personal markers',()=>{
  const frame=atlasSheet('caelid').frame!;
  const regional=regionalGuides(guides,'caelid',frame);
  const moonveil=regional.find(p=>p.name==='名刀月隐')!;
  const save=all.map(p=>p.kind==='grace'?{...p,confirmed:p.entry?.id==='g-73257'}:p);
  const personal={...all.find(p=>p.key===moonveil.key)!,key:'custom:test',regionId:undefined};
  const resolve=createAtlasRoutes(save,atlas.regions,[personal]);
  const r=resolve(moonveil.key,false,frame)!;
  assert.notEqual(r.end.x,moonveil.x);
  assert.equal(r.start.name,'盖尔坑道');
  assert.equal(r.alternative?.name,'盖尔坑道（侧门口）');
  const lit=resolve(moonveil.key,true,frame)!;
  assert.equal(lit.start,r.alternative);
  assert.equal(lit.steps,undefined);
  assert.equal(lit.alternative,r.start);
  assert.equal(resolve(personal.key)?.start,r.start);
  assert.equal(resolve(moonveil.key,false,{...frame,box:[0,0,1,1]}),undefined);
});

test('all four terrain grids produce finite guidance without crossing marked barriers',async t=>{
  const resolve=createAtlasRoutes(all,atlas.regions);
  const counts:Record<string,number>={};
  const grids=new Map<string,PassageGrid>();
  for(const layer of Object.keys(layers)){
    const grid=decodePassages(await readFile(join(root,'frontend/src/art/routes',layer+'.bin')));
    grids.set(layer,grid);
  }
  for(const p of all){
    const {start,end}=resolve(p.key)!;
    const grid=grids.get(end.layer)!;
    const path=planTrail(grid,start,end,indoors(end.kind==='building'?'':end.place,start.name),undefined,end.boss?.id);
    counts[path.kind]=(counts[path.kind]??0)+1;
    assert.ok(path.points.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)),p.key);
    if(path.kind!=='direct'&&path.kind!=='detour')continue;
    const {left,top,width,scale,cells}=grid;
    const index=(x:number,y:number)=>Math.floor((y-top)*scale)*width+Math.floor((x-left)*scale);
    const a=index(start.x,start.y),b=index(end.x,end.y);
    for(let i=1;i<path.points.length;i++){
      const u=path.points[i-1],v=path.points[i];
      const n=Math.ceil(Math.hypot(u.x-v.x,u.y-v.y)*scale*5);
      for(let j=0;j<n;j++){
        const k=index(u.x+(v.x-u.x)*j/n,u.y+(v.y-u.y)*j/n);
        assert.ok(cells[k]<14||((k===a||k===b)&&cells[k]===14),p.key);
      }
    }
  }
  t.diagnostic(JSON.stringify(counts));
  assert.ok(counts.detour>0&&counts.direct>0&&counts.blocked>0);
});

test('categories respect equipment types, namesakes, levels and map layers',()=>{
  const count=(name:string)=>standard.filter(p=>p.category===name).length;
  assert.equal(categoryGroups.武器.length,38);
  assert.equal(count('传说护符'),8);
  assert.equal(count('传说骨灰'),6);
  assert.equal(count('地图碎片'),24);
  assert.equal(count('封印监牢'),10);
  assert.equal(count('监牢'),3);
  assert.equal(count('漫步灵庙'),7);
  assert.deepEqual(guides.filter(p=>p.marker==='D248603').map(p=>p.category),['祷告']);
  assert.equal(guides.find(p=>p.marker==='C7301')?.name,'红琥珀链坠＋２');
  assert.equal(guides.find(p=>p.marker==='D659386')?.regionId,'enirilim');
  assert.equal(guides.find(p=>p.marker==='D655592')?.category,'盾牌');
  assert.equal(searchWorld(all,'Moonveil')[0].name,'名刀月隐');
  assert.equal(searchWorld(all,'锻造石[1]')[0].name,'锻造石【１】');
  assert.equal(searchWorld(all,'名刀月隐')[0].place,'盖尔坑道');
  assert.ok(searchWorld(all,'格挡匕首')[0].reference);
  assert.ok(guides.find(p=>p.marker==='A3888')?.reference);
});

test('regional sheets only project in-range pins and never show DLC positions',()=>{
  for(const region of atlas.regions){
    const points=regionalGuides(guides,region.id,atlasSheet(region.id).frame);
    assert.ok(points.length>0,region.id);
    for(const p of points){
      assert.notEqual(p.layer,'dlc');
      assert.ok(p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100,p.key);
    }
  }
  assert.deepEqual(regionalGuides(guides,'missing'),[]);
});

test('holding a material is not proof of picking up every source',()=>{
  assert.ok(guides.every(p=>!p.status));
  const sword=searchWorld(all,'名刀月隐')[0];
  const stone=guides.find(p=>p.marker==='D655190')!;
  const journal={...atlas.journal,states:{[sword.entry!.id]:'held',[stone.entry!.id]:'held','mr-D655190':'flag'} as const};
  const tracked=guidePins(db,catalog,journal,true);
  assert.equal(tracked.find(p=>p.key===sword.key)?.status,'已持有');
  assert.equal(tracked.find(p=>p.key===stone.key)?.status,'此处已获取');
  assert.ok(tracked.some(p=>p.entry===stone.entry&&!p.status));
  assert.ok(guidePins(db,catalog,journal,false).every(p=>!p.status));
});
