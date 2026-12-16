import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { analyzeSave, loadKnowledgeBase } from '../../backend/src/analyzer.ts';
import { bossGroups, bossSearch, type BossGroup } from '../src/bossGroups.ts';
import { bossStar, trophyStar } from '../src/starModel.ts';
import { searchText } from '../src/journalModel.ts';

const kb = await loadKnowledgeBase(join(import.meta.dirname,'../../data'));
const atlas = analyzeSave(kb,{sourceKind:'static_fallback',fileName:'',filePath:null,fileType:'none',
  isSeamlessCoop:false,modifiedAt:null,sessionId:null,parserConfidence:'none',parserNotes:[]});
const entries = kb.journal!.entries;
const groups = bossGroups(entries, atlas.regions);
const ids = (group:BossGroup)=>[...groups].filter(([,g])=>g===group).map(([id])=>id);

test('boss groups partition both editions without changing collection IDs',()=>{
  for (const part of ['base','dlc']) {
    const edition = entries.filter(e=>e.part===part);
    const subset = bossGroups(edition,atlas.regions);
    assert.deepEqual([...subset.keys()],edition.filter(e=>e.kind==='boss').map(e=>e.id));
    const totals:Record<string,number> = {};
    for(const [id,g] of subset){
      assert.equal(groups.get(id),g);
      totals[g]=(totals[g]??0)+1;
    }
    assert.deepEqual(totals,part==='base'?{shard:7,night:20,remembrance:8,dungeon:80,other:53}
      :{remembrance:10,dungeon:15,other:18});
  }
  assert.equal(groups.get('b-10000850'),'dungeon'); // Margit, not the final boss of Stormveil
});

test('Great Rune holders include Rennala, while similar encounters stay separate',()=>{
  const achievements=atlas.achievements.filter(a=>a.id.startsWith('shardbearer_')).map(trophyStar);
  assert.deepEqual(new Set(ids('shard')),new Set([...achievements,'b-14000800']));
  assert.equal(groups.get('b-1252380800'),'shard');
  assert.equal(groups.get('b-20010800'),'remembrance');
  assert.equal(groups.get('b-12050800'),'shard');
  assert.equal(groups.get('b-35000800'),'dungeon');
  assert.equal(groups.get('b-11000850'),'dungeon');
  assert.equal(groups.get('b-11050800'),'remembrance');
  assert.equal(groups.get('b-20000800'),'remembrance');
  assert.equal(groups.get('b-2046460800'),'other');
  const matches = (q:string)=>[...groups].filter(([id,g])=>searchText(bossSearch(g,id),q));
  assert.equal(matches('追忆').length,25);
  assert.equal(matches('黑夜限定BOSS').length,20);
  assert.deepEqual(matches('双黑夜骑兵'),[['b-1248550800','night']]);
});

test('night group agrees with atlas, including the paired riders and daytime exceptions',()=>{
  const routes=atlas.regions.flatMap(r=>r.bosses).filter(b=>b.isNightOnly||b.tier==='night');
  assert.deepEqual(new Set(ids('night')),new Set(routes.map(bossStar)));
  const night=entries.filter(e=>groups.get(e.id)==='night');
  assert.equal(night.filter(e=>e.name.includes('黑夜骑兵')).length,9);
  assert.equal(night.filter(e=>e.name==='铃珠猎人').length,4);
  assert.equal(night.filter(e=>e.name==='死之鸟').length,4);
  assert.equal(night.filter(e=>e.name==='死亡仪式鸟').length,3);
  assert.equal(groups.get('b-1048570800'),'night'); // Snowfield
  assert.equal(groups.get('b-1050570800'),'other'); // Castle Sol
  assert.equal(groups.get('b-2047390800'),'other'); // Charo's Hidden Grave
});
