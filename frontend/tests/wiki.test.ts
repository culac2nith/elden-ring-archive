import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../../data/collection.json' with {type:'json'};
import achievements from '../../data/achievements.json' with {type:'json'};
import bosses from '../../data/bosses.json' with {type:'json'};
import index from '../../data/wikiLinks.json' with {type:'json'};
import {wikiKey,wikiReference,wikiSources} from '../src/wiki.ts';

test('every edition, achievement and atlas encounter resolves to one Chinese entry',()=>{
  const all=[...catalog.entries,...achievements,...bosses];
  const wanted=new Set(all.map(subject=>wikiKey(subject.id)));
  const keys=[...Object.keys(index.bwiki),...Object.keys(index.supplements)];
  assert.equal(wanted.size,keys.length);
  assert.deepEqual(new Set(keys),wanted);
  assert.deepEqual(new Set(bosses.map(b=>b.id)),new Set(Object.keys(index.atlas)));
  for(const {id} of all){
    const ref=wikiReference(id);
    assert.ok(ref,id);
    if(ref.href){
      const url=new URL(ref.href);
      assert.equal(url.origin,'https://wiki.biligame.com');
      assert.equal(decodeURIComponent(url.pathname),'/eldenring/'+ref.title.replaceAll(' ','_'));
      assert.match(ref.title,/\p{Script=Han}/u);
      assert.doesNotMatch(ref.title,/^(首页|特殊|搜索|分类|文件)|[?#]/);
    }else{
      assert.ok(ref.article,id);
      const info=ref.article,urls=wikiSources(info);
      assert.ok(info.page||info.section&&info.photo,id);
      assert.match(urls.original,/^https:\/\/eldenring\.wiki\.gg\/wiki\/.+/);
      if(urls.helper)assert.match(urls.helper,/^https:\/\/eldenring-helper\.woofy\.blog\/zh-CN\/(bosses|dungeons|regions|creatures)\/[a-z0-9-]+\/$/);
      if(info.photo){
        assert.ok(info.section);
        assert.match(info.photo,/^ER_[a-zA-Z0-9_(),'\-]+\.png$/);
        assert.equal(new URL(urls.photo!).origin,'https://eldenring.wiki.gg');
        assert.ok(urls.credit?.includes('File:'));
      }
      for(const related of info.related??[])assert.ok(wikiReference(related)?.href,related);
    }
  }
  for(const id of ['__proto__','constructor','https://example.org','not-an-entry'])assert.equal(wikiReference(id),undefined);
});

test('items, material grades, NPC aliases and endings use the correct Chinese article titles',()=>{
  for(const item of catalog.entries.filter(e=>e.id.startsWith('i-')))assert.ok(wikiReference(item.id)?.href,item.name);
  const materials=catalog.entries.filter(e=>e.kind==='material');
  assert.equal(new Set(materials.map(item=>wikiReference(item.id)?.href)).size,materials.length);
  for(const [id,title] of Object.entries({
    'i-9060000':'名刀月隐','q-ranni-the-witch':'魔女菈妮','q-melina':'梅琳娜',
    'i-1073751924':'锻造石【１】','i-1073751925':'锻造石【２】','i-1075751824':'幽影树碎片文本',
    'i-1073954824':'枯瘦山贼的骨灰','i-1073948824':'仿身泪滴的骨灰','mimic_tear':'仿身泪滴',
    'age_of_the_stars':'群星时代结局','elden_lord':'修复法环成为艾尔登之王','lord_of_frenzied_flame':'癫火之王结局',
    'caelid_26_radahn':'拉塔恩','boss_leyndell_09_godfrey_hoarah_loux':'战士荷莱露',
  }))assert.equal(wikiReference(id)?.title,title,id);
  assert.equal(wikiReference('boss_gelmir_07_ulcerated_tree_spirit')?.article?.page,'Ulcerated Tree Spirit');
  assert.equal(wikiReference('boss_altus_07_necromancer_garris')?.article?.page,'Necromancer Garris');
  assert.notEqual(wikiKey('boss_altus_08_black_knife_sages'),wikiKey('boss_altus_07_necromancer_garris'));
});

test('gallery photos distinguish identical names in different regions and royal vs ashen capital',()=>{
  const graces=catalog.entries.filter(e=>e.kind==='grace');
  const photos=graces.map(g=>wikiReference(g.id)?.article?.photo).filter(Boolean);
  assert.equal(new Set(photos).size,graces.length-1);
  assert.equal(wikiReference('g-71220')?.article?.page,'Siofra Aqueduct');
  for(const [a,b] of [['g-76103','g-76217'],['g-71100','g-71120'],['g-76156','g-76451']]){
    assert.notEqual(wikiReference(a)?.article?.section,wikiReference(b)?.article?.section);
    assert.notEqual(wikiReference(a)?.article?.photo,wikiReference(b)?.article?.photo);
  }
});
