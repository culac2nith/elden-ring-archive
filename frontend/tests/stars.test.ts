import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {analyzeSave,loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {type MapIndex} from '../src/journalMapModel.ts';
import {worldPins} from '../src/worldAtlasModel.ts';

import {guidePins,regionalGuides} from '../src/atlasGuide.ts';
import {atlasSheet} from '../src/mapTerrain.ts';
import {starId,trophyStar,stepStar,bossStar,buildStars,linkAtlas,parseStars,type StarRecord} from '../src/starModel.ts';

const root=join(import.meta.dirname,'../..');
const [kb,raw]=await Promise.all([loadKnowledgeBase(join(root,'data')),readFile(join(root,'assets/journal-map/index.json'),'utf8')]);
const db=JSON.parse(raw) as MapIndex;
const atlas=analyzeSave(kb,{sourceKind:'static_fallback',fileName:'',filePath:null,fileType:'none',isSeamlessCoop:false,modifiedAt:null,sessionId:null,parserConfidence:'none',parserNotes:[]});
const catalog=kb.journal!;
const pins=worldPins(db,atlas.regions,catalog,atlas.journal,false);

const all=linkAtlas([...pins,...guidePins(db,catalog,atlas.journal,false)],db,catalog);
const resolve=(records:StarRecord[])=>buildStars(records,atlas,catalog,db,all);

test('all route bosses share the correct unique collection identity, including the last step of Fortissax',()=>{
  const bosses=atlas.regions.flatMap(r=>r.bosses);
  const ids=bosses.map(bossStar);
  assert.equal(new Set(ids).size,bosses.length);
  for(const id of ids)assert.ok(catalog.entries.some(e=>e.id===id&&e.kind==='boss'),id);
  const achievements=atlas.achievements.filter(a=>a.category==='boss');
  assert.equal(achievements.length,30);
  for(const a of achievements){
    const row=resolve([{id:trophyStar(a)}]).rows[0];
    assert.equal(row.trophy?.id,a.id);
    assert.equal(row.item?.id,a.allSteps.at(-1)?.collectionId);
    assert.equal(row.locations[0]?.boss?.id,a.primaryBossId,a.id);
  }
  const dragon=achievements.find(a=>a.id==='lichdragon_fortissax')!;
  assert.equal(trophyStar(dragon),'b-12030850');
  assert.notEqual(stepStar(dragon,dragon.allSteps[0]),trophyStar(dragon));
});

test('a legendary set has its own star and shares points with its individual items',()=>{
  for(const a of atlas.achievements.filter(a=>a.category.startsWith('legendary_'))){
    const id=trophyStar(a);
    const stars=resolve([{id},...a.allSteps.map(s=>({id:stepStar(a,s)}))]);
    assert.equal(stars.rows.length,1+a.allSteps.length);
    assert.equal(stars.points.length,a.allSteps.length);
    for(const s of a.allSteps){
      assert.notEqual(stepStar(a,s),id);
      assert.ok(stars.points.some(p=>starId(p)===s.collectionId));
      assert.equal(stars.rows.find(r=>r.record.id===s.collectionId)?.related?.id,a.id);
    }
  }
});

test('keep multi-location selections, quest aliases, and distinct same-name graces and buildings',()=>{
  const npc=all.find(p=>p.key==='npc/A8843')!;
  assert.equal(starId(npc),'q-ranni-the-witch');
  const r=resolve([{id:starId(npc),preferred:npc.key}]).rows[0];
  assert.equal(r.locations[0].key,npc.key);
  assert.ok(r.locations.some(p=>p.key==='npc/A465'));
  assert.notEqual(starId(all.find(p=>p.key==='building/A39')!),starId(all.find(p=>p.key==='g-76100/A355')!));
  assert.ok(all.filter(p=>p.kind==='building'&&p.name==='史东薇尔城').some(p=>p.starId?.startsWith('d-')));
  const star=resolve([{id:'achievement:age_of_the_stars'}]);
  assert.deepEqual(star.points.map(p=>p.layer),['overworld','ashen']);
  assert.ok(star.points.every(p=>!!p.reference));
  assert.equal(resolve([{id:'achievement:roundtable_hold'}]).points.length,0);
});

test('reject invalid local coordinates and reproject custom stars on the same plane only',()=>{
  const frame=atlasSheet('limgrave_north').frame!;
  const [l,t,r,b]=frame.box;
  const point={x:(l+r)/2,y:(t+b)/2,layer:frame.layer,name:'入口',note:'这里再来'};
  const records=parseStars(JSON.stringify([null,{id:'custom:1',point},{id:'custom:1',point},
    {id:'custom:2',point:{...point,x:300}},{id:'custom:3',point:{...point,layer:'__proto__'}}]));
  assert.equal(records.length,1);
  const stars=resolve(records);
  const p=regionalGuides(stars.points,'limgrave_north',frame)[0];
  assert.ok(Math.abs(p.x-50)<.001&&Math.abs(p.y-50)<.001);
  assert.equal(p.note,point.note);
  assert.equal(regionalGuides(stars.points,'underground',atlasSheet('underground').frame).length,0);
});
