"""Build one canonical collection item per material, with routes in each applicable edition."""
from collections import defaultdict
from pathlib import Path
import re

BASE = 0x40000000
FAMILIES = {
    'smith': ('锻造石', list(range(10100, 10108)) + [10140]),
    'somber': ('失色锻造石', list(range(10160, 10168)) + [10200, 10168]),
    'grave': ('墓地铃兰', list(range(10900, 10910))),
    'ghost': ('灵依墓地铃兰', list(range(10910, 10920))),
}
# Item IDs in GoodsParam. Sets of two (stones) or three (gloveworts) share a bearing.
BEARINGS = {
    'smith': (8951, 2), 'somber': (8955, 2), 'grave': (8960, 3), 'ghost': (8963, 3),
}
BELL_ROUTES = [
    '从湖区东北岸进雷亚卢卡利亚结晶坑道，击败尽头的结晶人。',
    '从王城外围进入封印坑道，穿过赐福旁的幻影墙，打开通往升降机前的宝箱。',
    '离开洛德大升降机抵达萨米尔废墟，在废墟地窖开宝箱。',
    '在逐渐崩毁的法姆·亚兹拉击败神皮双人组。',
    '在盖利德的瑟利亚结晶坑道击败坠星兽。',
    '进入亚坛坑道，击败尽头的两名结晶人。',
    '前往巨人山顶的玛莉卡第一教堂，搜索教堂外的遗体。',
    '抵达法姆·亚兹拉的龙卷旁露台赐福，在旁边崖缘搜遗体。',
    '从龙教堂屋顶往下，经过鹰群和古龙，沿倒塌的石建筑过桥，搜礼拜堂内祭坛前的遗体。',
    '进入威达姆地下墓地，击败归树看门犬。',
    '在巨人山顶地下墓地击败腐烂树灵。',
    '从渐毁野兽墓（深处）往西南搭升降机，下到湖边，在亭子内拾取。',
    '从“永恒之城”诺克隆恩赐福出门，在庭院中央凉亭搜遗体。',
    '从“永恒之城”诺克史黛拉赐福往上走石阶，左转进银色泪滴守着的房间，开宝箱。',
    '从圣树底层赐福搭升降机上去，穿过教堂到墓园，在腐败眷属所在的墓碑旁拾取。',
]
SPECIAL = {
    10010: ('flask','圣杯瓶强化','增加红露滴、蓝露滴圣杯瓶共用的使用次数。初始共 4 次，在赐福选择「圣杯瓶」增加次数，最高共 14 次。',list(range(5,15)),[1,1,2,2,3,3,4,4,5,5]),
    10020: ('flask','圣杯瓶强化','在赐福选择「圣杯瓶」提升圣杯瓶的恢复量。红瓶与蓝瓶同步强化，最高 +12。',list(range(1,13)),[1]*12),
    2010000: ('blessing','DLC 庇佑材料','在幽影之地的赐福选择「幽影之地的庇佑」，提升幽影树庇佑，增加角色在幽影之地的攻击力与减伤率。最高 +20。',list(range(1,21)),[1]+[2]*8+[3]*11),
    2010100: ('blessing','DLC 庇佑材料','在幽影之地的赐福提升灵灰庇佑，增强召唤骨灰的攻击力与减伤率，并提高灵马的减伤率。最高 +10。',list(range(1,11)),[1,1,1,2,2,3,3,3,4,5]),
}

def add_materials(items, regions, fm, additem, slots):
    routes=defaultdict(list)
    root=Path(__file__).parent
    used=set()
    pickup_flags={}
    for line in (root/'material_pickup_flags.txt').read_text(encoding='utf8').splitlines():
        if line and not line.startswith('#'):
            ident,*flags=line.split()
            pickup_flags[ident]=list(map(int,flags))
    fixed=defaultdict(set)
    for s in slots:
        if s.get('Area','unknown')=='unknown' or set(s.get('Tags','').split())&{'norandom','tarnished'}:continue
        names={m[1] for d in s.get('DebugText',[]) if (m:=re.match(r'(.+?) - (?:lot|shop) \d+\[',d))}
        if len(names)==1 and any(' - lot ' in d for d in s.get('DebugText',[])):
            flag=int(s['Key'].split(':')[1])
            if flag>0:fixed[next(iter(names))].add(flag)
    # Some guaranteed boss lots also award other items. Only explicit route pairs may use those.
    all_lots=defaultdict(set)
    for s in slots:
        for d in s.get('DebugText',[]):
            if m:=re.match(r'(.+?) - lot \d+\[',d):all_lots[m[1]].add(int(s['Key'].split(':')[1]))
    for file in ('upgrade_routes.txt','flask_blessing_routes.txt'):
        for line in (root/file).read_text(encoding='utf8').splitlines():
            if not line.strip() or line.startswith('#'):continue
            f,grade,ref,r,place,directions,*qty = line.split('|')
            markers=ref.lstrip('~@').split(',')
            route=dict(id='mr-'+markers[0],part=regions[r]['part'],region=r,place=place,directions=directions,markers=markers)
            assert route['id'] not in used and all((m[0]=='D')==(route['part']=='dlc') for m in markers),line
            used.add(route['id'])
            if ref.startswith(('~','@')):route['landmark']=True
            if ref.startswith('@'):route['namedReference']=True
            if qty and qty[0]:route['quantity']=int(qty[0])
            if file=='upgrade_routes.txt':
                assert len(qty)==2 and qty[1] in {'pickup','gather','quest','drop','farm','shop','legacy'},line
                route['source']=qty[1]
                assert not (route['source']=='legacy' and not route.get('landmark')),line
            if 'quantity' in route:assert route['quantity']>0,line
            if flags:=pickup_flags.pop(markers[0],None):route['flags']=flags
            if route.get('source') in {'shop','farm','legacy'}:assert 'flags' not in route,line
            routes[f,int(grade)].append(route)
    def attach(e,f,key,title,description,**properties):
        rs=routes.pop((f,key))
        e.update(kind='material',subtype=title,material=dict(family=f,usage=description,routes=rs,**properties))
        e['locations']=[dict(region=r['region'],place=r['place']) for r in rs]
        flags=set(e.get('flags',[]))|fixed[e['enName']]
        for r in rs:
            expected=set(r.get('flags',[]))
            assert expected<=all_lots[e['enName']],(r['place'],expected-all_lots[e['enName']])
            flags.update(expected)
        if flags:e['flags']=sorted(flags)
        return rs
    for f,(title,goods) in FAMILIES.items():
        for rank,raw in enumerate(goods,1):
            e=additem(BASE+raw,'material','base',fm['goods','engus'][raw],'goods')
            final=rank==len(goods)
            meta=dict(rank=rank,final=final)
            if not final:
                first,size=BEARINGS[f];bell=first+(rank-1)//size
                bell_id='i-'+str(BASE+bell)
                assert bell_id in items,bell_id
                meta.update(bellId=bell_id,bellRoute=BELL_ROUTES[bell-8951])
            if f=='smith':
                msg='在铁匠处将普通武器从 +24 升至 +25，需要 1 块。' if final else f'普通武器升至 +{3*rank-2}、+{3*rank-1}、+{3*rank}，依次消耗同级锻造石 2、4、6 块，共 12 块。'
            elif f=='somber':msg=f'在铁匠处将特殊武器从 +{rank-1} 升至 +{rank}，需要 1 块。'
            else:msg=f'在圆桌厅堂找罗德莉卡调灵，将{"普通" if f=="grave" else "特殊"}骨灰从 +{rank-1} 升至 +{rank}，需要 1 朵。'
            rs=attach(e,f,rank,title,msg,**meta)
            assert {r['part'] for r in rs}=={'base','dlc'},e['name']
    for raw,(f,title,usage,levels,costs) in SPECIAL.items():
        e=items['i-'+str(BASE+raw)] # Preserve aliases, flags, and character manual marks.
        rs=attach(e,f,raw,title,usage,costs=[dict(target=t,amount=a) for t,a in zip(levels,costs)],costUnit='次' if raw==10010 else '+')
        assert all(r['part']==e['part'] for r in rs)
        obtainable=sum(r.get('quantity',1) for r in rs)
        assert obtainable>=sum(costs) if raw==10010 else obtainable==sum(costs),(raw,obtainable,sum(costs))
    assert not routes, list(routes)
    assert not pickup_flags, list(pickup_flags)
