import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {analyzeSave,loadKnowledgeBase} from '../src/analyzer.ts';
import {parseSave} from '../src/saveParser.ts';
import {buildSyntheticSave,type SynthSlotSpec} from './fixtures.ts';
import {endingProof,endings,endingIds} from '../../shared/endings.ts';
import type {SaveSourceInfo} from '../../shared/contract.ts';

const kb=await loadKnowledgeBase(join(import.meta.dirname,'../../data'));
const source:SaveSourceInfo={sourceKind:'uploaded',fileName:'fixture.co2',fileType:'co2',filePath:null,isSeamlessCoop:true,modifiedAt:null,sessionId:null,parserConfidence:'verified',parserNotes:[]};
const slot=(n:number,ng:number,flags:number[],bag:number[]=[]):SynthSlotSpec=>({slotIndex:n,name:'Test '+n,stats:[12,12,12,12,12,12,12,12],playtimeSeconds:100,ng,flags,bag});
const save=parseSave(buildSyntheticSave([
  slot(0,1,[51,1035420150,3751,1034509421]),slot(1,0,[50,120,9404,12019257,14000676]),
  slot(2,2,[52],[3090000,0x40000000+8159,0x40000000+8121]),slot(3,9,[57]),
  slot(4,0xffffffff,[55]),slot(5,0xffffffff,[57]),slot(6,2,[50,1035420150]),
  slot(7,0,[108]),slot(8,0,[320,35000800]),
]));
const report=(i:number)=>analyzeSave(kb,source,save,i);
const r='q-ranni-the-witch-';
test('reads the serialized journey counter after the full bloodstain, cross-checks the lap and preserves high journeys',()=>{
  assert.deepEqual(save.characters.map(c=>c.summary.ngPlus),[1,0,2,9,5,null,null,0,0]);
  assert.ok(save.characters[5].summary.journeySnapshot);assert.notEqual(save.characters[5].summary.journeySnapshot,save.characters[6].summary.journeySnapshot);
  assert.equal(report(6).journal.states[r+'7'],'flag');
});
test('the final flag or a watched ending paired with its unique cinematic family confirms each of the three endings',()=>{
  const read=(fs:number[])=>endingProof(f=>fs.includes(f));
  for(const id of endingIds){
    assert.deepEqual(read([endings[id].flag]),{[id]:'finalFlag'});
    for(const variant of endings[id].variants){
      assert.deepEqual(read([variant]),{});assert.deepEqual(read([120,variant]),{[id]:'cutscene'});
    }
  }
  assert.deepEqual(read([120,9404,9405]),{age_of_the_stars:'cutscene'});
  for(const flags of [[120],[120,9404,9406],[19001100,114,3751,6001],[9302,114,320]])assert.deepEqual(read(flags),{});
});
test('Ranni quest progress is per journey and character, and never implies a particular ending',()=>{
  const a=report(0),b=report(1),c=report(2),stars=(data:typeof a)=>data.achievements.find(t=>t.id==='age_of_the_stars')!;
  assert.equal(stars(a).unlocked,false);assert.deepEqual(stars(a).allSteps.map(s=>s.obtained),[true,false]);
  assert.equal(a.journal.states[r+'3'],'flag');assert.equal(a.journal.states[r+'7'],'flag');
  assert.equal(stars(b).endingEvidence,'cutscene');assert.deepEqual(stars(b).allSteps.map(s=>s.obtained),[true,true]);
  for(const i of [5,6,7])assert.equal(b.journal.states[r+i],'flag');
  assert.equal(b.journal.states[r+'1'],undefined); // the optional meeting was never recorded
  assert.ok(b.achievements.filter(t=>t.category==='ending'&&t.unlocked).length===1);
  assert.deepEqual(stars(c).allSteps.map(s=>s.obtained),[false,false]); // a tradeable, carried-over sword
  assert.equal(c.journal.states[r+'3'],'flag');assert.equal(c.journal.states[r+'6'],'flag');assert.equal(c.journal.states[r+'7'],undefined);
  for(const [idx,received] of [[7,true],[8,false]] as const){
    const flame=report(idx).achievements.find(a=>a.id==='lord_of_frenzied_flame')!;
    assert.equal(flame.unlocked,false);assert.equal(flame.allSteps[0].obtained,received);
  }
});
