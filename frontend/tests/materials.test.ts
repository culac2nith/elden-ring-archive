import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {loadKnowledgeBase,analyzeSave} from '../../backend/src/analyzer.ts';
import {parseSave} from '../../backend/src/saveParser.ts';
import {buildSyntheticSave} from '../../backend/tests/fixtures.ts';
import {eventFlagPosition} from '../../backend/src/eventFlagIndex.ts';
import {createJournalModel,manualKey,searchText} from '../src/journalModel.ts';
import {entriesForEdition,editionEntry,materialSearch,materialOrder,materialGrade} from '../src/materialModel.ts';
import {entryTarget,spatialResults,type MapIndex} from '../src/journalMapModel.ts';
import type {SaveSourceInfo} from '../../shared/contract.ts';
const root=join(import.meta.dirname,'../..');
const [kb,raw]=await Promise.all([loadKnowledgeBase(join(root,'data')),readFile(join(root,'assets/journal-map/index.json'),'utf8')]);
const db=JSON.parse(raw) as MapIndex,entries=kb.journal!.entries,source:SaveSourceInfo={sourceKind:'uploaded',fileName:'synthetic.co2',filePath:null,fileType:'co2',isSeamlessCoop:true,modifiedAt:null,sessionId:'material-test',parserConfidence:'verified',parserNotes:[]};
const materials=entries.filter(e=>e.kind==='material'),mat=(goods:number)=>materials.find(e=>e.item===0x40000000+goods)!;
const payload=analyzeSave(kb,source),staticModel=createJournalModel(kb.journal!,payload,new Set());
const stats:[number,number,number,number,number,number,number,number]=[15,15,15,15,15,15,15,15];
test('43 canonical goods preserve the four existing IDs and each edition offers 39 graded materials at actual local places',()=>{
  const allRoutes=new Set<string>();
  assert.equal(materials.length,43);
  for(const edition of ['base','dlc'] as const){
    const list=entriesForEdition(entries,edition);
    assert.equal(list.length,edition==='base'?2280:693);assert.equal(new Set(list.map(e=>e.id)).size,list.length);
    const rows=list.filter(e=>e.material).sort(materialOrder);
    assert.equal(rows.length,41);
    assert.equal(rows.filter(e=>e.material!.family===(edition==='base'?'flask':'blessing')).length,2);
    for(const family of ['smith','somber','grave','ghost']){
      const graded=rows.filter(e=>e.material!.family===family),n=family==='smith'?9:10;
      assert.deepEqual(graded.map(e=>e.material!.rank),Array.from({length:n},(_,i)=>i+1));
      for(const [i,e] of graded.entries()){
        const m=e.material!;
        assert.equal(materialGrade(e),i===n-1?'final':String(i+1));assert.equal(!!m.bellId,i<n-1);
        if(m.bellId)assert.ok(entries.find(b=>b.id===m.bellId&&b.enName.includes('Bell Bearing')));
        assert.ok(m.routes.length>0&&m.routes.every(r=>r.part===edition&&r.directions.length>=10));
      }
    }
    for(const e of rows){
      for(const r of e.material!.routes){
        assert.ok(!allRoutes.has(r.id),r.id);allRoutes.add(r.id);
        assert.equal(kb.journal!.regions.find(x=>x.id===r.region)?.part,edition);
        const refs=db.entries[r.id];assert.equal(refs.length,r.markers.length);
        for(const v of refs){assert.equal(v.r,r.region);assert.equal(db.points[v.p][0]==='dlc',edition==='dlc');}
        for(const f of r.flags??[])assert.ok(eventFlagPosition(f),String(f));
      }
      const pins=spatialResults(db,[entryTarget(e,staticModel)],'all').pins;
      assert.ok(pins.length>0);assert.ok(pins.every(p=>(p.layer==='dlc')===(edition==='dlc')));
    }
  }
  assert.equal(mat(10168).enName,'Somber Ancient Dragon Smithing Stone');
  assert.equal(mat(10200).enName,'Somber Smithing Stone [9]');
  assert.equal(mat(10919).enName,'Great Ghost Glovewort');
  assert.equal(editionEntry(mat(10010),'dlc'),undefined);
  assert.equal(editionEntry(mat(2010000),'base'),undefined);
  for(const query of ['锻造石4','Smithing Stone 4','【4】','盖尔坑道'])assert.ok(searchText(mat(10103).name+' '+mat(10103).material!.routes.map(r=>r.place).join(' ')+' '+materialSearch(mat(10103),'all'),query),query);
});
test('flask and blessing costs and the quantities at finite stops agree with their caps',()=>{
  const cost=(n:number)=>mat(n).material!.costs!.map(v=>v.amount);
  assert.deepEqual(cost(10010),[1,1,2,2,3,3,4,4,5,5]);assert.deepEqual(mat(10010).material!.costs!.map(c=>c.target),[5,6,7,8,9,10,11,12,13,14]);
  assert.deepEqual(cost(10020),Array(12).fill(1));
  assert.deepEqual(cost(2010000),[1,...Array(8).fill(2),...Array(11).fill(3)]);
  assert.deepEqual(cost(2010100),[1,1,1,2,2,3,3,3,4,5]);
  for(const [id,total] of [[10010,30],[10020,12],[2010000,50],[2010100,25]]){
    assert.equal(cost(id).reduce((a,b)=>a+b,0),total);
    const drops=mat(id).material!.routes.reduce((n,r)=>n+(r.quantity??1),0);
    assert.ok(id===10010?drops>=total:drops===total);
  }
});
test('stored stacks, a spent pickup, multi-pick sites, and other characters stay independent',()=>{
  const id=mat(10100).item!,frag=mat(2010000),church=mat(10020).material!.routes[0],chalice=frag.material!.routes.find(r=>r.quantity===5)!;
  const save=parseSave(buildSyntheticSave([
    {slotIndex:0,name:'材料甲',stats,playtimeSeconds:10,bag:[id,id,id],bagQuantities:[6,5,0],chest:[id,frag.item!],chestQuantities:[7,4],flags:[church.flags![0],...chalice.flags!.slice(0,2)]},
    {slotIndex:1,name:'材料乙',stats,playtimeSeconds:20,flags:[...chalice.flags!]},
  ]));
  const a=analyzeSave(kb,source,save,0),b=analyzeSave(kb,source,save,1);
  assert.deepEqual(a.journal.materialStock![mat(10100).id],{bag:11,chest:7});
  assert.deepEqual(a.journal.materialStock![frag.id],{bag:0,chest:4});
  assert.equal(a.journal.states[church.id],'flag');assert.equal(a.journal.materialStock![mat(10020).id],undefined);
  assert.equal(a.journal.materialRouteCounts![chalice.id],2);assert.equal(a.journal.states[chalice.id],undefined);
  assert.equal(b.journal.states[chalice.id],'flag');assert.equal(b.journal.states[church.id],undefined);assert.equal(b.journal.materialStock![mat(10100).id],undefined);
  const model=createJournalModel(kb.journal!,a,new Set());
  for(const edition of ['base','dlc'] as const){
    const e=editionEntry(mat(10100),edition)!;
    assert.equal(model.entry(e),'held');
    assert.ok(spatialResults(db,[entryTarget(e,model)],'all').pins.every(p=>p.target.status==='unknown'));
  }
  assert.notEqual(manualKey(chalice.id,0),manualKey(chalice.id,1));
  assert.equal(manualKey(frag.id,0),manualKey(frag.id,1));
});
