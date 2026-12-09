"""Build the offline collection index from pinned public factual data. Requires PyYAML."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict, Counter
import json, re, urllib.request, urllib.parse, sys, xml.etree.ElementTree as ET, unicodedata, html
ROOT=Path(__file__).resolve().parents[2]
CACHE=ROOT/'.catalog-cache'
sys.path.insert(0,str(CACHE/'pydeps'))
import yaml
LOCK={
 'thefifthmatt/SoulsRandomizers':'f59da2306fe78564e2a0dd479d781bd02b5efb80',
 'CyberGiant7/Elden-Ring-Automatic-Checklist':'be4060d21f4d88bb437bedf76c2a1b06a62590ac',
 'EthanShoeDev/elden-ring-compass':'43ea2265e0fc4afdbba4443eb3c21d2eec8c0556',
 'HigorFr/Elden-Ring-Unpacked-msg':'4c9b6171e1820af9d3a75a740fd8a9ebe1e806ff',
 'RoundtableHold/roundtablehold.github.io':'94e3d6db37b51db0b68665dda45b8f3d88d6c52b',
}
def source(repo,path):
 p=CACHE/repo.split('/')[-1]/path
 if not p.exists():
  url='https://raw.githubusercontent.com/'+repo+'/'+LOCK[repo]+'/'+urllib.parse.quote(path)
  p.parent.mkdir(parents=True,exist_ok=True)
  for i in range(3):
   try: p.write_bytes(urllib.request.urlopen(url,timeout=50).read());break
   except OSError:
    if i==2:raise
 return p
R,C,E,T,H=LOCK
def cy(n):return json.loads(source(C,'assets/json/'+n+'.json').read_bytes())
def game(n):
 s=source(E,'packages/data/src/generated/'+n+'.ts').read_text(encoding='utf8').split('export const ',1)[1].split('=',1)[1].strip()
 return json.loads(json.loads(s[11:s.rfind(')')])) if s.startswith('JSON.parse(') else json.loads(re.sub(r',\s*]',']',s[:s.index('];')+1]))
def y(p):return yaml.load(p.read_bytes(),Loader=getattr(yaml,'CSafeLoader',yaml.SafeLoader))
def norm(s):return re.sub(r'[^a-z0-9+]+','',unicodedata.normalize('NFKD',s.lower().replace('’',"'")))
def slug(s):return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def plain(s):return html.unescape(re.sub('<[^>]+>',' ',s)).strip()
anns=y(source(R,'diste/Base/annotations.txt'))['Areas']
slots=y(source(R,'diste/Base/itemslots.txt'))['Slots']
graces=game('graces'); bosses=game('bosses'); places=game('placements')
items={}; regions={}; byname=defaultdict(list); locnames={}; fm=defaultdict(dict); zh={}
kinds={'WeaponName':'weapon','ProtectorName':'armor','AccessoryName':'talisman','GemName':'ash','GoodsName':'goods','NpcName':'npc','PlaceName':'place'}
def fmg(n,lang,suf):
 path='Xml_msg/'+lang+'/item_dlc02-msgbnd-dcx/GR/data/INTERROOT_win64/msg/'+('engUS' if lang=='engus' else 'zhoCN')+'/'+n+suf+'.fmg.xml'
 return {int(t.attrib['id']):t.text for t in ET.parse(source(T,path)).iter('text') if t.text and t.text.strip() not in ('','%null%')}
jobs=[(n,l,s) for n in kinds for l in ['engus','zhocn'] for s in ('','_dlc01')]
with ThreadPoolExecutor(12) as pool:
 for (n,l,s),d in zip(jobs,pool.map(lambda x:fmg(*x),jobs)):fm[(kinds[n],l)].update(d)
for k in kinds.values():
 for id,en in fm[k,'engus'].items():
  cn=fm[k,'zhocn'].get(id)
  if cn:zh[norm(en)]=cn
def tr(s):return zh.get(norm(s),s)
# Areas keep their game-world identity. The original atlas groups some of these on one map.
groups=[
 ('limgrave_north','宁姆格福','Limgrave','limgrave stormhill stormveil graveyard chapel'),
 ('weeping_peninsula','啜泣半岛','Weeping Peninsula','peninsula'),
 ('roundtable','圆桌厅堂','Roundtable Hold','roundtable'),
 ('liurnia','湖之利耶尼亚','Liurnia of the Lakes','liurnia bellum academy moonlight precipice'),
 ('caelid','盖利德与龙墓','Caelid / Dragonbarrow','caelid dragonbarrow'),
 ('altus_plateau','亚坛高原','Altus Plateau','altus outskirts'),
 ('mt_gelmir','格密尔火山','Mt. Gelmir','gelmir volcano'),
 ('leyndell','王城与灰城','Leyndell','leyndell leyndell2 sewer erdtree'),
 ('mountaintops','巨人山顶','Mountaintops of the Giants','mountaintops flamepeak'),
 ('snowfield','化圣雪原','Consecrated Snowfield','snowfield'),
 ('haligtree','米凯拉的圣树','Miquella’s Haligtree','haligtree isolated'),
 ('farum_azula','逐渐崩毁的法姆·亚兹拉','Crumbling Farum Azula','farumazula'),
 ('siofra','希芙拉河与诺克隆恩','Siofra River / Nokron','siofra siofrabank'),
 ('ainsel','安瑟尔河与腐败湖','Ainsel River / Lake of Rot','ainsel lakeofrot'),
 ('deeproot','深根底层','Deeproot Depths','deeproot'),
 ('mohgwyn','蒙格温王朝','Mohgwyn Palace','mohgwyn'),
 ('gravesite','墓地平原','Gravesite Plain','gravesite belurat ellac ensis'),
 ('scadualtus','幽影亚坛','Scadu Altus','scadualtus shadowkeep storehouse westrampart scadutree scaduview hinterland fingergrounds'),
 ('rauh','劳弗古遗迹与山脚','Ancient Ruins of Rauh / Rauh Base','rauhruins rauhbase'),
 ('coast','青蓝海岸','Cerulean Coast','cerulean fissure'),
 ('charo','卡罗隐藏墓地','Charo’s Hidden Grave','charo'),
 ('peak','尖刺山','Jagged Peak','jaggedpeak'),
 ('abyss','谷底森林','Abyssal Woods','abyssal midramanse'),
 ('enirilim','艾尼尔·伊利姆','Enir-Ilim','enirilim'),
]
prefix={}
for i,(id,n,en,prefs) in enumerate(groups):
 regions[id]=dict(id=id,name=n,enName=en,part='base' if i<16 else 'dlc')
 for p in prefs.split():prefix[p]=id
area={a['Name']:a for a in anns}
def rid(areaKey):return prefix.get(areaKey.split('_')[0])
def storeloc(text,id):
 if id and text:locnames.setdefault(norm(text),(id,tr(text),text))
for a in anns:
 id=rid(a['Name'])
 for b in a['Text'].split(' - '):storeloc(b,id)
for id,n,en,k in groups:storeloc(en,id)
grace_alias={
 'Liurnia of the Lakes':'liurnia','Swamp of Aeonia':'caelid',"Greyoll's Dragonbarrow":'caelid',
 'Elphael, Brace of the Haligtree':'haligtree',"Miquella's Haligtree":'haligtree','Crumbling Farum Azula':'farum_azula',
 'Belurat, Tower Settlement':'gravesite','Shadow Keep, Church District':'scadualtus','Ainsel River Main':'ainsel',
 'Forbidden Lands':'mountaintops','Leyndell, Royal Capital':'leyndell','Leyndell, Ashen Capital':'leyndell','Mohgwyn Palace':'mohgwyn',
}
for g in graces:
 reg=grace_alias.get(g['region']) or locnames[norm(g['region'])][0]
 storeloc(g['region'],reg);storeloc(g['name'],reg);g['_reg']=reg
def loc(reg,name,method=''):
 return {'region':reg,'place':name,**({'method':method} if method else {})}
def addloc(e,l):
 if l and l not in e['locations']:e['locations'].append(l)
def additem(num,kind,part,en,type,extras=()):
 id='i-'+str(num); param=num & 0xfffffff
 if id in items:return items[id]
 name=fm[type,'zhocn'].get(param) or tr(en)
 e=items[id]=dict(id=id,kind=kind,part=part,name=name,enName=en,item=num,locations=[])
 for alias in {en,*extras,fm[type,'engus'].get(param,en)}:
  a=norm(alias); byname[a].append(id) if id not in byname[a] else None
 return e
std={'armament':('weapon','weapon'),'armor':('armor','armor'),'ashesOfWar':('ash','ash'),'magic':('sorcery','goods'),'spiritAshes':('spirit','goods'),'talisman':('talisman','talisman')}
base=cy('all_items');dlc=cy('dlc_items'); altered=cy('altered_armor'); armorDlc={a['id']:a['isDlc'] for a in game('armor')}
for part,table in [('base',base),('dlc',dlc)]:
 for bucket,(kind,ty) in std.items():
  for key,v in table[bucket].items():
   num=int(key,16); c=v.get('class',v.get('category',''))
   additem(num,'shield' if 'shield' in c.lower() else 'incantation' if c=='Incantation' else kind,part,v['name'],ty)
for key,v in altered.items():
 num=int(key,16);additem(num,'armor','dlc' if armorDlc.get(num&0xfffffff) else 'base',v['name'],'armor')
# Link game goods IDs, including keys surrendered to NPCs, using available retail names.
available=defaultdict(set)
for slot in slots:
 if not rid(slot.get('Area','')):continue
 for line in slot.get('DebugText',[]):
  m=re.match(r'(.+?) - (?:lot|shop) \d+',line)
  if m:available[norm(m[1])].add(slot['Area'])
special={}
for part,table in [('base',{k:cy(k)[k] for k in ['cookbooks','bell_bearings','whetblades','crystal_tears']}),('dlc',dlc)]:
 for cat,kind in [('cookbooks','cookbook'),('crystal_tears','tear'),('bell_bearings','key'),('whetblades','key')]:
  for raw,v in table.get(cat,{}).items():
   special[norm(v['name'])]=(kind,part,int(raw) if cat in ('bell_bearings','cookbooks') else 0)
for g in game('goods'):
 en=g['name']; k=norm(en); cat=g['category']; num=0x40000000+g['id']; explicit=special.get(k)
 special_keys={'Scadutree Fragment','Revered Spirit Ash','Iris of Grace','Iris of Occultation',"Thiollier's Concoction","Miquella's Great Rune",'Rock Heart','Priestess Heart','Golden Seed','Sacred Tear','Flask of Wondrous Physick','Spirit Calling Bell'}
 if en.startswith('Spectral Steed Regalia:'):continue
 if not explicit and en not in special_keys and not (cat in ('Key Item','Great Rune','Remembrance','Crafting Tool','Crystal Tear') and (k in available or cat in ('Great Rune','Remembrance'))): continue
 if en.startswith(('[ERROR]','[DUMMY]','?')) or 'cut content' in en.lower():continue
 kind=(explicit or ('tear' if cat=='Crystal Tear' else 'key',))[0]
 if 'Cookbook' in en:kind='cookbook'
 # The same physical object can be represented by charged and uncharged IDs (great runes).
 prior=next((items[i] for i in byname[k] if items[i]['kind']==kind),None)
 if prior and kind!='tear':
  if num != prior['item']:prior.setdefault('aliases',[]).append(num)
  continue
 row=additem(num,kind,'dlc' if g['isDlc'] else 'base',en,'goods')
 if explicit and explicit[2]:row['flags']=[explicit[2]]
# Special behavior without inventory: read only a single unambiguous acquisition lot.
dungeons={}; dungeonarea={}; mapregs=defaultdict(list); mapdungeons=defaultdict(list)
def addd(key,en,reg,tag):
 id='d-'+slug(en)
 if id not in dungeons:dungeons[id]=dict(id=id,kind='dungeon',part=regions[reg]['part'],name=tr(en),enName=en,locations=[loc(reg,tr(en))],subtype=tag,rewards=[],bosses=[])
 dungeonarea[key]=id
 return id
tags={'catacomb':'地下墓地','cave':'洞窟','grave':'英雄墓地','tunnel':'矿坑','gaol':'监牢','forge':'锻造遗迹'}
for a in anns:
 reg=rid(a['Name'])
 if not reg:continue
 for m in a.get('Maps','').split():
  if reg not in mapregs[m]:mapregs[m].append(reg)
 t=a.get('Tags','').split()
 if 'minidungeon' in t:
  en=a['Text'].split(' - ')[-1]
  if en=='Stranded Graveyard':en='Cave of Knowledge'
  d=addd(a['Name'],en,reg,tags[t[-1]])
  for m in a.get('Maps','').split():
   if d not in mapdungeons[m]:mapdungeons[m].append(d)
legacy={'stormveil':'Stormveil Castle','academy':'Academy of Raya Lucaria','volcano':'Volcano Manor','leyndell':'Leyndell, Royal Capital','sewer':'Subterranean Shunning-Grounds','haligtree':"Miquella's Haligtree",'farumazula':'Crumbling Farum Azula','belurat':'Belurat, Tower Settlement','ensis':'Castle Ensis','shadowkeep':'Shadow Keep','storehouse':'Shadow Keep','fissure':'Stone Coffin Fissure','midramanse':"Midra's Manse",'enirilim':'Enir-Ilim','precipice':'Ruin-Strewn Precipice','liurnia_manor':'Caria Manor','peninsula_morne':'Castle Morne','caelid_redmane':'Redmane Castle','mountaintops_sol':'Castle Sol','altus_shaded':'The Shaded Castle'}
legacy.update({'siofra_nokron':'Nokron, Eternal City','siofra_nokron_aqueduct':'Siofra Aqueduct','siofra_nokron_gargoyles':'Siofra Aqueduct','mohgwyn':'Mohgwyn Palace','deeproot':'Deeproot Depths','liurnia_studyhall':'Carian Study Hall','ensis_fort':'Fog Rift Fort'})
for a in anns:
 if a['Name'] in dungeonarea:continue
 match=next((k for k in sorted(legacy,key=len,reverse=True) if a['Name']==k or a['Name'].startswith(k+'_')),None)
 if match:
  d=addd(a['Name'],legacy[match],rid(a['Name']),'大型地牢' if match not in ['precipice','fissure','sewer'] else '地下区域')
  for m in a.get('Maps','').split():
   if not m.startswith(('m60_','m61_')) and d not in mapdungeons[m]:mapdungeons[m].append(d)
def addflag(e,flag):
 if flag and flag not in e.setdefault('flags',[]):e['flags'].append(flag)
def variants(name):
 yield norm(name)
 yield norm(re.sub(r' \+\d+$','',name))
for s in slots:
 ak=s.get('Area','');reg=rid(ak)
 if not reg or 'tarnished' in s.get('Tags','').split():continue
 d=dungeonarea.get(ak);areaLabel=tr(area[ak]['Text'].split(' - ')[-1])
 debug=s.get('DebugText',[]); near=next((m[1] for l in debug if (m:=re.match(r'By (.+?) \(.+?\) - ',l))),None)
 ids=[]; parsed=[]
 for line in debug:
  m=re.match(r'(.+?) - (lot|shop) (\d+)\[',line)
  if m:parsed.append((m[1],m[2],line))
 for en,how,line in parsed:
  matches=byname.get(norm(en),[]) or (byname.get(norm(re.sub(r' \+[1-9]\d*$','',en)),[]) if how=='lot' else [])
  goodsRef=re.search(r'\(Goods (\d+)\)',line.split(']')[-1])
  if goodsRef and len(matches)>1 and all(items[i]['kind']=='tear' for i in matches):
   matches=[i for i in matches if items[i]['item']==0x40000000+int(goodsRef[1])]
  for id in matches:
   e=items[id]
   if regions[reg]['part']!=e['part'] and not (reg=='roundtable' and e['part']=='dlc'):continue
   method='商人或兑换' if how=='shop' else '击败敌人' if 'event enemy' in line or 'boss' in s.get('Tags','') else '拾取或互动'
   place=(dungeons[d]['name'] if d else (tr(near) if near else areaLabel))
   if near and not d:method+=' · 附近赐福'
   addloc(e,loc(reg,place,method))
   if how=='lot' and len(set(n for n,h,l in parsed))==1 and 'norandom' not in s.get('Tags','') and 'tarnished' not in s.get('Tags',''):
    addflag(e,int(s['Key'].split(':')[1]))
   if d and how=='lot' and id not in dungeons[d]['rewards']:dungeons[d]['rewards'].append(id)
# Named enemy drops omitted by the randomizer's fixed pickup list.
ptypes={'weapon':0,'armor':0x10000000,'goods':0x40000000,'ash-of-war':0x80000000,'talisman':0x20000000}
for pl in places:
 if pl['source']!='enemy' or pl['itemType'] not in ptypes:continue
 e=items.get('i-'+str(pl['itemId']+ptypes[pl['itemType']]))
 if not e:continue
 regs=mapregs.get(pl['mapId'],[])
 if len(regs)!=1 or regions[regs[0]]['part']!=e['part']:continue
 ds=mapdungeons.get(pl['mapId'],[]); l=loc(regs[0],dungeons[ds[0]]['name'] if len(ds)==1 else regions[regs[0]]['name'],'敌人掉落')
 if not any(z['region']==regs[0] and z['method']=='敌人掉落' for z in e['locations']):addloc(e,l)
# A second source links named landmarks to item locations for farmed equipment and altered pieces.
alias_places={'Gatefront Ruins':'limgrave_north','Church of Dragon Communion':'limgrave_north','Roundtable Hold':'roundtable','Albinauric Village':'liurnia','Village of the Albinaurics':'liurnia','Caria Manor':'liurnia','Raya Lucaria Academy':'liurnia','Lake of Rot':'ainsel','Redmane Castle':'caelid','Castle Redmane':'caelid','Haligtree':'haligtree','Leyndell':'leyndell','Windmill Village':'altus_plateau','Dominula':'altus_plateau','Castle Sol':'mountaintops','Ordina':'snowfield','Castle Morne':'weeping_peninsula','Mohgwyn Palace':'mohgwyn','Scadu Altus':'scadualtus','Shaman Village':'scadualtus','Western Nameless Mausoleum':'gravesite','Northern Nameless Mausoleum':'rauh','Eastern Nameless Mausoleum':'scadualtus','Southern Nameless Mausoleum':'coast','Fort of Reprimand':'scadualtus','Bonny Village':'scadualtus','Fort Gael':'caelid','Siofra River':'siofra','deeproot depths':'deeproot','Stormveil Castle':'limgrave_north','Stormveil':'limgrave_north','Elphael':'haligtree','Nokron':'siofra','Nokstella':'ainsel','Mountaintops of the Giants':'mountaintops','Finger Ruins of Rhia':'coast'}
for n,r in alias_places.items():storeloc(n,r)
locpatterns=sorted([(re.compile(r'(?<![a-z])'+re.escape(en)+r'(?![a-z])',re.I),r,n) for r,n,en in locnames.values() if len(en)>4],key=lambda t:-len(t[0].pattern))
for path in ['armor','weapons','ashesofwar','spirit_ashes','talismans','sorceries','incantations','bell_bearings','cookbooks','crystal_tears','whetstones']:
 for section in y(source(H,'data/checklists/'+path+'.yaml'))['sections']:
  for row in section['items']:
   data=row.get('data') or []
   if len(data)<2:continue
   en=plain(str(data[0]));desc=plain(' '.join(str(x) for x in data[1:]));ids=byname.get(norm(en)) or byname.get(norm('Ash of War: '+en)) or []
   for id in ids:
    e=items[id]
    if e['locations']:continue
    matches=[(r,n) for pat,r,n in locpatterns if regions[r]['part']==e['part'] and pat.search(desc)]
    if matches:
     for reg,n in matches[:3]:addloc(e,loc(reg,n,'敌人掉落' if re.search(r'drop|farm',desc,re.I) else '获取地点'))
# Include clear / discovery and unique rewards as independent facts.
oldboss={b['eventFlagId']:b for b in json.loads((ROOT/'data/bosses.json').read_bytes())}
bossnames={int(f):v['name'] for source_ in [cy('bosses')['bosses'],dlc['bosses']] for f,v in source_.items()}
byprog={}
for s in slots:
 key=s.get('Area','');reg=rid(key)
 if not reg:continue
 for line in s.get('DebugText',[]):
  for f in re.findall(r'- id (\d+)',line):
   if int(f) in bossnames:byprog[int(f)]=(reg,dungeonarea.get(key),area[key]['Text'].split(' - ')[-1])
for g in graces:
 id='g-'+str(g['flagId']);reg=g['_reg']; name=tr(g['name'])
 items[id]=dict(id=id,kind='grace',part='dlc' if g['isDlc'] else 'base',name=name,enName=g['name'],locations=[loc(reg,tr(g['region']))],flags=[g['flagId']])
for b in bosses:
 f=b['defeatFlagId'];old=oldboss.get(f);en=b['name'] or bossnames.get(f)
 if not en:continue
 reg,d,place=byprog.get(f,(None,None,None));mapped=mapdungeons.get(b['mapId'],[])
 if not reg:
  reg=(old or {}).get('regionId')
  if reg=='underground' or not reg:reg=next(iter(mapregs.get(b['mapId'],[])),None)
 if not reg:continue
 if not d and len(mapped)==1:d=mapped[0]
 id='b-'+str(f);name=tr(en)
 if name==en and old:name=old['name']
 e=items[id]=dict(id=id,kind='boss',part='dlc' if b['isDlc'] else 'base',name=name,enName=en,locations=[loc(reg,dungeons[d]['name'] if d else (old or {}).get('subRegion') or tr(place or regions[reg]['name']))],flags=[f])
 if d:dungeons[d]['bosses'].append(id)
# Correct ambiguous maps (shared map tiles, encounters fought beyond a dungeon exit).
def bossreg(f,reg,d=None):
 e=items.get('b-'+str(f))
 if not e:return
 for x in dungeons.values():x['bosses']=[b for b in x['bosses'] if b!=e['id']]
 e['locations']=[loc(reg,dungeons[d]['name'] if d else regions[reg]['name'])]
 if d:dungeons[d]['bosses'].append(e['id'])
for f,r,d in [(18000800,'limgrave_north','d-fringefolk-hero-s-grave'),(18000850,'limgrave_north','d-cave-of-knowledge'),(2052430800,'scadualtus','d-darklight-catacombs'),(2048440800,'gravesite','d-castle-ensis'),(2046460800,'rauh',None),(2054390800,'peak',None),(2054390850,'peak',None),(2046380800,'coast',None),(2046450800,'rauh',None),(2047390800,'charo',None),(2052480800,'scadualtus',None)]:
 if not d or d in dungeons:bossreg(f,r,d)
for d in dungeons.values():
 d['rewards'].sort()
 g=next((g for g in graces if norm(g['name'])==norm(d['enName'])),None)
 if g:d['discovery']='g-'+str(g['flagId'])
# Editorial corrections/additions are small, human-readable and keyed by stable IDs.
from supplements import finish
finish(items,dungeons,regions,byname,loc,tr,addloc,graces)
from materials import add_materials
add_materials(items,regions,fm,additem,slots)
weapons={e['item'] for e in items.values() if e['kind'] in ('weapon','shield')}
somber=sorted(v['id'] for v in game('weapons') if v['id'] in weapons and v['upgradeMaterial']=='Somber Smithing Stone')
(ROOT/'backend/src/weaponLevels.ts').write_text('// Retail base game and Shadow of the Erdtree weapon parameters. See data/SOURCES.md.\nexport const somberWeaponIds = new Set<number>([\n'+''.join('  '+', '.join(map(str,somber[i:i+10]))+',\n' for i in range(0,len(somber),10))+']);\n',encoding='utf8')
for e in items.values():
 if not e['locations'] and e['kind']=='armor' and '(Altered)' in e['enName']:
  originals=byname.get(norm(e['enName'].replace(' (Altered)','')),[])
  if originals:
   for l in items[originals[0]]['locations']:addloc(e,loc(l['region'],l['place'],'原款获取地，可调整服装'))
catalog={'version':1,'regions':list(regions.values()),'entries':list(items.values())+list(dungeons.values())}
assert len(catalog['entries'])==len({e['id'] for e in catalog['entries']})
out=ROOT/'data'/'collection.json'
out.write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(catalog['entries']),Counter((e['part'],e['kind']) for e in catalog['entries']))
missing=[e['enName'] for e in items.values() if not e['locations']]
print('Unlocated',len(missing),missing)

