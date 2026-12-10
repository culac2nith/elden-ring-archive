"""Smoke-test the locally built Windows ZIP from a clean directory with an empty save profile."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import argparse, json, os, re, socket, subprocess, time, urllib.request

def check(archive_path=None):
    root=Path(__file__).resolve().parents[1]
    catalog=json.loads((root/'data/collection.json').read_bytes())
    with TemporaryDirectory(prefix='elden-ring-package-') as td:
        with ZipFile(archive_path or root/'交界地典籍-全收集版.zip') as archive:
            assert archive.testzip() is None
            assert not any(n.endswith(('.co2','.sl2','.bak','/local-config.json')) or 'node_modules/' in n or '.catalog-cache/' in n for n in archive.namelist())
            archive.extractall(td)
        work=Path(td)/'交界地典籍'
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
        env={**os.environ,'PORT':str(port),'ER_NO_BROWSER':'1','APPDATA':td}
        base='http://127.0.0.1:'+str(port)
        client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with subprocess.Popen(['node','scripts/launch.mjs'],cwd=work,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL) as server:
            try:
                for _ in range(70):
                    try:html=client.open(base,timeout=1).read().decode();break
                    except OSError:time.sleep(.12)
                else:raise RuntimeError('The packaged site did not start')
                probe=urllib.request.Request(base+'/api/health',method='HEAD')
                with client.open(probe,timeout=4) as response:
                    assert re.fullmatch('[0-9a-f]{64}',response.headers.get('X-Archive-Revision',''))
                for url in re.findall(r'(?:src|href)="(/assets/[^"]+)"',html):
                    assert len(client.open(base+url,timeout=4).read())>100,url
                backgrounds=root/'assets/backgrounds'
                assert len(list(backgrounds.glob('*.webp')))==16
                for image in backgrounds.iterdir():
                    with client.open(base+'/assets/backgrounds/'+image.name,timeout=6) as response:
                        assert response.read()==image.read_bytes(),image.name
                for style in ('normal','italic'):
                    asset,=(work/'frontend/dist/assets').glob('gelasio-latin-'+style+'-*.woff2')
                    assert client.open(base+'/assets/'+asset.name,timeout=4).read()==asset.read_bytes(),style
                for part in ('ui','catalog'):
                    asset,=(work/'frontend/dist/assets').glob('archive-song-'+part+'-bold-*.woff2')
                    assert client.open(base+'/assets/'+asset.name,timeout=4).read()==asset.read_bytes(),part
                assert json.load(client.open(base+'/api/journal',timeout=6))['data']==catalog
                maps=json.load(client.open(base+'/assets/journal-map/index.json',timeout=4))
                for layer in ('overworld','underground','ashen','dlc'):
                    tile=client.open(base+'/assets/journal-map/'+layer+'/z6/7-8.webp',timeout=4).read()
                    assert tile[:4]==b'RIFF' and tile[8:12]==b'WEBP',layer
                assert all(r['id'] in maps['entries'] for e in catalog['entries'] if e.get('material') for r in e['material']['routes'])
                achievements=json.load(client.open(base+'/api/atlas/static',timeout=6))['data']['achievements']
                assert len(achievements)==42
                for entry in achievements:
                    name=entry['id']+'.webp'
                    with client.open(base+'/assets/achievements/'+name,timeout=4) as response:
                        assert response.headers.get_content_type()=='image/webp',name
                        assert response.read()==(root/'assets/achievements'/name).read_bytes(),name
                if os.name=='nt':
                    bat=subprocess.run([os.environ['ComSpec'],'/d','/c','call','启动交界地典籍.bat'],cwd=work,env=env,input=b'\r\n',capture_output=True,timeout=25)
                    assert bat.returncode==0 and base.encode() in bat.stdout
            finally:
                server.terminate();server.wait(timeout=10)
    print('Passed: clean archive, runnable launcher, matching catalogue, all material route maps and achievements.')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',type=Path)
    check(parser.parse_args().archive)
