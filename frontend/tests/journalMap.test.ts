import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {analyzeSave,loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {createJournalModel} from '../src/journalModel.ts';
import {defaultLayer,entryTarget,layers,questTarget,regionBox,spatialResults,trophyTarget,type MapIndex} from '../src/journalMapModel.ts';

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
    for(let x=0;x<8;x++)for(let y=0;y<8;y++)assert.ok(files.has(x+'-'+y+'.webp'));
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
  assert.equal(spatialResults(db,[moon],'liurnia').located,0);
  const indoors=spatialResults(db,[entryTarget(item('Sacred Relic Sword'),model)],'all');
  assert.deepEqual(indoors.pins,[]);assert.equal(indoors.unplaced.length,1);
  const ranni=item('Ranni the Witch'),step=ranni.steps![0];
  const meeting=spatialResults(db,[questTarget(ranni,step,model)],step.region);
  assert.ok(meeting.pins.length);assert.ok(meeting.pins.every(p=>p.ref&&p.label==='艾雷教堂'));
  const underground=spatialResults(db,[entryTarget(ranni,model)],'ainsel');
  assert.equal(defaultLayer('base',underground.pins,underground.regions,db),'underground');
  assert.equal(defaultLayer('dlc',[],['rauh'],db),'dlc');
  assert.equal(regionBox(db,['roundtable'],'overworld'),undefined);
  assert.ok(regionBox(db,['leyndell'],'ashen'));
});
