import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {analyzeSave, loadKnowledgeBase} from '../../backend/src/analyzer.ts';
import {eventFlagPosition} from '../../backend/src/eventFlagIndex.ts';
import {journalProgress} from '../../backend/src/journalProgress.ts';
import {parseSave} from '../../backend/src/saveParser.ts';
import {buildSyntheticSave, type SynthSlotSpec} from '../../backend/tests/fixtures.ts';
import type {SaveSourceInfo} from '../../shared/contract.ts';
import {createJournalModel, manualKey} from '../src/journalModel.ts';

const kb = await loadKnowledgeBase(join(import.meta.dirname, '../../data'));
const catalog = kb.journal!;
const source:SaveSourceInfo = {sourceKind:'uploaded', fileName:'fixture.co2', filePath:null, fileType:'co2',
  isSeamlessCoop:true, modifiedAt:null, sessionId:null, parserConfidence:'verified', parserNotes:[]};
function slot(slotIndex:number, flags:number[], ng=0, bag:number[]=[]):SynthSlotSpec {
  return {slotIndex, name:'Quest '+slotIndex, stats:[15,15,15,15,15,15,15,15], playtimeSeconds:360, flags, ng, bag};
}
const save = parseSave(buildSyntheticSave([
  slot(0,[50,1042379204,104,105,110,111,1054539200]),
  slot(1,[51,108,112,1054539201,116],1),
  slot(2,[50,110,300,302,71190,108]),
  slot(3,[50,104,1052520800,76510]),
  slot(4,[50,111,112]),
  slot(5,[50,60801],0,[0x40000000+261005]),
  slot(6,[51,60801,130000],1,[0x40000000+261005]),
]));
const melina = catalog.entries.find(q=>q.id==='q-melina')!;
const report = (n:number) => analyzeSave(kb,source,save,n);
const models = save.characters.map((_,n)=>createJournalModel(catalog,report(n),new Set()));
const steps = (n:number) => melina.steps!.map(s=>models[n].state(s.id));

test('the four Melina steps distinguish both Forge routes, ambiguous world flags and early invitations',()=>{
  assert.deepEqual(steps(0),['flag','flag','flag','excluded']);
  assert.deepEqual(steps(1),['unknown','unknown','excluded','flag']);
  assert.deepEqual(steps(2),['unknown','flag','unknown','unknown']);
  assert.deepEqual(steps(3),Array(4).fill('unknown'));
  assert.deepEqual(steps(4),['unknown','unknown','conflict','conflict']);
  assert.equal(models[0].entry(melina),'complete');
  assert.equal(models[1].entry(melina),'complete');
  assert.equal(models[2].entry(melina),'unknown');
  assert.equal(models[4].entry(melina),'conflict');
  assert.equal(report(2).journal.erdtreeBurned,true);
  assert.equal(report(3).journal.erdtreeBurned,undefined);
  const circle = (n:number)=>report(n).achievements.find(a=>a.id==='roundtable_hold')!;
  for(const [n,visited] of [[0,true],[2,true],[3,false]] as const) {
    assert.equal(circle(n).unlocked,visited);
    assert.equal(circle(n).allSteps[0].obtained,visited);
  }
  const stale = createJournalModel(catalog,report(0),new Set([manualKey('q-melina-4',0)]));
  assert.equal(stale.state('q-melina-4'),'excluded');
  const reviewed = createJournalModel(catalog,report(4),new Set([manualKey('q-melina-3',0)]));
  assert.equal(reviewed.entry(melina),'complete');
});

function check(questId:string, flags:number[]) {
  const character = {...save.characters[3], hasFlag:(id:number)=>flags.includes(id)};
  const states = journalProgress(catalog,character).states;
  const quest = catalog.entries.find(e=>e.id===questId)!;
  return quest.steps!.map(s=>states[s.id]);
}
test('dialogue, reward and compound conditions do not credit different actions',()=>{
  const rya = 'q-rya-zorayas';
  assert.deepEqual(check(rya,[16009327]).slice(3),[undefined,undefined,undefined]);
  assert.deepEqual(check(rya,[16009327,16009335]).slice(3),['excluded','flag','excluded']);
  assert.deepEqual(check(rya,[16009337]).slice(3),['flag','excluded','excluded']);
  assert.deepEqual(check(rya,[3423,3429]).slice(3),[undefined,undefined,undefined]);
  assert.deepEqual(check(rya,[3423,3429,16009326]).slice(3),['excluded','excluded','flag']);
  assert.equal(check(rya,[3423,3429,16009326,16009327])[5],undefined);
  const rogier = 'q-sorcerer-rogier';
  assert.deepEqual(check(rogier,[11109528]),[undefined,'flag',undefined,undefined,undefined]);
  assert.equal(check(rogier,[400356])[4],undefined);
  assert.equal(check(rogier,[400356,400359])[4],'flag');
  assert.deepEqual(check('q-gurranq-beast-clergyman',[1051439203]),[undefined,undefined,undefined]);
  assert.deepEqual(check('q-gurranq-beast-clergyman',[400230]),['inferred',undefined,'flag']);
  assert.deepEqual(check('q-the-great-jar',[400470]),['inferred','inferred','flag']);
  assert.equal(check('q-ranni-the-witch',[3751])[0],undefined);
  assert.equal(check('q-boc-the-seamster',[1039409260,11109808,11109306])[3],'excluded');
});

test('Shadow Realm routes accept different encounter orders and distinguish the arena from its participants',()=>{
  const knight = 'q-fire-knight-queelign';
  assert.deepEqual(check(knight,[4876]),[undefined,undefined,undefined,undefined]);
  assert.deepEqual(check(knight,[4876,400696]),['inferred','flag',undefined,undefined]);
  assert.deepEqual(check(knight,[21009211]),['inferred','inferred','excluded','flag']);
  assert.equal(check('q-needle-knight-leda',[4447])[3],undefined);
  assert.equal(check('q-hornsent',[4368])[4],undefined);
  assert.equal(check('q-hornsent',[4368,21019222])[4],'flag');
  assert.equal(check('q-moore-and-the-forager-brood',[2045429264,2045429298])[4],'flag');
  for(const victory of [7625,20019256,4448]) {
    assert.equal(check('q-needle-knight-leda',[victory])[3],'flag');
    assert.equal(check('q-hornsent',[victory])[4],undefined);
    assert.equal(check('q-hornsent',[4370,victory])[4],'flag');
    assert.equal(check('q-moore-and-the-forager-brood',[4387,victory])[4],undefined);
    assert.equal(check('q-moore-and-the-forager-brood',[2045429264,4387,victory])[4],'flag');
  }
});

test('inherited gestures and upgraded puppets only identify first-journey exchanges',()=>{
  const id = 'q-finger-maiden-therolina';
  assert.deepEqual([1,2].map(i=>models[5].state(id+'-'+i)),['flag','flag']);
  assert.deepEqual([1,2].map(i=>models[6].state(id+'-'+i)),['untracked','untracked']);
  assert.equal(models[5].state('q-finger-reader-enia-2'),'untracked');
  assert.deepEqual(journalProgress(catalog,{...save.characters[0],sectionsVerified:false}).states,{});
});

test('every NPC step has readable evidence or an explicit manual explanation, with only backwards proof links',()=>{
  const quests = catalog.entries.filter(e=>e.kind==='quest');
  assert.equal(quests.filter(q=>q.part==='base').length,40);
  assert.equal(quests.filter(q=>q.part==='dlc').length,12);
  assert.equal(quests.flatMap(q=>q.steps!).length,218);
  for(const quest of quests) {
    const previous = new Set<string>();
    assert.ok(quest.steps!.some(s=>s.terminal),quest.id);
    for(const s of quest.steps!) {
      const flags = [...s.flags??[],...s.firstJourneyFlags??[],...s.flagGroups?.flat()??[]];
      assert.ok(flags.length || s.goods?.length || s.firstJourneySpirit || s.manualNote,s.id);
      for(const flag of [...flags,...s.unlessFlags??[]]) assert.ok(eventFlagPosition(flag),s.id+' '+flag);
      for(const ref of s.confirms??[]) assert.ok(previous.has(ref),s.id+' -> '+ref);
      assert.ok(!previous.has(s.id),s.id);
      previous.add(s.id);
    }
  }
});
