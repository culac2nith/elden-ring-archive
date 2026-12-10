"""Test a GitHub Pages project site. By default serve docs/ on loopback. Optional --live URL and local multi-slot saves."""
import argparse, contextlib, functools, http.server, json, os, re, subprocess, sys, threading
from pathlib import Path
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'.catalog-cache/pydeps'))
from playwright.sync_api import expect, sync_playwright

@contextlib.contextmanager
def local_site():
    prefix='/elden-ring-archive/'
    class Static(http.server.SimpleHTTPRequestHandler):
        def do_GET(self):
            if not self.path.startswith(prefix):
                self.send_error(404);return
            self.path='/'+self.path[len(prefix):];super().do_GET()
        def log_message(self,*args): pass
    handler=functools.partial(Static,directory=str(ROOT/'docs'))
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as site:
        thread=threading.Thread(target=site.serve_forever,daemon=True);thread.start()
        try:yield f'http://127.0.0.1:{site.server_port}{prefix}'
        finally:site.shutdown();thread.join()

def check_achievement_images(page):
    expected={a['id'] for a in json.loads((ROOT/'data/achievements.json').read_bytes())}
    images=page.locator('.jr-row-head img.jr-trophy-art')
    seen=set()
    while True:
        expect(images.first).to_be_visible()
        entries=images.evaluate_all("""async imgs => Promise.all(imgs.map(async img => {
            img.loading='eager';
            await img.decode();
            const rect=img.getBoundingClientRect();
            return [img.closest('article').id.slice('jr-row-'.length),new URL(img.currentSrc).pathname,
                img.naturalWidth,img.naturalHeight,rect.width,rect.height];
        }))""")
        for key,path,width,height,display_width,display_height in entries:
            assert key not in seen and path.endswith('/assets/achievements/'+key+'.webp'),(key,path)
            assert width==height==256 and display_width==display_height and 48<=display_width<=64,key
            seen.add(key)
        next_page=page.get_by_role('button',name='下一页',exact=True)
        if next_page.is_disabled():break
        next_page.click()
    assert seen==expected,(expected-seen,seen-expected)
    page.get_by_role('button',name='上一页',exact=True).click()

def check(url,saves):
    root=urlparse(url)
    assert root.hostname in ('127.0.0.1','localhost','culac2nith.github.io') and root.path.endswith('/elden-ring-archive/')
    with sync_playwright() as pw:
        exe=os.environ.get('CHROMIUM_EXECUTABLE') or next((str(p) for p in [
            Path(os.environ.get('ProgramFiles(x86)',''))/'Microsoft/Edge/Application/msedge.exe',
            Path(os.environ.get('ProgramFiles',''))/'Google/Chrome/Application/chrome.exe'] if p.is_file()),None)
        browser=pw.chromium.launch(executable_path=exe)
        ctx=browser.new_context(viewport={'width':1190,'height':820},reduced_motion='reduce')
        page=ctx.new_page();errors=[];unsafe=[];bad=[];requests=[]
        def record(req):
            u=urlparse(req.url)
            if u.scheme not in ('http','https'):return
            requests.append((req.method,u.path))
            if req.method!='GET' or u.netloc!=root.netloc or not u.path.startswith(root.path) or '/api/' in u.path:
                unsafe.append((req.method,u.path))
        def guard(route):
            req=route.request;u=urlparse(req.url)
            if req.method!='GET' or u.netloc!=root.netloc or '/api/' in u.path:
                unsafe.append((req.method,u.path));route.abort()
            else:route.continue_()
        ctx.route('**/*',guard);ctx.on('request',record)
        ctx.on('response',lambda r:bad.append((r.status,urlparse(r.url).path)) if r.status>=400 else None)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url,wait_until='domcontentloaded')
        nav=page.get_by_role('navigation',name='主导航')
        def module(label):nav.get_by_role('button',name=re.compile(label)).click()
        def find(q):page.locator('.jr-search input').fill(q)
        def button(q):return page.get_by_role('button',name=q,exact=True)
        expect(page.get_by_role('heading',name='全收集',exact=True)).to_be_visible(timeout=25000)
        expect(page.locator('.jr-meter')).to_contain_text('2280')
        find('Moonveil');expect(page.locator('.jr-row').first).to_contain_text('名刀月隐')
        button('黄金树幽影 DLC').click();expect(page.locator('.jr-meter')).to_contain_text('693')
        module('全成就');expect(page.get_by_role('heading',name='幽影之地没有独立的平台成就')).to_be_visible()
        button('游戏本体').click();expect(page.locator('.jr-meter')).to_contain_text('42')
        check_achievement_images(page)
        find('Bolt of Gransax');expect(page.locator('.jr-match')).to_contain_text('古兰桑克斯的雷电')
        module('交界地舆图');expect(page.locator('.roster-name').first).to_be_visible()
        expect(page.locator('img[src*="/maps/"]').first).to_be_visible()
        page.wait_for_function("document.querySelector('img[src*=\"/maps/\"]')?.naturalWidth > 0")
        module('存档概览');expect(page.get_by_role('button',name='刷新本机存档')).to_have_count(0)
        expect(page.get_by_role('button',name='AI 顾问')).to_have_count(0)
        module('全收集');before=len(requests)
        # Parse the selected bytes with all network access disabled, including the worker.
        ctx.set_offline(True)
        for f in saves:
            f=Path(f).resolve()
            native_src="""import {readFileSync} from 'node:fs'; import {parseSave} from './backend/src/saveParser.ts'; console.log(JSON.stringify(parseSave(readFileSync(process.argv[1])).characters.map(c=>[c.summary.slotIndex,c.summary.name,c.profileKey])));"""
            expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',native_src,str(f)],cwd=ROOT,encoding='utf8'))
            assert len(expected)>=2,'Use a multi-slot test save.'
            page.locator('input[type=file]').set_input_files(str(f))
            slot=page.get_by_label('当前角色');expect(slot).to_be_visible(timeout=30000)
            for idx,name,key in expected:
                expect(slot.locator(f'option[value="{idx}"]')).to_contain_text(name)
            find('Kenneth Haight');row=page.locator('.jr-row').filter(has_text='肯尼斯').first
            if row.locator('.jr-row-head').get_attribute('aria-expanded')!='true':row.locator('.jr-row-head').click()
            change=row.get_by_role('button',name='手动确认').first
            expect(change).to_be_enabled();change.click()
            old=slot.input_value();key=next(x[2] for x in expected if str(x[0])==old)
            fmt=(f.suffixes[-2] if f.suffix.lower()=='.bak' else f.suffix)[1:].lower()
            assert page.evaluate('(k)=>!!localStorage.getItem(k)','er.journal.v1.'+fmt+'.'+key)
            other=next(str(x[0]) for x in expected if str(x[0])!=old)
            slot.select_option(other);expect(slot).to_have_value(other)
            expect(row.get_by_role('button',name='撤销补记')).to_have_count(0)
            slot.select_option(old);expect(slot).to_have_value(old)
            row.get_by_role('button',name='撤销补记').first.click()
            print(f.suffix, len(expected), 'matching slots; browser and desktop identities agree.')
        assert len(requests)==before,(before,requests[before:])
        assert not (errors or unsafe or bad),(errors,unsafe,bad)
        browser.close();print('Passed: project subpath, modules, maps, two editions and browser-only progress.')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--live');p.add_argument('saves',nargs='*');args=p.parse_args()
    with (contextlib.nullcontext(args.live) if args.live else local_site()) as base:check(base,args.saves)
