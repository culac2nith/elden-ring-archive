import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createJournalModel,manualKey,searchText} from '../src/journalModel.ts';
import {analyzeSave,loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {buildSyntheticSave} from '../../backend/tests/fixtures.ts';
import {parseSave} from '../../backend/src/saveParser.ts';
const kb=await loadKnowledgeBase(join(import.meta.dirname,'../../data')),cat=kb.journal!;
const sample=parseSave(buildSyntheticSave([{slotIndex:0,name:'A',stats:[20,20,20,20,20,20,20,20],playtimeSeconds:30}]));
const source={sourceKind:'uploaded',fileName:'e.co2',filePath:null,fileType:'co2',isSeamlessCoop:true,modifiedAt:null,sessionId:null,parserConfidence:'verified',parserNotes:[]} as const;
const a=analyzeSave(kb,{...source,parserNotes:[]},sample,0);
test('manual item evidence completes one legendary achievement and is shared with the item catalogue',()=>{
 const g=a.achievements.find(a=>a.id==='legendary_armaments')!;
 const marks=new Set(g.allSteps.map(s=>manualKey(s.collectionId!,0)));
 const m=createJournalModel(cat,a,marks);
 assert.equal(m.achStates.get(g.id),'complete');assert.equal(m.achStates.get('elden_ring'),'unknown');
 assert.equal(m.entry(m.byId.get(g.allSteps[0].collectionId!)!),'manual');
 const local=g.allSteps.filter(s=>m.locations(g,s).some(l=>l.region==='leyndell'));
 assert.ok(local.some(s=>s.id==='bolt_of_gransax'));
 const absent=createJournalModel(cat,a,new Set());assert.equal(absent.entry(m.byId.get(g.allSteps[0].collectionId!)!),'unknown');
});
test('quest branches and dungeon final bosses can finish independently from other branches and loot',()=>{
 const q=cat.entries.find(e=>e.enName==='Millicent')!,ends=q.steps!.filter(s=>s.terminal);
 assert.equal(ends.length,2);
 const d=cat.entries.find(e=>e.kind==='dungeon'&&e.enName==='Stormveil Castle')!;
 const marks=new Set([manualKey(ends[0].id,0),manualKey(d.finalBosses![0],0)]);
 const m=createJournalModel(cat,a,marks);assert.equal(m.entry(q),'complete');assert.equal(m.entry(d),'complete');
 assert.equal(m.state(ends[1].id),'unknown');assert.ok(d.rewards!.some(id=>m.state(id)==='unknown'));
 const ng=createJournalModel(cat,{...a,currentCharacter:{...a.currentCharacter!,ngPlus:1}},marks);assert.equal(ng.entry(q),'unknown');
});
test('search handles Chinese names, apostrophes, full-width numerals and multi-term queries',()=>{
 assert.ok(searchText("Ranni’s Dark Moon 菈妮的暗月","Ranni's moon"));assert.ok(searchText('制作笔记【１】','笔记 1'));assert.ok(!searchText('黄金树大盾','古兰桑克斯'));
});

