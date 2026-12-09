"""Build the local map pyramid from the pinned native zoom levels, without upscaling."""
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
        def mosaic(paths):
            # Four adjacent native tiles per side. Never resample the cartography.
            result=Image.new('RGB',(1024,1024))
            for i,path in enumerate(paths):
                with Image.open(io.BytesIO(z.read(path))) as tile:result.paste(tile,((i%4)*256,(i//4)*256))
            return result
        for layer in LAYERS:
            folder=OUT/layer;folder.mkdir(exist_ok=True,parents=True)
            for level,quality in [(2,88),(4,90),(5,84),(6,92)]:
                n=2**(level-2)
                dest=folder if level in (2,5) else folder/f'z{level}'
                dest.mkdir(exist_ok=True)
                # Identical ocean blocks share an encode, including on a clean build.
                jobs={}
                for y in range(n):
                    for x in range(n):
                        names=tuple(f'{prefix}{layer}/{level}/{x*4+u}/{y*4+v}.webp' for v in range(4) for u in range(4))
                        signature=tuple((z.getinfo(k).CRC,z.getinfo(k).file_size) for k in names)
                        targets=jobs.setdefault(signature,(names,[]))[1]
                        targets.append(dest/('overview.webp' if level==2 else f'{x}-{y}.webp'))
                def bake(job):
                    names,paths=job
                    with mosaic(names) as img, io.BytesIO() as out:
                        img.save(out,'WEBP',quality=quality,method=4)
                        blob=out.getvalue()
                        for p in paths:p.write_bytes(blob)
                with ThreadPoolExecutor(6) as pool:list(pool.map(bake,jobs.values()))
                print(layer,'zoom',level,'ready',flush=True)
    print('Map imagery in MiB',round(sum(p.stat().st_size for p in OUT.rglob('*.webp'))/1048576,1))
if __name__=='__main__':main()
