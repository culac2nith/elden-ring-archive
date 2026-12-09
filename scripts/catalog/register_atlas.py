"""Calibrate regional atlas crops against the pinned native map (optional OpenCV and NumPy).
Run map_art.py first to cache the source ZIP. Coordinates use the same 0..256 plane as Leaflet.
The p95 error is measured in pixels of the original regional image.
"""
from pathlib import Path
import sys,json,io,zipfile,math
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'.catalog-cache/map-clarity/python'))
import cv2
cv2.setNumThreads(3);cv2.setRNGSeed(423)
z=zipfile.ZipFile(ROOT/'.catalog-cache/er-guide-7f24d64d3631ef4d549f56b42d4c3e3817a269fa.zip')
prefix=z.namelist()[0].split('/')[0]+'/public/tiles/'
db=json.loads((ROOT/'assets/journal-map/index.json').read_bytes());regs=json.loads((ROOT/'data/regions.json').read_bytes())
sift=cv2.SIFT_create(nfeatures=15000,contrastThreshold=.022,edgeThreshold=13)
matcher=cv2.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=60))
def sheet(layer,lev,bb):
 unit=256/(2**lev)
 x0,y0=max(0,math.floor(bb[0]/unit)),max(0,math.floor(bb[1]/unit))
 x1,y1=min(2**lev,math.ceil(bb[2]/unit)),min(2**lev,math.ceil(bb[3]/unit))
 im=Image.new('L',((x1-x0)*256,(y1-y0)*256))
 for y in range(y0,y1):
  for x in range(x0,x1):
   tile=Image.open(io.BytesIO(z.read(f'{prefix}{layer}/{lev}/{x}/{y}.webp')));im.paste(tile.convert('L'),((x-x0)*256,(y-y0)*256))
 return np.array(im),(x0*256,y0*256)
def estimate(q,layer,lev,bb):
 part,offset=sheet(layer,lev,bb)
 qk,qd=sift.detectAndCompute(q,None);tk,td=sift.detectAndCompute(part,None)
 pairs=[a for a,b in matcher.knnMatch(qd,td,k=2) if a.distance<.79*b.distance]
 if len(pairs)<8:return None
 src=np.float32([qk[m.queryIdx].pt for m in pairs]);dest=np.float32([tk[m.trainIdx].pt for m in pairs])+np.float32(offset)
 mat,mask=cv2.estimateAffine2D(src,dest,method=cv2.RANSAC,ransacReprojThreshold=2.6,maxIters=12000,confidence=.999,refineIters=12)
 if mat is None:return None
 keep=mask[:,0].astype(bool);a,b=src[keep],dest[keep];scl=2**lev
 # Game maps here are north-up; solve each axis independently to keep the full percentage overlay aligned.
 (ax,bx),(ay,by)=[np.linalg.lstsq(np.stack([a[:,k],np.ones(len(a))],axis=1),b[:,k],rcond=None)[0] for k in range(2)]
 if ax<=0 or ay<=0:return None
 errs=np.linalg.norm(a*[ax,ay]+[bx,by]-b,axis=1)/((ax+ay)/2)
 h,w=q.shape
 bounds=[bx/scl,by/scl,(bx+ax*w)/scl,(by+ay*h)/scl]
 return dict(layer=layer,box=[round(v,6) for v in bounds],matches=int(len(a)),p95=round(float(np.percentile(errs,95)),3),span=[round(float(v),2) for v in np.ptp(a,axis=0)/[w,h]],z=lev)
results={}
for reg in regs:
 id=reg['id'];q=np.array(Image.open(ROOT/reg['mapImageUrl'].lstrip('/')).convert('L'));layer='underground' if id=='underground' else 'overworld'
 bb=db['regions'].get(id,{}).get(layer,db['bounds'][layer])
 if id=='mountaintops':bb=[121,32,192,115]
 bb=[bb[0]-10,bb[1]-10,bb[2]+10,bb[3]+10]
 levels=[4,5] if id not in ('underground','leyndell','farum_azula') else ([3,4] if id=='underground' else [5,6])
 best=None
 for lev in levels:
  res=estimate(q,layer,lev,bb)
  if res and (not best or res['matches']>best['matches']):best=res
  if best and best['matches']>=60 and best['p95']<2:break
 if best:results[id]=best
 print(id,best,flush=True)
assert len(results)==len(regs)
assert all(r['matches']>=70 and min(r['span'])>=.55 and r['p95']<2.5 for r in results.values()), 'Inspect mismatched terrain before updating frames'
(ROOT/'shared/atlasFrames.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf8')
