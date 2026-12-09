"""Prepare a low-zoom overview and offline high-resolution tiles for each map layer."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import io, shutil, tempfile, urllib.request, zipfile
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
REV='7f24d64d3631ef4d549f56b42d4c3e3817a269fa'
LAYERS=('overworld','underground','ashen','dlc')
CACHE=ROOT/'.catalog-cache'
OUT=ROOT/'assets/journal-map'

def main():
    CACHE.mkdir(exist_ok=True)
    archive=CACHE/('er-guide-'+REV+'.zip')
    if not archive.exists():
        with urllib.request.urlopen('https://codeload.github.com/aether-auto/er-guide/zip/'+REV,timeout=120) as src, tempfile.NamedTemporaryFile(dir=CACHE,delete=False) as tmp:
            shutil.copyfileobj(src,tmp)
        Path(tmp.name).replace(archive)
    with zipfile.ZipFile(archive) as z:
        prefix=z.namelist()[0].split('/')[0]+'/public/tiles/'
        def combine(layer,zlevel,left,top,n):
            canvas=Image.new('RGB',(n*256,n*256))
            for y in range(n):
                for x in range(n):
                    with Image.open(io.BytesIO(z.read(f'{prefix}{layer}/{zlevel}/{left+x}/{top+y}.webp'))) as tile:
                        canvas.paste(tile,(x*256,y*256))
            return canvas
        for layer in LAYERS:
            folder=OUT/layer;folder.mkdir(exist_ok=True,parents=True)
            combine(layer,2,0,0,4).save(folder/'overview.webp','WEBP',quality=88,method=4)
            def detail(pos):
                x,y=pos
                im=combine(layer,5,x*4,y*4,4)
                im.save(folder/f'{x}-{y}.webp','WEBP',quality=84,method=4)
            with ThreadPoolExecutor(4) as pool:list(pool.map(detail,((x,y) for x in range(8) for y in range(8))))
            print(layer,'ready',flush=True)
    print('Map asset size in MiB',round(sum(p.stat().st_size for p in OUT.rglob('*.webp'))/1048576,1))
if __name__=='__main__': main()
