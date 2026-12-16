"""Build factual map references for the local journal without inventing coordinates."""
from collections import defaultdict, Counter
from pathlib import Path
from urllib.parse import unquote, quote
import html, json, re, sys, unicodedata, urllib.request, xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[2]
CACHE=ROOT/'.catalog-cache'
sys.path.insert(0,str(CACHE/'pydeps'))
import yaml
MAP_SHA='7f24d64d3631ef4d549f56b42d4c3e3817a269fa'
FMG_SHA='4c9b6171e1820af9d3a75a740fd8a9ebe1e806ff'
CHECK_SHA='94e3d6db37b51db0b68665dda45b8f3d88d6c52b'
LAYERS={'overworld':'A','underground':'B','ashen':'C','dlc':'D'}
UG={'siofra','ainsel','deeproot','mohgwyn'}
MAP_CAT={'weapon':{'weapons'},'shield':{'shields','weapons'},'armor':{'armor'},'talisman':{'talismans'},'sorcery':{'spells'},'incantation':{'spells'},'ash':{'ashes of war','ash of war'},'spirit':{'spirit ashes'},'tear':{'flask upgrades','key'},'key':{'flask upgrades','key','maps','remembrance','revered spirit ash','scadutree fragment','consumables','consumable'},'cookbook':{'key'},'grace':{'site of grace'},'dungeon':{'locations'},'boss':{'bosses','npc invader'},'quest':{'npc','npc invader'}}
GUIDE_CAT={'ash-of-war':'ash','spirit-ash':'spirit','crystal-tear':'tear','key-item':'key','map-fragment':'key','great-rune':'key','remembrance':'key','whetblade':'key','bell-bearing':'key','memory-stone':'key','sacred-tear':'key','golden-seed':'key','revered-spirit-ash':'key','scadutree-fragment':'key','tool':'key'}
BOUNDS={'overworld':[36,25,231,241],'underground':[39,80,165,200],'ashen':[101,83,142,119],'dlc':[85,95,169,199]}
# The map source uses a longer name or a regional qualifier for these game warp points.
GRACE_MARKERS={'g-73117':'A1570','g-76111':'A403','g-71403':'A2212','g-76402':'A2934',
               'g-76451':'A2352','g-76156':'A822','g-73211':'A4577','g-71120':'C7660'}
def source(repo,sha,path):
    dest=CACHE/repo.split('/')[-1]/path
    if not dest.exists():
        dest.parent.mkdir(parents=True,exist_ok=True)
        with urllib.request.urlopen(f'https://raw.githubusercontent.com/{repo}/{sha}/'+quote(path),timeout=50) as response:dest.write_bytes(response.read())
    return dest
def guide(path):return json.loads(source('aether-auto/er-guide',MAP_SHA,path).read_bytes())
def norm(s):
    s=unicodedata.normalize('NFKD',s or '').casefold()
    return ''.join(c for c in s if c.isalnum() or c=='+')
def basic(s):
    s=re.sub(r'^(?:Ash of War|Sorcery|Incantation)\s*:\s*','',s.strip(),flags=re.I)
    return re.sub(r'\s*\((?:site of grace|grace|\d+(?:st|nd|rd|th) location|first location|second location|final location)\)\s*$','',s,flags=re.I)
def d2(a,b):return (a['x']-b['x'])**2+(a['y']-b['y'])**2
def main():
    cat=json.loads((ROOT/'data/collection.json').read_bytes()); es=cat['entries']; regions={r['id']:r for r in cat['regions']}
    def allowed(r,layer):
        if r=='roundtable' or r not in regions:return False
        if layer=='dlc':return regions[r]['part']=='dlc'
        if layer=='ashen':return r=='leyndell'
        if layer=='underground':return r in UG
        return regions[r]['part']=='base' and r not in UG
    translations=defaultdict(set)
    for suffix in ('','_dlc01'):
        tables=[]
        for folder,lang in [('engus','engUS'),('zhocn','zhoCN')]:
            rel=f'Xml_msg/{folder}/item_dlc02-msgbnd-dcx/GR/data/INTERROOT_win64/msg/{lang}/PlaceName{suffix}.fmg.xml'
            tables.append({t.attrib['id']:t.text for t in ET.parse(source('HigorFr/Elden-Ring-Unpacked-msg',FMG_SHA,rel)).iter('text') if t.text})
        for ident,en in tables[0].items():
            if zh:=tables[1].get(ident):translations[norm(en)].add(zh)
    for e in es:
        if e['kind'] in ('quest','dungeon','grace','boss'):translations[norm(e['enName'])].add(e['name'])
    markers={}; byname=defaultdict(dict); raw_region=defaultdict(set); landmarks=defaultdict(dict)
    def add_name(table,n,m):
        if n:table[norm(n)][m['id']]=m
    for lay,code in LAYERS.items():
        stem={'ashen':'ashen-capital'}.get(lay,lay)
        for v in guide(f'scripts/cache/map/markers-{stem}-map{code}.json')['items']:
            try:x,y=float(v['y']),-float(v['x'])
            except (KeyError,TypeError,ValueError):continue
            if not(0<=x<=256 and 0<=y<=256):continue
            name=basic(v['name']); category=v['category'].lower();category={'sites of grace':'site of grace','npcs':'npc','key items':'key'}.get(category,category)
            m=dict(id=code+str(v['id']),layer=lay,x=x,y=y,name=name,cat=category)
            markers[m['id']]=m
            add_name(byname,name,m);add_name(byname,v['name'],m)
            # Only disambiguate annotated names within their verified category.
            if m['cat'] in ('npc','npc invader','bosses','flask upgrades','scadutree fragment','revered spirit ash'):
                add_name(byname,re.split(r'\s+[-–]\s+|\s+\(',name,maxsplit=1)[0],m)
            if m['cat'] in ('locations','site of grace'):
                for alias in [name,*translations[norm(name)]]:add_name(landmarks,alias,m)
    for label,ident in [('魔法学院雷亚卢卡利亚','A1584'),('Academy of Raya Lucaria','A1584'),('蒙格温王朝庙','B4613'),('Mohgwyn Palace','B4613')]:
        add_name(landmarks,label,markers[ident])
    for e in es:
        if e['kind']!='grace':continue
        for m in byname[norm(e['enName'])].values():
            if m['cat']!='site of grace':continue
            for l in e['locations']:
                if allowed(l['region'],m['layer']):raw_region[m['id']].add(l['region'])
    anchors=defaultdict(list)
    for k,rs in raw_region.items():
        if len(rs)==1:anchors[markers[k]['layer']].append((markers[k],next(iter(rs))))
    nearest={}
    for k,m in markers.items():
        ranks=sorted((d2(m,p),r) for p,r in anchors[m['layer']]);nearest[k]=dict()
        for distance,r in ranks:nearest[k].setdefault(r,distance)
    def refs(pl,region):
        if region=='roundtable' or norm(pl) in ('',norm(regions[region]['name']),norm(regions[region]['enName'])):return []
        hits=landmarks.get(norm(pl),{})
        # A named site/entrance is only a reference for its associated collectible.
        ms=[m for m in hits.values() if allowed(region,m['layer'])]
        filtered=[]
        for m in ms:
            ranks=nearest[m['id']]
            if ranks and next(iter(ranks))!=region and ranks.get(region,999)>min(ranks.values())+1.5:continue
            if not any(o['layer']==m['layer'] and d2(o,m)<0.5 for o in filtered):filtered.append(m)
        return filtered
    guide_points=defaultdict(set)
    for v in guide('data/items.json'):
        mp=v.get('map') or {};code=LAYERS.get(mp.get('code'))
        if not code:continue
        ident=code+str(mp.get('markerId'));kind=GUIDE_CAT.get(v['category'],v['category'])
        if ident in markers:guide_points[(kind,norm(basic(v['name'])),bool(v['dlc']))].add(ident)
    # For unmapped loot, consult written acquisition instructions only. Flavour text is never used.
    directions=defaultdict(list)
    kind_files={'weapons':('weapon','shield'),'armor':('armor',),'talismans':('talisman',),'sorceries':('sorcery',),'incantations':('incantation',),'ashesofwar':('ash',),'spirit_ashes':('spirit',),'cookbooks':('cookbook',),'bell_bearings':('key',),'crystal_tears':('tear',)}
    def words(s):return ' '+' '.join(re.findall(r'[a-z0-9]+',unicodedata.normalize('NFKD',s.lower()).replace('’',"'")) )+' '
    for fname,kinds in kind_files.items():
        doc=yaml.load(source('RoundtableHold/roundtablehold.github.io',CHECK_SHA,'data/checklists/'+fname+'.yaml').read_bytes(),Loader=getattr(yaml,'CSafeLoader',yaml.SafeLoader))
        for group in doc['sections']:
            for row in group['items']:
                txt=[html.unescape(re.sub(r'<[^>]+>','',str(t))) for t in (row.get('data') or [])]
                if len(txt)<2:continue
                text=txt[-1] if fname in ('sorceries','incantations') else ' '.join(txt[1:])
                for kind in kinds:directions[kind,norm(basic(txt[0]))].append(words(text))
    named={m['id']:words(m['name']) for m in markers.values() if m['cat'] in ('locations','site of grace','npc') and len(norm(m['name']))>=6}
    peers=defaultdict(list)
    for e in es:peers[(e['kind'],norm(basic(e['enName'])))].append(e)
    # Supplemental material locations use the same four map sheets as the atlas.
    material_points=json.loads((Path(__file__).parent/'material_points.json').read_bytes())
    layers_by_code={code:layer for layer,code in LAYERS.items()}
    entry_refs={};known_places={};used=set()
    def remember(r,pl):
        key=r+'|'+pl
        if key not in known_places:
            known_places[key]=[{'p':m['id'],'r':r,'k':'ref','n':pl} for m in refs(pl,r)]
        return known_places[key]
    def can_assign(e,m,region):
        group=[q for q in peers[(e['kind'],norm(basic(e['enName'])))] if any(l['region']==region for l in q['locations'])]
        if len(group)<=1:return True
        ds=[]
        for q in group:
            near=[d2(m,a) for l in q['locations'] if l['region']==region for a in refs(l['place'],region) if a['layer']==m['layer']]
            if near:ds.append((min(near),q['id']))
        ds.sort()
        return bool(ds and ds[0][1]==e['id'] and ds[0][0]<9 and (len(ds)==1 or ds[1][0]-ds[0][0]>.2))
    def compact(rows):
        found={}
        for t in rows:
            k=(t['p'],t['r'])
            if k not in found or found[k]['k']=='ref' and t['k']=='pin':found[k]=t
        return list(found.values())
    for e in es:
        k=e['kind'];en=norm(basic(e['enName']));rs={l['region'] for l in e['locations']};results=[]
        if k=='material':
            for route in e['material']['routes']:
                rows=[]
                for ident in route['markers']:
                    if ident in material_points:
                        goods,code,x,y=material_points.pop(ident)
                        assert e['item']==0x40000000+goods and ident not in markers and code==ident[0],ident
                        assert 0<x<256 and 0<y<256,ident
                        markers[ident]=dict(id=ident,layer=layers_by_code[code],x=x,y=y,name=e['enName'],cat='material')
                    m=markers[ident]
                    assert allowed(route['region'],m['layer']), (e['name'],ident)
                    marker_name=norm(m['name'])
                    if route.get('namedReference'):
                        assert m['cat'] in ('locations','site of grace','bosses','npc'),(e['name'],ident)
                    else:assert en in marker_name, (e['enName'],m['name'],ident)
                    rows.append({'p':ident,'r':route['region'],'k':'ref' if route.get('landmark') else 'pin','n':route['place']})
                entry_refs[route['id']]=rows
                results.extend(rows)
            entry_refs[e['id']]=compact(results)
            continue
        direct={m['id'] for m in byname[en].values() if m['cat'] in MAP_CAT[k]}
        matched=guide_points[(k,en,e['part']=='dlc')]
        for ident in sorted(direct|matched):
            m=markers[ident];valid={r for r in rs if allowed(r,m['layer'])}
            if not valid:continue
            ranks=nearest[ident];nearest_region=next(iter(ranks),None)
            if nearest_region in valid:reg=nearest_region
            elif len(valid)==1 and len(peers[(k,en)])==1:reg=next(iter(valid))
            else:continue
            # Same display name can represent multiple numbered tears, bosses or graces.
            city_pair=k=='grace' and reg=='leyndell' and len(peers[(k,en)])>1 and e['locations'][0]['place'] in ('灰城罗德尔','王城罗德尔')
            if city_pair:
                if m['layer']!=('ashen' if e['locations'][0]['place']=='灰城罗德尔' else 'overworld'):continue
            elif len(peers[(k,en)])>1 and (nearest_region!=reg or not can_assign(e,m,reg)):continue
            if ident in direct:
                results.append({'p':ident,'r':reg,'k':'pin','n':e['name']})
            else:
                place=next(iter(sorted(translations[norm(m['name'])])),'') or m['name']
                results.append({'p':ident,'r':reg,'k':'ref','n':place})
        for l in e['locations']:
            r,pl=l['region'],l['place'];near=remember(r,pl)
            # Supplement confirmed points with explicitly named alternatives when a region has multiple sources.
            if (not any(v['r']==r and v['k']=='pin' for v in results) or len(e['locations'])>1) and k not in ('grace',):
                for t in near:
                    if not any(markers[v['p']]['layer']==markers[t['p']]['layer'] and d2(markers[v['p']],markers[t['p']])<.3 for v in results):results.append(t)
        for step in e.get('steps',[]):
            r,pl=step['region'],step['place'];near=remember(r,pl)
            if near:
                entry_refs[step['id']]=near
                results.extend(near)
        if k=='dungeon' and not results:
            results.extend({**v,'k':'ref','n':e['name']+' · 入口赐福'} for v in entry_refs.get(e.get('discovery'),[]))
            for m in landmarks.get(en,{}).values():
                if allowed(e['locations'][0]['region'],m['layer']):results.append({'p':m['id'],'r':e['locations'][0]['region'],'k':'ref','n':e['name']+' · 地标'})
        if not results and len(peers[k,en])==1 and directions.get((k,en)):
            for raw_id,alias in named.items():
                if not any(alias in paragraph for paragraph in directions[k,en]):continue
                m=markers[raw_id];reg=next(iter(nearest[raw_id]),None)
                if reg not in rs or not allowed(reg,m['layer']):continue
                loc=next(iter(sorted(translations[norm(m['name'])])),m['name'])
                if not any(v['n']==loc and v['r']==reg and markers[v['p']]['layer']==m['layer'] for v in results):
                    results.append({'p':raw_id,'r':reg,'k':'ref','n':loc})
        if e['id'] in GRACE_MARKERS:
            m=markers[GRACE_MARKERS[e['id']]];reg=e['locations'][0]['region']
            assert k=='grace' and m['cat']=='site of grace' and allowed(reg,m['layer'])
            results=[{'p':m['id'],'r':reg,'k':'pin','n':e['name']}]
        if results:entry_refs[e['id']]=compact(results)
    assert not material_points, list(material_points)[:5]
    # These static achievement locations appear in journalModel in addition to the collection index.
    for r,pl in [('limgrave_north','宁姆格福神授塔'),('caelid','盖利德神授塔'),('altus_plateau','西亚坛神授塔'),('leyndell','东亚坛神授塔'),('haligtree','孤立神授塔'),('liurnia','通往城寨的道路')]:remember(r,pl)
    known_places={k:v for k,v in known_places.items() if v}
    for group in (entry_refs,known_places):
        for vs in group.values():used.update(t['p'] for t in vs)
    areas=defaultdict(dict)
    for layer,rows in anchors.items():
        for r in regions:
            pts=[m for m,reg in rows if reg==r]
            if pts:areas[r][layer]=[round(min(m['x'] for m in pts)-2,2),round(min(m['y'] for m in pts)-2,2),round(max(m['x'] for m in pts)+2,2),round(max(m['y'] for m in pts)+2,2)]
    data={'version':1,'bounds':BOUNDS,'regions':areas,'points':{i:[m['layer'],round(m['x'],4),round(m['y'],4)]+(['grace'] if m['cat']=='site of grace' else []) for i,m in markers.items() if i in used},'entries':entry_refs,'places':known_places}
    out=ROOT/'assets/journal-map';out.mkdir(exist_ok=True,parents=True)
    (out/'index.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    print('Located entries:',sum(e['id'] in entry_refs for e in es),'of',len(es),'; source positions:',len(used))
    for id in ['i-9060000','i-16090000','d-gael-tunnel','q-ranni-the-witch-1','i-1073752826','i-1073752827']:
        print(id,entry_refs.get(id,[])[:3])
if __name__=='__main__':main()
