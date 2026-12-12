import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {readSteamStats, steamKeys, steamStatsFile} from '../../shared/steamStats.ts';
import type {SaveAnalysisPayload} from '../../shared/contract.ts';
import {createBackend} from '../src/server.ts';
import {localSteamReader} from '../src/steam.ts';
import {buildSyntheticSave} from './fixtures.ts';

function stats(first:number,second:number) {
  const field=(key:string,n:number)=>{
    const data=Buffer.alloc(4);
    data.writeUInt32LE(n);
    return Buffer.concat([Buffer.from('\x02'+key+'\0'),data]);
  };
  const group=(name:string,...items:Buffer[])=>Buffer.concat([Buffer.from('\0'+name+'\0'),...items,Buffer.from([8])]);
  return Buffer.concat([group('cache',field('crc',1),field('PendingChanges',0),
    group('1',field('data',first),group('AchievementTimes',field('15',1700000000))),
    group('2',field('data',second))),Buffer.from([8])]);
}

test('Steam uses two sparse bit fields. An old timestamp alone does not unlock a trophy',()=>{
  const partial=readSteamStats(stats(1<<20,(1<<6)|(1<<26)),1);
  assert.deepEqual(partial.unlocked,{lichdragon_fortissax:0,fire_giant:0,erdtree_aflame:0});
  const all=stats(0x37ffff,0x7ffffc0);
  assert.equal(Object.keys(readSteamStats(all,1).unlocked).length,42);
  assert.throws(()=>readSteamStats(all.subarray(0,-1),1));
  assert.throws(()=>readSteamStats(stats(1<<19,0),1));
  assert.throws(()=>readSteamStats(stats(0,1),1));
  assert.throws(()=>readSteamStats(Buffer.alloc(17000),1));
});

test('desktop reads only the matching Steam record and refreshes independently of the save',async t=>{
  const root=await mkdtemp(join(tmpdir(),'archive-steam-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const account=Number(76561198000001000n-76561197960265728n);
  const saveDir=join(root,'EldenRing','76561198000001000');
  const dir=join(root,'appcache','stats');
  await Promise.all([saveDir,dir].map(d=>mkdir(d,{recursive:true})));
  const save=buildSyntheticSave([{slotIndex:0,name:'Test',playtimeSeconds:30,stats:[15,15,15,15,15,15,15,15]}]);
  await writeFile(join(saveDir,'ER0000.co2'),save);
  await writeFile(join(dir,steamStatsFile(account+1)),stats(0x37ffff,0x7ffffc0));
  const server=createBackend({appData:root,steamPath:root,configFile:join(root,'config.json')});
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const address=server.address();
  assert.ok(address && typeof address!=='string');
  const read=async():Promise<SaveAnalysisPayload>=>{
    const res=await fetch('http://127.0.0.1:'+address.port+'/api/save/auto');
    assert.ok(res.ok);
    return (await res.json()).data;
  };
  const before=await read();
  assert.equal(before.steam,undefined);
  assert.deepEqual(new Set(before.achievements.map(a=>a.id)),new Set(steamKeys.map(([,id])=>id)));
  const file=join(dir,steamStatsFile(account));
  await writeFile(file,stats(0x37ffe0,0x7ffffc0));
  const after=await read();
  assert.ok(after.steam);
  assert.equal(Object.keys(after.steam.unlocked).length,37);
  assert.equal(after.steam.unlocked.legendary_ashen_remains,1700000000);
  assert.deepEqual(after.achievements,before.achievements);
  assert.deepEqual(after.journal,before.journal);
  assert.equal(await localSteamReader(root,root)(account,join(root,'76561198000001001','ER0000.co2')),undefined);
  await writeFile(file,Buffer.from('incomplete'));
  assert.equal((await read()).steam,undefined);
});
