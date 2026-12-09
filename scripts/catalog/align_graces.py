"""Place the atlas's selected warp points using the same evidence as the collection map."""
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8-sig'))


def key(name):
    name = name.lower().removesuffix(' (ashen)').replace("spiritcaller's cave", 'spiritcaller cave')
    return re.sub('[^a-z0-9]', '', name)


def main():
    graces = read('data/graces.json')
    frames = read('shared/atlasFrames.json')
    index = read('assets/journal-map/index.json')
    catalogue = defaultdict(list)
    for e in read('data/collection.json')['entries']:
        if e['kind'] == 'grace' and e['part'] == 'base':
            catalogue[key(e['enName'])].append(e)
    for g in graces:
        candidates = catalogue[key(g['enName'])]
        if len(candidates) > 1:
            candidates = [e for e in candidates if e['locations'][0]['region'] == g['regionId']]
        if len(candidates) > 1 and g['regionId'] == 'leyndell':
            ashen = g['enName'].endswith(' (Ashen)')
            candidates = [e for e in candidates if (e['locations'][0]['place'] == '灰城罗德尔') == ashen]
        assert len(candidates) == 1, g['enName']
        e, = candidates
        flag, = e['flags']
        frame = frames[g['regionId']]
        layer = 'ashen' if g['id'].startswith('grace_leyndell_ashen_') else frame['layer']
        points = [index['points'][p['p']] for p in index['entries'][e['id']] if p['k'] == 'pin']
        (_, x, y, _), = [p for p in points if p[0] == layer and p[3:] == ['grace']]
        l, t, r, b = frame['box']
        assert l <= x <= r and t <= y <= b, (g['enName'], x, y)
        g.update(eventFlagId=flag, x=round(100*(x-l)/(r-l), 4), y=round(100*(y-t)/(b-t), 4))
    assert len(graces) == len({g['eventFlagId'] for g in graces})
    (ROOT / 'data/graces.json').write_text(json.dumps(graces, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
    print(f'Checked {len(graces)} unique warp flags and mapped each one to a recorded Site of Grace.')


if __name__ == '__main__':
    main()
