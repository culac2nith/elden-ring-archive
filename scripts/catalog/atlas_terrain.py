"""Compile walking costs from the calibrated atlas data. Requires NumPy and Pillow.

No game installation or save data is used. This is a 2D approximation, not a
collision mesh. Each 4x4 sample block in a level 5 tile is one navigation cell.
The corrections below are in the source tile's local 1024x1024 coordinate system.
"""
import json
import math
from pathlib import Path
import struct
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MAP = ROOT / "assets" / "journal-map"
OUT = ROOT / "frontend" / "src" / "art" / "routes"
SCALE = 8
TILE = 32 * SCALE

# Traced from the corresponding level 5 tiles. First close continuous edges,
# then cut narrow corridors at bridges and gates. Positions outside 0..1024
# allow a contour to continue into the next tile without a seam.
PASSES = {
    "overworld": [
        # Stormveil ramparts, main gate and approach
        (2, 5, [
            [(590,433),(598,395),(676,330),(723,361),(759,438),(782,515),(784,608),(814,627)],
            [(651,489),(657,558),(671,610),(661,648),(709,692),(748,725),(795,710),(813,685),(828,655)],
            [(843,517),(874,550),(896,600),(903,735),(859,733),(825,714)],
        ], [
            [(669,531),(684,545),(689,609),(679,635),(695,662),(736,676)],
            [(913,735),(864,729),(825,711),(800,695),(776,668),(750,630)],
            [(816,623),(873,599),(918,584),(994,545),(1088,494)],
        ]),
        # Stormgate, Murkwater ravine and Saintsbridge. The stream below the
        # bridge is a separate elevation, never a crossing through the rim.
        (3, 5, [
            [(15,910),(92,938),(139,866),(158,805),(225,780),(278,786),(311,749),(352,731),(404,704)],
            [(197,821),(251,827),(279,870),(316,902),(389,959)],
            [(437,390),(424,492),(435,584),(466,679),(442,784),(455,876),(438,954),(432,1018)],
            [(734,518),(745,599),(805,628),(885,625),(925,598),(996,667)],
            [(691,555),(648,657),(614,680),(580,684),(542,720),(490,731)],
            [(501,815),(539,782),(591,742),(625,735),(683,683),(789,660),(892,653)],
        ], [
            [(645,521),(680,533),(710,487),(744,479)],
            [(153,917),(182,860),(189,825),(149,791),(95,762),(50,750)],
            [(298,506),(357,490),(465,501),(524,490),(602,492)],
            [(322,906),(360,947),(407,970),(471,973),(510,966),(543,1000)],
        ]),
        # Bridge of Sacrifice and the eastern cliffs of the Weeping Peninsula
        (3, 6, [
            [(67,239),(176,252),(303,297),(367,339),(440,411),(516,466),(577,437),(667,431),(856,469)],
            [(481,73),(466,175),(432,199),(356,219),(316,195),(281,137)],
            [(728,468),(712,514),(735,615),(721,673),(658,728),(606,742)],
            [(554,458),(530,510),(536,538),(591,558),(616,542)],
        ], [
            [(585,292),(617,354),(647,418),(671,475),(665,521),(623,573),(611,645)],
            [(336,574),(438,602),(531,600),(599,581),(640,552)],
        ]),
        # Impassable Greatbridge to Redmane Castle
        (4, 6, [
            [(732,-158),(743,-80),(748,8),(759,83),(747,158),(764,278)],
            [(900,63),(910,148),(944,175),(998,168),(1002,82),(974,78)],
        ], [[(642,126),(725,128),(800,129),(847,107),(911,76)]]),
        # Leyndell outer/inner walls and their road openings
        (2, 3, [
            [(759,142),(1001,143),(1081,152),(1128,82)],
            [(761,219),(1002,219),(1101,221),(1182,137)],
            [(408,467),(440,495),(484,526),(502,570),(586,578),(614,642),(683,679)],
        ], [[(586,237),(665,199),(791,184),(995,182),(1088,181)]]),
        (3, 3, [
            [(306,-29),(329,41),(347,116),(352,199),(387,295),(432,346),(499,415)],
            [(593,-20),(612,63),(659,116),(720,178),(746,264)],
            [(74,360),(52,267),(48,183),(54,124),(78,11)],
        ], [
            [(-100,184),(125,183),(173,182)],
            [(413,350),(469,310),(514,247),(605,184),(685,105),(729,69)],
            [(502,321),(581,284),(648,285),(728,239)],
        ]),
    ],
    # The buried lower streets of the capital differ from its earlier state.
    "ashen": [
        (3, 3, [
            [(376,2),(345,93),(344,185),(362,284),(416,356)],
            [(735,107),(690,144),(601,195),(539,210),(471,274)],
            [(508,328),(544,282),(606,269),(683,298)],
        ], [
            [(661,144),(615,176),(571,215),(596,262),(633,302),(662,341)],
            [(663,342),(700,306),(730,284),(765,316)],
        ]),
    ],
    "dlc": [
        # Ellac Greatbridge across the Gravesite Plain ravine, and the
        # western causeway towards the Tower Settlement.
        (3, 4, [
            [(442,95),(449,152),(487,219),(457,272),(470,359),(530,406),(565,506),(621,536),(671,637),(705,753),(751,902),(744,1024)],
            [(367,119),(397,187),(389,245),(351,337),(378,443),(447,504),(465,542)],
            [(258,160),(323,162),(346,241),(339,281),(307,308),(266,380)],
            [(99,434),(176,496),(220,504),(298,573),(331,663),(320,745)],
        ], [
            [(98,436),(139,439),(166,452),(198,447),(220,408)],
            [(470,579),(506,523),(594,397),(618,358),(650,345)],
            [(91,502),(162,566),(233,619),(266,607),(316,590),(365,585)],
            [(303,592),(359,532),(381,459),(409,408),(399,324)],
        ]),
    ],
    "underground": [
        # Siofra aqueduct and Nokron causeway. Keep the dark gap between
        # Mohgwyn Palace and Siofra closed even where both banks are visible.
        (4, 5, [
            [(418,455),(443,572),(447,738),(431,811),(386,917)],
        ], [
            [(6,893),(132,699),(217,578)],
            [(91,493),(194,555),(273,574),(332,604)],
            [(37,515),(72,562),(76,647),(17,652)],
        ]),
        # Deeproot Depths, entry to the Prince of Death's Throne.
        (3, 2, [], [
            [(668,1048),(666,1015),(660,976),(672,950),(677,908)],
            [(654,956),(678,936),(710,927),(743,932),(761,902)],
        ]),
        # Ainsel River follows a thin, blue-grey channel at the tile boundary.
        (2, 4, [], [
            [(75,-41),(94,25),(108,54),(162,72),(225,95),(309,121),(365,97)],
            [(107,57),(80,78),(65,58),(73,-65)],
        ]),
    ],
}


def trace(grid, origin, points, radius, value):
    """Rasterise thick line segments using distance from each cell centre."""
    for start, end in zip(points, points[1:]):
        a, b = (np.array(p, dtype=float)/4 + origin for p in (start, end))
        x0,y0 = np.maximum(0, np.floor(np.minimum(a,b)-radius)).astype(int)
        x1,y1 = np.minimum(grid.shape[::-1], np.ceil(np.maximum(a,b)+radius)).astype(int)
        if x0 >= x1 or y0 >= y1:
            continue
        y,x = np.ogrid[y0:y1,x0:x1]
        x,y = x+.5-a[0], y+.5-a[1]
        dx,dy = b-a
        t = np.clip((dx*x+dy*y)/max(1e-6,dx*dx+dy*dy),0,1)
        grid[y0:y1,x0:x1][(x-dx*t)**2+(y-dy*t)**2 <= radius**2] = value


def tile_stats(file):
    with Image.open(file) as im:
        rgb = np.asarray(im, dtype=np.float32)[:,:,:3]
    # Dark, continuous hatching denotes scarps and heavy linear outlines.
    # Compare against the local parchment rather than a global brightness
    # threshold, since the base game, DLC and caves have different palettes.
    samples = rgb.reshape(TILE,4,TILE,4,3)
    red,green,blue = samples.mean(axis=(1,3)).transpose(2,0,1)
    light = samples[:,:,:,:,0]*.3 + samples[:,:,:,:,1]*.6 + samples[:,:,:,:,2]*.1
    return np.stack((red,green,blue,light.min(axis=(1,3)),light.max(axis=(1,3))))


def surface(layer, box):
    l,t,r,b = box
    stats = np.empty((5,(b-t)*SCALE,(r-l)*SCALE), dtype=np.float32)
    for j in range(t//32, math.ceil(b/32)):
        for i in range(l//32, math.ceil(r/32)):
            x,y = (i*32-l)*SCALE,(j*32-t)*SCALE
            dx,dy = max(0,-x),max(0,-y)
            dest = stats[:,y+dy:y+TILE,x+dx:x+TILE]
            dest[:] = tile_stats(MAP/layer/f"{i}-{j}.webp")[:,dy:dy+dest.shape[1],dx:dx+dest.shape[2]]
    red,green,blue,low,high = stats
    mean = red*.3+green*.6+blue*.1
    around = np.pad(mean,2,mode='edge')
    offsets = [around[2+y:2+y+mean.shape[0],2+x:2+x+mean.shape[1]] for x,y in
               ((-2,0),(2,0),(0,-2),(0,2),(-1,-1),(1,-1),(1,1),(-1,1))]
    local = sum(offsets)/len(offsets)
    rim = np.maximum.reduce(offsets)-mean
    contrast = (local-low)/(local+16)
    cost = np.full(mean.shape,3,dtype=np.uint8)
    cost[(high-low<35)&(mean>=local+5)] = 2
    cost[(mean>local+17)&(mean>115)&(high-low<35)] = 1
    cost[contrast>.36] = 5
    cost[contrast>.53] = 8
    cost[(rim>38)&(contrast>.45)] = 10
    cost[(contrast>.65)&(rim>34)] = 12
    cost[((contrast>.71)&(rim>50)) | ((mean<local*.61)&(rim>40))] = 14
    # Sea hatching and dark voids are expensive. Shallow lakes are not
    # unconditionally blocked. Explicit barriers (15) cannot be snapped across.
    grey = (abs(red-blue)<18)&(abs(green-red)<10)
    if layer=='underground':
        cost[grey&(mean<70)] = 14
        cost[(mean<46)&(high-low<12)] = 14
        cost[(mean<41)&(high-low<9)&(abs(local-mean)<3)] = 15
    elif layer in ('dlc','overworld'):
        cost[grey&(mean<152)] = np.maximum(cost[grey&(mean<152)],11)
        sea = grey&(mean<147)&(mean>49)
        # Liurnia's lake bed is traversable, unlike the sea to its west.
        if layer == 'overworld':
            yy, xx = np.ogrid[:len(sea),:sea.shape[1]]
            shallow = ((xx/SCALE+l-59)/13)**2 + ((yy/SCALE+t-136)/21)**2 < 1
            cost[shallow & grey & (mean>55)] = 5
            sea[shallow] = False
        padded = np.pad(sea, 1)
        interior = sum(p.astype(np.uint8) for p in (
            padded[i:i+len(sea),j:j+sea.shape[1]] for i in range(3) for j in range(3)))
        cost[sea&(interior>=8)] = 14
    walls = PASSES[layer]
    for i,j,blocks,roads in walls:
        offset = np.array([i*32-l,j*32-t])*SCALE
        for line in blocks:
            trace(cost,offset,line,1.25,15)
    for i,j,blocks,roads in walls:
        offset = np.array([i*32-l,j*32-t])*SCALE
        for line in roads:
            trace(cost,offset,line,1.75,1)
    return cost


def main():
    OUT.mkdir(exist_ok=True,parents=True)
    for layer,box in json.loads((MAP/'index.json').read_bytes())['bounds'].items():
        grid = surface(layer,box)
        h,w = grid.shape
        header = struct.pack('<4sBBBBHH',b'ERW1',box[0],box[1],SCALE,0,w,h)
        payload = ((grid[:,::2]<<4)|grid[:,1::2]).tobytes()
        (OUT/(layer+'.bin')).write_bytes(header+payload)
        print(layer,w,h,len(payload),'blocked',round((grid>=14).mean(),3),flush=True)


if __name__=='__main__':
    main()
