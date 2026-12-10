"""Create the runnable Windows archive, excluding caches, original notes, saves and local settings."""
import argparse
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZIP_DEFLATED

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output',type=Path,default=root/'交界地典籍-全收集版.zip')
out=parser.parse_args().output.resolve()
paths=['start.ps1','启动交界地典籍.bat','使用说明.md','local-config.example.json','.gitignore',
       'backend/package.json','backend/package-lock.json','backend/tsconfig.json',
       'frontend/package.json','frontend/package-lock.json','frontend/tsconfig.json','frontend/index.html','frontend/vite.config.ts']
for folder in ['data','assets','shared','licenses','scripts','backend/src','backend/tests','frontend/src','frontend/tests','frontend/dist']:
    paths.extend(p.relative_to(root).as_posix() for p in (root/folder).rglob('*')
                 if p.is_file() and '__pycache__' not in p.parts and p.suffix not in {'.pyc','.co2','.sl2','.bak','.log'})
if not (root/'frontend/dist/index.html').is_file():raise SystemExit('Build the frontend before packaging.')
with NamedTemporaryFile(dir=out.parent,prefix='.archive-',suffix='.tmp',delete=False) as temp:
    staging=Path(temp.name)
try:
    with ZipFile(staging,'w',compression=ZIP_DEFLATED,compresslevel=7) as archive:
        for name in sorted(set(paths)):archive.write(root/name,'交界地典籍/'+name)
    staging.replace(out)
finally:
    staging.unlink(missing_ok=True)
print(out.name,out.stat().st_size,'bytes')

