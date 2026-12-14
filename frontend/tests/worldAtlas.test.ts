import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {analyzeSave,loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {layers,type MapIndex} from '../src/journalMapModel.ts';
import {areaClusters,worldPins,clusters,searchWorld,fullBounds} from '../src/worldAtlasModel.ts';

const root=join(import.meta.dirname,'../..');
const [kb,raw]=await Promise.all([loadKnowledgeBase(join(root,'data')),readFile(join(root,'assets/journal-map/index.json'),'utf8')]);
const db=JSON.parse(raw) as MapIndex;
const atlas=analyzeSave(kb,{sourceKind:'static_fallback',fileName:'',filePath:null,fileType:'none',isSeamlessCoop:false,modifiedAt:null,sessionId:null,parserConfidence:'none',parserNotes:[]});
const catalog=kb.journal!;
const pins=worldPins(db,atlas.regions,catalog,atlas.journal,false);

test('the world atlas contains every regional boss and grace, and all spatial journal graces',async()=>{
  assert.equal(new Set(pins.map(p=>p.key)).size,pins.length);
  assert.deepEqual(pins.flatMap(p=>p.boss?[p.boss.id]:[]).sort(),atlas.regions.flatMap(r=>r.bosses.map(b=>b.id)).sort());
  for(const r of atlas.regions){
    for(const g of r.graces)assert.ok(pins.some(p=>p.entry?.id==='g-'+g.eventFlagId),g.name);
  }
  const graces=new Set(pins.filter(p=>p.kind==='grace').map(p=>p.entry?.id));
  assert.deepEqual(catalog.entries.filter(e=>e.kind==='grace'&&!graces.has(e.id)).map(e=>e.id),['g-71190']);
  assert.deepEqual(pins.filter(p=>p.reference).map(p=>p.entry?.id).sort(),['g-71125','g-73900']);
  const icons=new Set<string>();
  for(const p of pins){
    assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.layer in layers,p.key);
    assert.ok(p.area,p.key);
    assert.equal(p.confirmed,undefined,'No character loaded');
    if(p.icon)icons.add(p.icon);
  }
  for(const icon of icons)assert.ok((await readFile(join(root,'assets/journal-map/buildings',icon+'.png'))).length);
});

test('four continuous planes keep distinct scenes, NPC encounters and boss identities',()=>{
  for(const [layer,counts] of Object.entries({
    overworld:[151,276,134,155],underground:[12,30,10,14],ashen:[3,11,4,1],dlc:[43,105,47,39],
  })){
    const group=pins.filter(p=>p.layer===layer);
    assert.deepEqual(['boss','grace','building','npc'].map(k=>group.filter(p=>p.kind===k).length),counts);
    const box=db.bounds[group[0].layer];
    assert.deepEqual(fullBounds(box,group),box);
    for(const list of [areaClusters(group),clusters(group,1,true),clusters(group,5,false),clusters(group,7,false)]){
      assert.deepEqual(list.flatMap(g=>g.pins.map(p=>p.key)).sort(),group.map(p=>p.key).sort());
    }
  }
  assert.deepEqual(searchWorld(pins,'梅琳娜').map(p=>p.kind),['npc','npc','npc']);
  assert.ok(searchWorld(pins,'Ranni').some(p=>p.kind==='grace'));
  assert.ok(searchWorld(pins,'菈妮').some(p=>p.layer==='underground'));
  const leyndell=searchWorld(pins,'神授桥').filter(p=>p.name==='神授桥'&&p.kind==='grace');
  assert.deepEqual(new Set(leyndell.map(p=>p.layer)),new Set(['overworld','ashen']));
  const trees=searchWorld(pins,'大树守卫').filter(p=>p.name==='大树守卫'&&p.layer==='dlc');
  assert.equal(new Set(trees.map(p=>p.y)).size,2);
  const groups=clusters(trees,1,true,trees[1].key);
  assert.equal(groups.length,2,'search selection remains clickable inside a dense cluster');
});

test('DLC bosses, both Leyndell phases and character progress do not overwrite each other',()=>{
  const journal={...atlas.journal,readable:true,states:{'b-2050470800':'flag','b-2050480860':'open','g-73500':'flag'}} as const;
  const result=worldPins(db,atlas.regions,catalog,journal,true);
  assert.equal(result.find(p=>p.entry?.id==='b-2050470800')?.confirmed,true);
  assert.equal(result.find(p=>p.entry?.id==='b-2050480860')?.confirmed,false);
  assert.deepEqual(result.filter(p=>p.entry?.id==='g-73500').map(p=>p.confirmed),[true,true]);
  assert.equal(result.find(p=>p.entry?.id==='g-71125')?.confirmed,undefined);
  assert.equal(result.find(p=>p.boss?.eventFlagId===11050800)?.layer,'ashen');
  assert.equal(result.find(p=>p.boss?.eventFlagId===11000850)?.layer,'overworld');
});
