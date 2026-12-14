import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {analyzeSave,loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {createJournalModel} from '../src/journalModel.ts';
import {defaultLayer,entryTarget,layers,questTarget,regionBox,spatialResults,trophyTarget,type MapIndex} from '../src/journalMapModel.ts';
import {atlasSheet,atlasTiles,densityShift,nearbyGraces,regionFrame,tileFile} from '../src/mapTerrain.ts';
import {npcGroups,placeMapPins} from '../src/mapPinLayout.ts';
import npcData from '../../data/atlasNpcs.json' with {type:'json'};

const root=join(import.meta.dirname,'../..'),dir=join(root,'assets/journal-map');
const [kb,raw]=await Promise.all([loadKnowledgeBase(join(root,'data')),readFile(join(dir,'index.json'),'utf8')]);
const db=JSON.parse(raw) as MapIndex,cat=kb.journal!;
const atlas=analyzeSave(kb,{sourceKind:'static_fallback',fileName:'',filePath:null,fileType:'none',isSeamlessCoop:false,modifiedAt:null,sessionId:null,parserConfidence:'none',parserNotes:[]});
const model=createJournalModel(cat,atlas,new Set());

test('each map layer ships all of its offline tiles and each reference has real coordinates',async()=>{
  assert.equal(db.version,1);
  await Promise.all(Object.keys(layers).map(async layer=>{
    const files=new Set(await readdir(join(dir,layer)));
    assert.ok(files.has('overview.webp'));
    for(const z of [4,5,6] as const){
      const n=2**(z-2),list=z===5?files:new Set(await readdir(join(dir,layer,'z'+z)));
      for(let x=0;x<n;x++)for(let y=0;y<n;y++)assert.ok(list.has(x+'-'+y+'.webp'),[layer,z,x,y].join('/'));
    }
  }));
  for(const [layer,x,y] of Object.values(db.points)){
    assert.ok(layer in layers);assert.ok(Number.isFinite(x)&&x>=0&&x<=256);assert.ok(Number.isFinite(y)&&y>=0&&y<=256);
  }
  for(const list of [...Object.values(db.entries),...Object.values(db.places)])for(const r of list){
    assert.ok(db.points[r.p]);assert.ok(r.k==='pin'||r.k==='ref');assert.ok(r.n);assert.notEqual(r.r,'roundtable');
  }
});

test('all 30 legendary achievement items locate independently through the collection catalogue',()=>{
  const groups=atlas.achievements.filter(a=>a.category.startsWith('legendary_'));
  const items=groups.flatMap(a=>a.allSteps.map(s=>trophyTarget(a,s,model,atlas)));
  assert.equal(groups.length,4);assert.equal(items.length,30);
  for(const t of items){
    assert.ok(model.byId.has(t.keys[0].id),t.name);
    const shown=spatialResults(db,[t],'all');assert.equal(shown.located,1,t.name);
    assert.ok(shown.pins.every(p=>t.locations.some(l=>l.region===p.region)),t.name);
  }
});

test('acquisition points, nearby landmarks and independent scenes remain distinguishable',()=>{
  const item=(n:string)=>cat.entries.find(v=>v.enName===n)!;
  const moon=entryTarget(item('Moonveil'),model);
  assert.equal(moon.locations[0].place,'盖尔坑道');
  const {pins}=spatialResults(db,[moon],'caelid');assert.equal(pins.length,1);assert.equal(pins[0].ref,false);
  assert.equal(pins[0].grace,false);
  const church=spatialResults(db,[entryTarget(item('Church of Elleh'),model)],'all').pins;
  assert.equal(church.length,1);assert.equal(church[0].grace,true);assert.equal(church[0].ref,false);
  assert.equal(spatialResults(db,[moon],'liurnia').located,0);
  const indoors=spatialResults(db,[entryTarget(item('Sacred Relic Sword'),model)],'all');
  assert.deepEqual(indoors.pins,[]);assert.equal(indoors.unplaced.length,1);
  const ranni=item('Ranni the Witch'),step=ranni.steps![0];
  const meeting=spatialResults(db,[questTarget(ranni,step,model)],step.region);
  assert.ok(meeting.pins.length);assert.ok(meeting.pins.every(p=>p.ref&&p.label==='艾雷教堂'));
  assert.ok(meeting.pins.some(p=>p.grace));assert.ok(meeting.pins.every(p=>p.target.kind!=='grace'));
  const underground=spatialResults(db,[entryTarget(ranni,model)],'ainsel');
  assert.equal(defaultLayer('base',underground.pins,underground.regions,db),'underground');
  assert.equal(defaultLayer('dlc',[],['rauh'],db),'dlc');
  assert.equal(regionBox(db,['roundtable'],'overworld'),undefined);
  assert.ok(regionBox(db,['leyndell'],'ashen'));
});

test('all regional atlas graces use their recorded position and game flag, including both capital phases',()=>{
  for(const region of atlas.regions){
    const frame=regionFrame(region.id)!;assert.ok(frame,region.id);
    const [l,t,r,b]=frame.box;
    for(const g of region.graces){
      const key='g-'+g.eventFlagId,e=model.byId.get(key)!;assert.equal(e?.kind,'grace',g.id);
      const layer=g.id.startsWith('grace_leyndell_ashen_')?'ashen':frame.layer;
      assert.ok(db.entries[key]?.filter(v=>v.k==='pin').map(v=>db.points[v.p]).some(([m,x,y,kind])=>{
        return m===layer&&kind==='grace'&&Math.abs(l+(r-l)*g.x/100-x)<.001&&Math.abs(t+(b-t)*g.y/100-y)<.001;
      }),g.id);
    }
  }
  const graces=atlas.regions.flatMap(r=>r.graces);
  assert.equal(graces.find(g=>g.enName==="Warmaster's Shack")?.eventFlagId,76118);
  assert.equal(graces.find(g=>g.enName==='Impassable Greatbridge')?.eventFlagId,76417);
});

test('building markers and existing routes share a frame, including towers beyond the old crop',async()=>{
  const icons=new Set<string>(), ids=new Set<string>();
  for (const region of atlas.regions) {
    const sheet=atlasSheet(region.id);
    assert.ok(sheet.frame && sheet.buildings.length,region.id);
    const [l,t,r,b]=sheet.frame.box;
    const [left,top,right,bottom]=regionFrame(region.id)!.box;
    assert.ok(Math.abs(l+sheet.left*(r-l)-left)<.0001 && Math.abs(sheet.width*(r-l)-(right-left))<.0001);
    assert.ok(Math.abs(t+sheet.top*(b-t)-top)<.0001 && Math.abs(sheet.height*(b-t)-(bottom-top))<.0001);
    for (const point of sheet.buildings) {
      assert.ok(!ids.has(point.id) && point.name && point.x>=0 && point.x<=100 && point.y>=0 && point.y<=100,point.id);
      ids.add(point.id);
      icons.add(point.icon+'.png');
      const ref=db.points[point.id];
      if (ref) {
        assert.equal(ref[0],sheet.frame.layer);
        assert.ok(Math.abs(l+(r-l)*point.x/100-ref[1])<.001 && Math.abs(t+(b-t)*point.y/100-ref[2])<.001,point.name);
      }
    }
  }
  assert.equal(ids.size,144);
  assert.equal(icons.size,46);
  assert.deepEqual(icons,new Set(await readdir(join(dir,'buildings'))));
  for (const file of icons) {
    const image=await readFile(join(dir,'buildings',file));
    assert.equal(image.toString('ascii',1,4),'PNG',file);
    assert.ok(image.readUInt32BE(16)>=100 && image.readUInt32BE(20)>=100 && image[25]===6,file);
  }
});

test('atlas NPCs keep their own encounters, correct layers and original world positions',()=>{
  const ids=new Set<string>();
  for(const r of atlas.regions) {
    const locations=npcData[r.id as keyof typeof npcData];
    const {frame,npcs}=atlasSheet(r.id);
    assert.ok(frame&&npcs.length,r.id);
    const [l,t,right,bottom]=frame.box;
    assert.equal(npcs.length,locations.length);
    for(const point of npcs) {
      assert.ok(!ids.has(point.id)&&point.name&&point.place,point.id);
      ids.add(point.id);
      assert.equal(point.id.startsWith('B'),frame.layer==='underground',point.id);
      if(point.id.startsWith('C'))assert.equal(r.id,'leyndell');
      assert.ok(point.x>=0&&point.x<=100&&point.y>=0&&point.y<=100,point.id);
      const source=locations.find(p=>p.id===point.id)!;
      const x=l+(right-l)*point.x/100,y=t+(bottom-t)*point.y/100;
      assert.ok(Math.abs(source.x-x)<.001 && Math.abs(source.y-y)<.001);
      const marker=db.points[point.id];
      if(marker)assert.ok(Math.abs(marker[1]-x)<.001 && Math.abs(marker[2]-y)<.001,point.id);
    }
    for(const plane of [{width:265,height:190},{width:1400,height:820}]){
      const grouped=npcGroups(npcs,plane,plane.width<500);
      assert.deepEqual(grouped.flatMap(g=>g.members.map(m=>m.id)).sort(),npcs.map(n=>n.id).sort());
      assert.ok(grouped.every(g=>g.members.length<=4));
    }
  }
  assert.equal(ids.size,170);
  assert.equal(atlasSheet('unknown').npcs.length,0);
  assert.deepEqual(atlasSheet('liurnia').npcs.filter(n=>n.name==='菈妮').map(n=>n.id),['A8826','A8843']);
  assert.equal(atlasSheet('limgrave_north').npcs.find(n=>n.id==='A403')?.kind,'reference');
});

test('nearby NPCs group and separate with zoom, and leader lines preserve the actual location',()=>{
  const points=atlasSheet('limgrave_north').npcs.filter(n=>['A4','A465'].includes(n.id));
  assert.equal(npcGroups(points,{width:300,height:200},true).length,1);
  assert.equal(npcGroups(points,{width:1500,height:1000},false).length,2);
  const [pin]=placeMapPins([{x:50,y:50}],[{x:100,y:100,radius:16}],{width:200,height:200},false,24);
  assert.ok(Math.hypot(pin.dx,pin.dy)>16);
  assert.equal(pin.x+pin.dx,100);
  assert.equal(pin.y+pin.dy,100);
});

test('native terrain follows screen density, zoom and viewport; overlapping graces separate when zoomed',()=>{
  const f=regionFrame('caelid')!,p={width:800,height:460},s={width:560,height:320},origin={x:0,y:0};
  const at=atlasTiles(f,p,s,origin,1),hi=atlasTiles(f,p,s,origin,2);
  assert.ok(hi.level>at.level);
  const close=atlasTiles(f,{width:2400,height:1380},s,origin,2);
  assert.equal(close.level,6);assert.ok(close.tiles.length>0&&close.tiles.length<16);
  assert.deepEqual(atlasTiles(f,p,s,{x:3000,y:0},1).tiles,[]);
  assert.ok(close.tiles.every(v=>v.x>=0&&v.x<16&&v.y>=0&&v.y<16));
  assert.deepEqual([1,2,3].map(densityShift),[0,1,2]);
  assert.ok(tileFile('ashen',5,3,4).endsWith('/ashen/3-4.webp'));
  assert.ok(tileFile('ashen',6,8,7).endsWith('/ashen/z6/8-7.webp'));
  const pair=[{x:20,y:25},{x:21,y:25}];
  assert.equal(nearbyGraces(pair,p).length,1);assert.equal(nearbyGraces(pair,{width:2000,height:800}).length,2);
});
