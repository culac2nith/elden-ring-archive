import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { analyzeSave, loadKnowledgeBase } from '../src/analyzer.ts';
import { parseSave } from '../src/saveParser.ts';
import { eventFlagPosition } from '../src/eventFlagIndex.ts';
import { buildSyntheticSave } from './fixtures.ts';
import type { SaveSourceInfo } from '../../shared/contract.ts';
const kb=await loadKnowledgeBase(join(import.meta.dirname,'../../data'));
const cat=kb.journal!;
const rows=new Map(cat.entries.map(e=>[e.id,e]));
const source:SaveSourceInfo={sourceKind:'uploaded',fileName:'test.co2',filePath:null,fileType:'co2',isSeamlessCoop:true,modifiedAt:null,sessionId:'test',parserConfidence:'verified',parserNotes:[]};
const stats:[number,number,number,number,number,number,number,number]=[15,10,15,16,14,12,14,10];
const gem=0x80000000+10000, talisman=0x20000000+3070;
const sample=buildSyntheticSave([
  {slotIndex:0,name:'测试褪色者',stats,playtimeSeconds:500,bag:[1000108,0x40000000+0x00f00123],mounted:gem,chest:[talisman,0x40000000+207010],flags:[1043360800,42007000,22000800,1034509410],ng:1},
  {slotIndex:7,name:'测试褪色者',stats,playtimeSeconds:900,bag:[0x40000000+4200]},
]);
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('catalog has unique, fully located, bilingual entries in both editions, mapped flags and valid reward references',()=>{
  assert.equal(rows.size,cat.entries.length);
  const regions=new Set(cat.regions.map(r=>r.id)), ids=new Set(rows.keys());
  for(const part of ['base','dlc']){
    const kinds=new Set(cat.entries.filter(e=>e.part===part).map(e=>e.kind));
    assert.equal(kinds.size,15);
  }
  for(const e of rows.values()){
    assert.ok(e.name.trim()&&e.enName.trim()&&e.locations.length,e.id);
    assert.ok(/[\u3400-\u9fff]/.test(e.name),e.name);
    for(const l of e.locations)assert.ok(regions.has(l.region)&&l.place,e.id);
    for(const id of [...e.rewards??[],...e.bosses??[],...e.finalBosses??[],...e.discovery?[e.discovery]:[]])assert.ok(rows.has(id),e.id+' -> '+id);
    assert.equal(new Set(e.rewards).size,e.rewards?.length??0);
    assert.equal(new Set(e.bosses).size,e.bosses?.length??0);
    for(const f of e.flags??[])assert.ok(eventFlagPosition(f),e.id);
    for(const step of e.steps??[]){
      assert.ok(!ids.has(step.id)&&regions.has(step.region)&&step.place&&step.name,step.id);ids.add(step.id);
      for(const f of step.flags??[])assert.ok(eventFlagPosition(f),step.id);
    }
    if(e.kind==='quest')assert.ok(e.steps?.some(s=>s.terminal),e.id);
  }
  for(const [part,graces] of [['base',314],['dlc',105]])assert.equal(cat.entries.filter(e=>e.kind==='grace'&&e.part===part).length,graces);
  assert.equal(cat.entries.filter(e=>e.kind==='cookbook').length,104);
  assert.equal(cat.entries.filter(e=>e.kind==='sorcery').length,84);
  assert.equal(cat.entries.filter(e=>e.kind==='incantation').length,129);
  assert.equal(cat.entries.filter(e=>e.kind==='spirit').length,84);
});
test('all 30 legendary objectives refer to the correct category in the base collection',()=>{
  const a=analyzeSave(kb,source);
  assert.equal(a.achievements.length,42);
  const legend=a.achievements.filter(a=>a.category.startsWith('legendary_'));
  assert.deepEqual(legend.map(t=>t.allSteps.length),[9,6,7,8]);
  for(const g of legend)for(const step of g.allSteps){
    const e=rows.get(step.collectionId!)!;
    assert.ok(e&&e.part==='base');assert.ok(({legendary_weapons:['weapon'],legendary_ashes:['spirit'],legendary_spells:['sorcery','incantation'],legendary_talismans:['talisman']} as Record<string,string[]>)[g.category].includes(e.kind),step.id);
  }
  assert.deepEqual(a.journal.states,{});assert.equal(a.journal.profileKey,null);
});
test('read-only multi-slot CO2 layout decodes infused weapons, mounted ashes, storage, upgraded spirits and individual world flags',()=>{
  const hash=sha(sample), save=parseSave(sample);
  assert.equal(save.confidence,'verified');assert.equal(sha(sample),hash);
  const a=analyzeSave(kb,source,save,0),b=analyzeSave(kb,source,save,7);
  assert.equal(a.currentCharacter?.ngPlus,1);assert.notEqual(a.journal.profileKey,b.journal.profileKey);
  assert.equal(a.journal.states['i-1000000'],'held');assert.equal(a.journal.states['i-'+gem],'held');
  assert.equal(a.journal.states['i-'+talisman],'held');
  assert.equal(a.journal.states['i-'+(0x40000000+207000)],'held');
  assert.equal(a.journal.states['d-ruined-forge-lava-intake'],'flag');
  assert.equal(a.journal.states['b-22000800'],'flag');assert.equal(b.journal.states['b-22000800'],'open');
  assert.equal(a.journal.states['q-ranni-the-witch-2'],'flag');
  assert.equal(b.journal.states['i-1000000'],undefined);
  assert.equal(b.journal.states['i-'+(0x40000000+4200)],'held');
  assert.equal(a.journal.states['i-'+(0x40000000+4200)],undefined);
  assert.ok(a.achievements.find(c=>c.id==='legendary_talismans')?.allSteps.find(s=>s.id==='radagon_icon')?.obtained);
  assert.equal(rows.get('d-ruined-forge-lava-intake')?.part,'dlc');
  assert.equal(analyzeSave(kb,source,parseSave(sample),0).journal.profileKey,a.journal.profileKey);
});
test('unreadable inventory and event block leaves progress unknown, including DLC bosses',()=>{
  const save=parseSave(sample);save.characters[0].sectionsVerified=false;
  const data=analyzeSave(kb,source,save,0);
  assert.equal(data.journal.readable,false);assert.deepEqual(data.journal.states,{});
});

