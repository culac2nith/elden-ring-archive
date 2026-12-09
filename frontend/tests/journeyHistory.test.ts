import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {analyzeSave,loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {parseSave} from '../../backend/src/saveParser.ts';
import {buildSyntheticSave} from '../../backend/tests/fixtures.ts';
import type {SaveSourceInfo} from '../../shared/contract.ts';
import {applyJourneyHistory} from '../src/journeyHistory.ts';
import {canonicalMark,createJournalModel} from '../src/journalModel.ts';

const kb=await loadKnowledgeBase(join(import.meta.dirname,'../../data')),cat=kb.journal!;
const src:SaveSourceInfo={sourceKind:'uploaded',fileName:'fixture.co2',filePath:null,fileType:'co2',isSeamlessCoop:true,modifiedAt:null,sessionId:null,parserConfidence:'verified',parserNotes:[]};
function report(ng:number,withEnding:boolean,slotIndex=0){
  const data=buildSyntheticSave([{slotIndex,name:'Test',ng,stats:[20,20,20,20,20,20,20,20],playtimeSeconds:55,flags:withEnding?[120,9405]:[]}]);
  return analyzeSave(kb,src,parseSave(data),slotIndex);
}
const a=report(0,true),b=report(1,false),other=report(1,false,1),get=(x:typeof a)=>x.achievements.find(p=>p.id==='age_of_the_stars')!;
test('only verified endings cross imports; their source stays visible and current NPC steps do not carry over',()=>{
  const db=new Map<string,string>(),store={getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v);}};
  assert.equal(get(applyJourneyHistory(b,store)).unlocked,false);
  assert.equal(get(applyJourneyHistory(a,store)).endingEvidence,'cutscene');
  const restored=applyJourneyHistory(b,store),m=createJournalModel(cat,restored,new Set()),e=get(restored);
  assert.equal(m.achStates.get(e.id),'history');assert.equal(m.step(e,e.allSteps[1]),'history');assert.equal(m.step(e,e.allSteps[0]),'unknown');
  assert.equal(restored.metrics.achievementsUnlocked,b.metrics.achievementsUnlocked+1);
  assert.equal(restored.journal.ranniInOtherSave?.ngPlus,0);assert.equal(m.entry(m.byId.get('q-ranni-the-witch')!),'unknown');
  assert.equal(get(b).unlocked,false);assert.equal(get(applyJourneyHistory(other,store)).unlocked,false);
  assert.equal(get(applyJourneyHistory({...b,source:{...src,fileType:'sl2'}},store)).unlocked,false);
  db.clear();assert.equal(get(applyJourneyHistory(b,store)).unlocked,false);
});
test('manual confirmation of the final action and ending agree without completing the current quest',()=>{
  const e=get(b),old='as-'+e.id+'-'+e.allSteps[1].id;
  const m=createJournalModel(cat,b,new Set([canonicalMark(old)]));
  assert.equal(m.achStates.get(e.id),'manual');assert.equal(m.step(e,e.allSteps[1]),'manual');
  assert.equal(m.step(e,e.allSteps[0]),'unknown');assert.equal(m.entry(m.byId.get('q-ranni-the-witch')!),'unknown');
});
