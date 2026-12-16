"""Build supplemental map locations from the same pinned er-guide cache as the journal."""
from collections import Counter
from pathlib import Path
import json
import math
import re

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT/'.catalog-cache/er-guide/scripts/cache/map'
catalog = json.loads((ROOT/'data/collection.json').read_bytes())['entries']
index = json.loads((ROOT/'assets/journal-map/index.json').read_bytes())
english = {e['enName'].casefold(): e for e in catalog if e['kind'] in ('material','key')}
layers = dict(A='overworld', B='underground', C='ashen', D='dlc')
graces = {layer:[] for layer in layers.values()}
for entry in catalog:
    if entry['kind'] != 'grace':
        continue
    for ref in index['entries'].get(entry['id'], []):
        if ref['k'] == 'pin':
            layer, x, y, *_ = index['points'][ref['p']]
            graces[layer].append((x, y, ref['r'], entry['id']))

# Localized marker titles, keyed by the source ID rather than a category or array
# position. For unnamed locations these describe an adjacent landmark and bearing.
titles = json.loads(Path(__file__).with_name('atlas_titles.json').read_bytes())
waygates = {
    'A8804':'亚坛高原断桥', 'A1356':'四钟楼 · 候王礼拜堂', 'A1976':'四钟楼 · 法姆·亚兹拉',
    'A9827':'神授桥', 'A1131':'史东薇尔城 · 神授桥', 'A2948':'盖尔要塞',
    'A9844':'不破大桥 · 红狮子城', 'A9834':'不破大桥', 'A1505':'拉斯卡废墟',
    'A754':'净化废墟', 'A2287':'魔法学院雷亚卢卡利亚', 'A9833':'红狮子城',
    'A2138':'蕾娜魔法师塔', 'A802':'野兽神殿', 'A7851':'红狮子城 · 恸哭沙丘',
    'A1752':'传送宝箱 · 瑟利亚结晶坑道', 'A821':'传送宝箱 · 王城罗德尔',
    'A4558':'火山官邸', 'A2974':'化圣雪原', 'A3868':'利耶尼亚东西两岸',
    'A4452':'米凯拉的圣树', 'A3170':'蒙格温王朝', 'A2001':'四钟楼 · 诺克隆恩',
    'B9026':'深根底层', 'B1958':'黑夜神域', 'B12365':'希芙拉河东侧',
    'B1305':'希芙拉河瀑布', 'B1166':'希芙拉河南侧', 'B8309':'石棺 · 腐败湖',
    'B8308':'石棺 · 诺克隆恩', 'B5214':'石棺 · 深根底层', 'D659504':'幽影城石棺',
    'D655777':'幽影亚坛',
}
paintings = {
    'Homing Instinct':'归巢', 'Resurrection':'再世', "Champion's Song":'英雄之歌',
    'Sorcerer':'魔法师', 'Prophecy':'预言', 'Flightless Bird':'不飞之鸟',
    'Redmane':'红狮子', 'Incursion':'侵略', 'The Sacred Tower':'神之塔', 'Domain of Dragons':'龙之境界',
}
keys = ['Stonesword Key', 'Imbued Sword Key', 'Dragon Heart', 'Memory Stone','Celestial Dew',
        'Larval Tear', 'Talisman Pouch', 'Deathroot', 'Cracked Pot', 'Ritual Pot', 'Perfume Bottle']
other = {'Rune Arc':'卢恩弯弧','Starlight Shard':'星光碎片','Lost Ashes of War':'遗失的战灰'}
materials = {e['enName'].casefold():e for e in catalog if e['kind']=='material'}
by_id = {e['id']:e for e in catalog}
route_regions = {(e['id'],m):r['region'] for e in materials.values()
                 for r in e['material']['routes'] for m in r['markers']}
# These overlap other parts of the map vertically or lie across a region boundary.
region_overrides = {
    'A4005':'mountaintops', 'D655570':'peak', 'D655703':'coast',
    'D655773':'peak','D659305':'gravesite',
}
equipment_types = {'Weapons':('weapon',), 'Armor':('armor',), 'Shields':('shield',),
                   'Spells':('incantation','sorcery'), 'Talismans':('talisman',),
                   'Spirit Ashes':('spirit',), 'Ash of War':('ash',), 'Ashes of War':('ash',)}

def norm(title):
    return re.sub(r"['’ .-]", '', title.casefold().removeprefix('ash of war:'))

def describe(code, t):
    name, cat = t['name'].strip(), t['category']
    # The Ashen Capital record omits the suffix in its title, but specifies +2
    # in its description. Dueling Shield was filed among the upgrade materials.
    if code=='C7301':
        assert 'Crimson Amber Medallion +2' in t['description']
        return [next(e['id'] for e in catalog if e['enName']=='Crimson Amber Medallion +2')]
    if code=='D655592':
        cat = 'Shields'
    if cat in equipment_types:
        title = norm(name.split(' - ')[0])
        matches = [e for e in catalog if e['kind'] in equipment_types[cat] and norm(e['enName'])==title
                   and (e['part']=='dlc')==(code[0]=='D')]
        if len(matches)==1 and not any(r['k']=='pin' for r in index['entries'].get(matches[0]['id'],[])):
            return [matches[0]['id']]
    if cat in ('Upgrade Material', 'Upgrade Materials'):
        grade = re.sub(r'\((\d)\)', r'[\1]', name.casefold())
        for base, entry in materials.items():
            if grade.startswith(base):
                return [entry['id']]
    for key in keys:
        if name.casefold().startswith(key.casefold()):
            return [english[key.casefold()]['id']]
    for key, title in other.items():
        if name.startswith(key):
            return [title]
    if code in waygates:
        return ['传送门',waygates[code]]
    if name.startswith('Walking Mausoleum'):
        return ['漫步灵庙']
    if cat=='Locations' and (name=='Minor Erdtree' or name.startswith('Minor Erdtree (')):
        return ['小黄金树']
    if name.startswith('Remembrance Duplication Coffin'):
        return ['追忆复制石棺']
    if cat in ('Spiritsprings','Spiritspring'):
        return ['封印石堆' if 'Stone Cairn' in name else '灵魂气流']
    if cat in ('Summoning Pool','Summoning Pools'):
        return ['召唤阵']
    if cat=='Miquellas Cross':
        return ['米凯拉的十字记号']
    if 'Painting' in name:
        for en, title in paintings.items():
            if en in name:
                return ['绘画','《'+title+'》'+(' · 画中地点' if 'Solution' in name else '')]
    return None

# Indexed by source marker ID. Each value holds x, y, region, nearest grace (if close),
# and either the journal ID or the location category with an optional Chinese name.
result = {}
for file in sorted(CACHE.glob('markers*.json')):
    letter = file.stem[-1]
    layer = layers[letter]
    for marker in json.loads(file.read_bytes())['items']:
        code = letter+str(marker['id'])
        label = describe(code,marker)
        if not label:
            continue
        x, y = round(float(marker['y']),4), round(-float(marker['x']),4)
        assert 0<x<256 and 0<y<256 and code not in result, code
        category = label[0]
        if category not in by_id and len(label) == 1:
            label.append(titles[code])
        chosen = route_regions.get((category,code)) or region_overrides.get(code)
        if category in by_id:
            entry = by_id[category]
            if entry['kind'] in ('weapon','armor','shield','ash','talisman','spirit','sorcery','incantation'):
                regions = {loc['region'] for loc in entry['locations']}
                if len(regions)==1:
                    chosen = next(iter(regions))
        # Only show a nearby grace when it belongs to the same area.
        eligible = [(math.hypot(x-a,y-b),r,g) for a,b,r,g in graces[layer] if not chosen or r==chosen]
        distance, region, grace = min(eligible,default=(math.inf,chosen,''))
        assert region
        result[code] = [x,y,region,grace if distance<4 else '',*label]
assert not titles.keys()-result.keys()
assert len(result)>1000 and not waygates.keys()-result.keys()
rows = [json.dumps(k)+': '+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in result.items()]
(ROOT/'data/atlasExploration.json').write_text('{\n  '+',\n  '.join(rows)+'\n}\n',encoding='utf-8')
print('Supplemental markers:',len(result),Counter(k[0] for k in result))
