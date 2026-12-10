from pathlib import Path
import json, re, html, unicodedata
import yaml

def n(s):return re.sub(r'[^a-z0-9+]','',unicodedata.normalize('NFKD',s.lower().replace('’',"'")))
def finish(items,dungeons,regions,byname,loc,tr,addloc,graces):
 root=Path(__file__).resolve().parents[2]
 def put(en,r,p,m='敌人掉落',replace=False):
  for id in byname.get(n(en),[]):
   e=items[id]
   if replace:e['locations']=[]
   if replace or not e['locations']:addloc(e,loc(r,p,m))
 armorfile=root/'.catalog-cache/roundtablehold.github.io/data/checklists/armor.yaml'
 sets=yaml.load(armorfile.read_bytes(),Loader=getattr(yaml,'CSafeLoader',yaml.SafeLoader))['sections']
 # Each location is a viable source, including farm targets which have no one-time pickup flag.
 rules="""
Gaius's|roundtable|圆桌厅堂，击败老将盖乌斯后向恩雅购买
High Priest|scadualtus|玛努斯·美特大教堂，战胜尤弥尔
Messmer Soldier|gravesite|恩希斯城前营地，梅瑟莫士兵
Black Knight|scadualtus|幽影亚坛，黑骑士
Fire Knight|scadualtus|幽影城物种保藏库，火焰骑士
Ascetic|gravesite|塔之镇贝瑞特，咒剑士
Messmer's|roundtable|圆桌厅堂，击败梅瑟莫后向恩雅购买
Common Soldier|gravesite|墓地平原军营，普通士兵
Horned Warrior|gravesite|塔之镇贝瑞特，角战士
Divine Beast|enirilim|艾尼尔·伊利姆，神兽战士
Divine Bird|enirilim|艾尼尔·伊利姆，神鸟战士
Rellana's|roundtable|圆桌厅堂，击败蕾菈娜后向恩雅购买
Young Lion's|roundtable|圆桌厅堂，击败约定之王后向恩雅购买
Shadow Militiaman|scadualtus|幽影城下层，幽影恶兵
Commoner's|limgrave_north|史东薇尔城，平民
Aristocrat|limgrave_north|宁姆格福道路，游荡权贵
Old Aristocrat|limgrave_north|宁姆格福道路，年迈权贵
High Page|liurnia|雷亚卢卡利亚魔法学院，高阶随从
Page Set|liurnia|卡利亚城寨，随从
Guardian|caelid|桂奥尔龙墓小黄金树，黄金树守卫
Blue Festive;Festive Set|altus_plateau|风车村多明努拉，庆典居民
Raya Lucarian Sorcerer|liurnia|雷亚卢卡利亚魔法学院，辉石魔法师
Lazuli Sorcerer|liurnia|雷亚卢卡利亚魔法学院，拉兹利魔法师
Battlemage|altus_plateau|西边风车牧场以南，战场魔法师
Errant Sorcerer|mt_gelmir|遁世者村，屋内尸体
Depraved Perfumer|altus_plateau|日荫城，堕落调香师
Perfumer Set|altus_plateau|调香师的废墟，调香师
Fur Set;Shaman Set|siofra|希芙拉河岸，祖灵之民与歌唱的祭司
War Surgeon|mohgwyn|蒙格温王朝血池，入侵的无名白面具
Omenkiller|altus_plateau|调香师的废墟，恶兆猎人
Godrick Foot;Godrick Soldier;Godrick Knight|limgrave_north|关卡前废墟，葛瑞克军士兵与骑士
Raya Lucarian Foot;Raya Lucarian Soldier;Cuckoo|liurnia|学院门前镇道路，雷亚卢卡利亚军与杜鹃骑士
Radahn Foot;Radahn Soldier;Redmane Knight|caelid|红狮子城与不破大桥，拉塔恩军
Leyndell Foot;Leyndell Soldier;Leyndell Knight|altus_plateau|王城外围营地，罗德尔军
Haligtree Foot;Haligtree Soldier;Haligtree Knight|haligtree|圣树分枝艾布雷菲尔，圣树守军
Mausoleum Foot;Mausoleum Soldier;Mausoleum Knight|liurnia|门前镇北方的漫步灵庙，灵庙军
Highwayman|limgrave_north|蒙流洞窟，守在洞内的强盗
Vulgar Militia|caelid|野兽神殿南侧，恶兵
Rotten Duelist|snowfield|化圣雪原，腐败斗士
Duelist Set|leyndell|城内竞技场附近，斗士
Nox Monk|siofra|祖灵森林与黑夜神域，诺克斯修士
Nox Swordstress;Night Maiden|ainsel|永恒之城诺克史黛拉，剑士与黑夜女巫
Exile|limgrave_north|史东薇尔城，流刑士兵
Kaiden|limgrave_north|宁姆格福骑兵营地，凯丹佣兵
Marionette|liurnia|雷亚卢卡利亚魔法学院，人偶士兵
Fire Monk|liurnia|利耶尼亚东岸营地，火焰习武修士
Blackflame;Black Flame|caelid|盖利德神授塔地下，黑焰习武修士
Bloodhound Knight|mt_gelmir|格密尔英雄墓地，猎犬骑士
Cleanrot|caelid|艾奥尼亚沼泽，尊腐骑士
Banished Knight|limgrave_north|史东薇尔城，失乡骑士
Beast Champion|farum_azula|大桥侧边，入侵的贝纳尔
Fire Prelate|mountaintops|监视者要塞，火焰主教
"""
 for s in sets:
  for line in rules.strip().splitlines():
   names,r,place=line.split('|')
   if not any(s['title'].startswith(pre) for pre in names.split(';')):continue
   for v in s['items']:
    d=v.get('data',[])
    if d:put(html.unescape(re.sub('<[^>]+>','',str(d[0]))).strip(),r,place,'获取地点')
   break
 extras="""
Haligtree Crest Surcoat|haligtree|圣树分枝艾布雷菲尔，圣树士兵
Haligtree Gauntlets|haligtree|圣树分枝艾布雷菲尔，圣树士兵
Haligtree Greaves|haligtree|圣树分枝艾布雷菲尔，圣树士兵
Nox Bracelets|ainsel|永恒之城诺克史黛拉，诺克斯修士与剑士
Nox Greaves|ainsel|永恒之城诺克史黛拉，诺克斯修士与剑士
Butchering Knife|mt_gelmir|飘尸臭的破屋，击败吞噬褪色者安娜塔西亚
Rickety Shield|limgrave_north|海岸洞窟，持盾亚人
Scripture Wooden Shield|limgrave_north|宁姆格福的持盾骷髅；也可选择占星术士出身
Banished Knight's Shield|limgrave_north|史东薇尔城，持盾失乡骑士
Brass Shield|limgrave_north|关卡前废墟，持黄铜盾的士兵
Redmane Greatshield|caelid|红狮子城一带，持盾红狮子骑士
Eclipse Crest Greatshield|liurnia|黑刀地下墓地门前，灵庙骑士
Cuckoo Greatshield|liurnia|东门桥桥柱附近，杜鹃骑士
Golden Greatshield|altus_plateau|王城外围，持盾罗德尔骑士
Gilded Greatshield|limgrave_north|关卡前废墟，葛瑞克骑士
Haligtree Crest Greatshield|haligtree|排水通道外教堂下方，持盾圣树骑士
Messmer Soldier Shield|gravesite|恩希斯城前营地，持盾梅瑟莫士兵
Imp Head (Cat)|limgrave_north|风暴根脚的地下墓地，猫头小恶魔
Imp Head (Fanged)|weeping_peninsula|穿刺地下墓地，尖牙小恶魔
Imp Head (Long-Tongued)|leyndell|王城下水道，长舌小恶魔
Guardian Garb (Full Bloom)|leyndell|黄金树大教堂前树根，开花的守卫
Banished Knight Armor|mountaintops|索尔城，穿着披风的灵体失乡骑士
Banished Knight Helm|caelid|大龙飨教堂，戴头巾的失乡骑士
Banished Knight Armor (Altered)|limgrave_north|史东薇尔城，不带披风的失乡骑士
Banished Knight Helm (Altered)|limgrave_north|史东薇尔城，头盔带龙饰的失乡骑士
Gaius's Greaves|scadualtus|幽影城后门外的白金破屋，骑狼白金之子
Ash of War: Piercing Fang|altus_plateau|玛莉卡第二教堂，尤拉的长牙上附带
Ash of War: Glintblade Phalanx|roundtable|圆桌厅堂，罗杰尔赠送的刺剑上附带
Ash of War: Golden Vow|limgrave_north|习战者的破屋西北，持戟骑士
Ash of War: Braggart's Roar|liurnia|煮虾子的破屋，流氓的铁球拳套上附带
Ash of War: Spinning Gravity Thrust|roundtable|圆桌厅堂，以山猪骑士的追忆兑换剑型长矛，战灰附在武器上
Ash of War: Savage Claws|gravesite|墓地平原南侧，兽爪罗格的兽爪上附带
Ash of War: Divine Beast Frost Stomp|roundtable|圆桌厅堂，以舞狮的追忆兑换
Antiquity Scholar's Cookbook [1]|rauh|古遗迹下方，神殿镇废墟北方崖边
Enraged Divine Beast|roundtable|圆桌厅堂，以舞狮的追忆兑换
"""
 for line in extras.strip().splitlines():
  en,r,p=line.split('|')
  put(en,r,p,'获取地点',True)
 for en in ['Greatsword of Damnation','Greatsword of Radahn (Light)','Greatsword of Radahn (Lord)','Sword Lance','Putrescence Cleaver','Gazing Finger','Shadow Sunflower Blossom','Spear of the Impaler','Staff of the Great Beyond',"Rellana's Twinblade","Rellana's Twin Moons",'Blades of Stone','Vortex of Putrescence','Land of Shadow (Incantation)','Light of Miquella',"Messmer's Orb",'Rotten Butterflies',"Midra's Flame of Frenzy"]:
  put(en,'roundtable','圆桌厅堂，解指恩雅','用对应的追忆兑换',True)
 # Encounters without a standard named Boss row in the game parameters.
 def encounter(f,en,r,where,cn=None):
  id='b-'+str(f)
  items[id]=dict(id=id,kind='boss',part=regions[r]['part'],name=cn or tr(en),enName=en,locations=[loc(r,where)],flags=[f])
 for f,en,r,p,cn in [(12030390,'Crucible Knight Siluria','deeproot','深根底层大树洞','熔炉骑士志留亚'),(30200800,'Stray Mimic Tear','snowfield','通往圣树的密道','离群仿身泪滴'),(1039510800,"Night's Cavalry",'altus_plateau','亚坛大道三叉口','黑夜骑兵'),(1050400800,'Elder Dragon Greyoll','caelid','法洛斯要塞','老龙桂奥尔'),(1044530800,'Deathbird','altus_plateau','遁世商人的破屋','死之鸟'),(2049440800,'Dryleaf Dane','scadualtus','穆斯废墟','落叶丹恩')]:encounter(f,en,r,p,cn)
 # Some groups share a world tile with a second encounter. A repeated flag counts only once.
 for d in dungeons.values():d['bosses']=list(dict.fromkeys(d['bosses']))
 def bind(en,fs,final=None):
  d=next((v for v in dungeons.values() if v['enName']==en),None)
  if not d:return
  ids=['b-'+str(f) for f in fs if 'b-'+str(f) in items]
  d['bosses']=ids
  d['finalBosses']=['b-'+str(f) for f in (final or fs) if 'b-'+str(f) in items]
  for id in ids:items[id]['locations']=[loc(d['locations'][0]['region'],d['name'])]
 for k,v in [(10000800,9100),(10000850,9101),(11000800,9104),(11000850,9105),(11050800,9107),(12040800,9108),(12010800,9109),(12030850,9111),(12050800,9112),(13000830,9115),(13000800,9116),(14000800,9118),(1035500800,9119),(15000800,9120),(16000800,9122),(1252380800,9130),(1052520800,9131),(12080800,9132),(12090800,9133),(1039540800,9182),(1051570800,9184)]:
  if 'b-'+str(k) in items:items['b-'+str(k)]['flags'].append(v)
 for en,fs,final in [
 ('Nokron, Eternal City',[12020850,12090800],[12090800]),('Siofra Aqueduct',[12020800],None),('Fog Rift Fort',[2047450800],None),('Mohgwyn Palace',[12050800],None),('Deeproot Depths',[12030800,12030850],[12030850]),
 ('Caria Manor',[1035500800],None),('The Shaded Castle',[1039540800],None),('Castle Morne',[1043300800],None),
 ('Academy of Raya Lucaria',[14000800,14000850],[14000800]),('Stormveil Castle',[10000850,10000800],[10000800]),
 ('Hidden Path to the Haligtree',[30200800],None),('Leyndell, Royal Capital',[11000850,11000800],[11000800]),
 ('Castle Ensis',[2048440800],None),('Volcano Manor',[16000850,16000800],[16000800]),
 ('Crumbling Farum Azula',[13000850,13000800,13000830],[13000800]),("Miquella's Haligtree",[15000850,15000800],[15000800]),
 ('Shadow Keep',[21000850,21010800,2049480800],[21010800]),('Enir-Ilim',[20010850,20010800],[20010800])]: bind(en,fs,final)
 # Evergaols and the four open-world mausoleums have world-map encounters rather than a separate interior map.
 def extra_dungeon(en,cn,r,flag,sub):
  id='d-'+re.sub('[^a-z0-9]+','-',en.lower()).strip('-');boss='b-'+str(flag)
  rew=[]  # Filled from the encounter's guaranteed loot, never inferred from the nearest grace.
  dungeons[id]=dict(id=id,kind='dungeon',part=regions[r]['part'],name=cn,enName=en,locations=[loc(r,cn)],subtype=sub,bosses=[boss] if boss in items else [],rewards=rew)
  if boss in items:items[boss]['locations']=[loc(r,cn)]
  return dungeons[id]
 gaol_rewards={1033420800:['Black Knife Tiche'],1033450800:['Greatblade Phalanx'],1036500800:['Meteorite'],1038410800:['Flame of the Fell God'],1039500800:['Godfrey Icon'],1042330800:["Radagon's Scarseal"],1042370800:['Aspects of the Crucible: Tail'],1044350800:["Bloodhound's Fang"],1049390850:['Battlemage Hugues'],1053560800:["Vyke's Dragonbolt",'Fingerprint Helm','Fingerprint Armor','Fingerprint Gauntlets','Fingerprint Greaves']}
 for f,en in [(1033420800,'Ringleader’s Evergaol'),(1033450800,"Cuckoo's Evergaol"),(1036500800,'Royal Grave Evergaol'),(1038410800,"Malefactor's Evergaol"),(1039500800,'Golden Lineage Evergaol'),(1042330800,'Weeping Evergaol'),(1042370800,'Stormhill Evergaol'),(1044350800,'Forlorn Hound Evergaol'),(1049390850,'Sellia Evergaol'),(1053560800,"Lord Contender's Evergaol")]:
  b=items['b-'+str(f)];l=b['locations'][0]; d=extra_dungeon(en,l['place'],l['region'],f,'封印监牢'); d['rewards']=[id for reward in gaol_rewards[f] for id in byname.get(n(reward),[])]
 for en,cn,r,f,names in [
 ('Western Nameless Mausoleum','西方无名灵庙','gravesite',2046410800,['Greatsword of Solitude','Helm of Solitude','Armor of Solitude','Gauntlets of Solitude','Greaves of Solitude']),
 ('Northern Nameless Mausoleum','北方无名灵庙','rauh',2046450800,["Red Bear's Claw",'Fang Helm','Iron Rivet Armor','Iron Rivet Gauntlets','Iron Rivet Greaves']),
 ('Eastern Nameless Mausoleum','东方无名灵庙','scadualtus',2051440800,["Rakshasa's Great Katana",'Rakshasa Helm','Rakshasa Armor','Rakshasa Gauntlets','Rakshasa Greaves']),
 ('Southern Nameless Mausoleum','南方无名灵庙','coast',2046380800,['Dancing Blade of Ranah',"Dancer's Hood","Dancer's Dress","Dancer's Bracer","Dancer's Trousers"])]:
  d=extra_dungeon(en,cn,r,f,'无名灵庙');d['rewards']=list(dict.fromkeys(d['rewards']+[id for name in names for id in byname.get(n(name),[])]))
 # For the forges the altar's unique item pickup flag is evidence of clearing the forge.
 for d in dungeons.values():
  special={'Ruined Forge Lava Intake':'Anvil Hammer','Ruined Forge of Starfall Past':'Ancient Meteoric Ore Greatsword',"Taylew's Ruined Forge":'Taylew the Golem Smith'}.get(d['enName'])
  if special:
   found=next((items[id] for id in d['rewards'] if n(special) in n(items[id]['enName'])),None)
   altar={'Ruined Forge Lava Intake':42007000,'Ruined Forge of Starfall Past':42027000,"Taylew's Ruined Forge":42037000}[d['enName']]
   d['flags']=[altar]
   if found:found.setdefault('flags',[]).append(altar)
 repeatable={'Scadutree Fragment','Revered Spirit Ash','Golden Seed','Sacred Tear','Stonesword Key','Cracked Pot','Ritual Pot','Hefty Cracked Pot','Perfume Bottle','Larval Tear','Lost Ashes of War','Memory Stone','Deathroot'}
 for d in dungeons.values():d['rewards']=[id for id in d['rewards'] if items[id]['enName'] not in repeatable]
 def questlines():
  q=None
  for raw in (Path(__file__).parent/'questlines.txt').read_text(encoding='utf8').splitlines():
   if not raw or raw.startswith('#'):continue
   if raw.startswith('@'):
    name,en,part,warn=raw[1:].split('|')
    id='q-'+re.sub('[^a-z0-9]+','-',en.lower()).strip('-')
    q=items[id]={'id':id,'kind':'quest','part':part,'name':name,'enName':en,'locations':[],'steps':[]}
    if warn:q['warning']=warn
   else:
    fields=raw.split('|')
    assert 3<=len(fields)<=8,raw
    r,p,title,flags,ending,goods,confirms,manual=(fields+['']*8)[:8]
    assert r in regions,r
    step={'id':q['id']+'-'+str(len(q['steps'])+1),'region':r,'place':p,'name':title}
    if flags:
     for alternative in flags.split(','):
      if alternative.startswith('!'):
       step.setdefault('unlessFlags',[]).append(int(alternative[1:]))
       continue
      if alternative.startswith('first:'):
       step.setdefault('firstJourneyFlags',[]).append(int(alternative[6:]))
       continue
      numbers=list(map(int,alternative.split('&')))
      if len(numbers)==1:step.setdefault('flags',[]).append(numbers[0])
      else:step.setdefault('flagGroups',[]).append(numbers)
    if goods.startswith('first-ash:'):step['firstJourneySpirit']=int(goods.removeprefix('first-ash:'))
    elif goods:step['goods']=list(map(int,goods.split(',')))
    if confirms:
     earlier=[int(n) for n in confirms.split(',')]
     assert all(1<=n<=len(q['steps']) for n in earlier),step['id']
     step['confirms']=[q['steps'][n-1]['id'] for n in earlier]
    if manual:step['manualNote']=manual
    if ending:
     step['terminal']=True
     if '·' in ending:step['branch']=ending.split('·')[1]
    q['steps'].append(step);addloc(q,loc(r,p))
 questlines()

