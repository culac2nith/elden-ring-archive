"""Exercise journey, quest and ending UI with the browser offline during save imports."""
import argparse, contextlib, os, re, subprocess, tempfile
from pathlib import Path
from urllib.parse import urlparse
from test_pages import local_site, ROOT
from playwright.sync_api import expect, sync_playwright

def samples(folder):
    generate="""import {writeFileSync} from 'node:fs';import {join} from 'node:path';
import {buildSyntheticSave} from './backend/tests/fixtures.ts';
const slot=(slotIndex,ng,flags)=>({slotIndex,ng,flags,name:'Journey '+slotIndex,stats:[20,20,20,20,20,20,20,20],playtimeSeconds:10});
writeFileSync(join(process.argv[1],'current.co2'),buildSyntheticSave([slot(0,1,[51,3751]),slot(1,0,[50,120,9404]),slot(2,0,[50])]));
writeFileSync(join(process.argv[1],'old.co2.bak'),buildSyntheticSave([slot(0,0,[50,21,120])]));"""
    subprocess.run(['node','--input-type=module','-e',generate,str(folder)],cwd=ROOT,check=True)
    return folder/'current.co2',folder/'old.co2.bak'

def check(url,src,expected,older=None):
    host=urlparse(url).hostname
    assert host in ('127.0.0.1','localhost','culac2nith.github.io')
    with sync_playwright() as pw:
        exe=os.environ.get('CHROMIUM_EXECUTABLE') or next((str(p) for p in [
            Path(os.environ.get('ProgramFiles(x86)',''))/'Microsoft/Edge/Application/msedge.exe',
            Path(os.environ.get('ProgramFiles',''))/'Google/Chrome/Application/chrome.exe'] if p.is_file()),None)
        browser=pw.chromium.launch(executable_path=exe)
        ctx=browser.new_context(viewport={'width':1190,'height':830},service_workers='block')
        page=ctx.new_page();blocked=[];errors=[];offline=False
        def guard(route):
            r=route.request;u=urlparse(r.url)
            if offline or u.hostname!=host or r.method!='GET' or '/api/' in u.path:
                blocked.append((r.method,u.path));route.abort()
            else:route.continue_()
        ctx.route('**/*',guard);page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url,wait_until='networkidle')
        nav=page.get_by_role('navigation',name='主导航')
        def go(name):nav.get_by_role('button',name=re.compile(name)).click()
        def upload(path):page.locator('input[type=file]').set_input_files(str(path))
        def search(query):page.locator('.jr-search input').fill(query)
        def row(title):return page.locator('.jr-row').filter(has=page.locator('.jr-item-text strong',has_text=re.compile('^'+title+'$')))
        def expand(r):
            if r.locator('.jr-row-head').get_attribute('aria-expanded')!='true':r.locator('.jr-row-head').click()
        expect(page.locator('.jr-meter')).to_contain_text('2241')
        go('全成就');expect(page.locator('.jr-meter')).to_contain_text('42')
        ctx.set_offline(True);offline=True
        upload(src);expect(page.get_by_label('当前角色')).to_be_visible(timeout=30000)
        for n,ng,ending,quest in expected:
            go('全成就');sel=page.get_by_label('当前角色');sel.select_option(str(n-1));search('星星时代')
            q=row('星星时代');expect(q.locator('.jr-side-status')).to_contain_text(ending);expand(q)
            if ending=='存档已确认':expect(q.locator('.jr-ending-proof')).to_contain_text('结局')
            go('存档概览');expect(page.locator('.hero-meta-row')).to_contain_text(ng)
            go('全收集');search('Ranni the Witch');q=row('菈妮');expect(q.locator('.jr-side-status')).to_contain_text(quest)
        if older:
            go('全成就');upload(older);search('星星时代');q=row('星星时代')
            expect(q.locator('.jr-side-status')).to_contain_text('存档已确认')
            upload(src);expect(q.locator('.jr-side-status')).to_contain_text('其他存档已确认')
            expand(q);expect(q.locator('.jr-ending-proof')).to_contain_text('在一周目存档中读取')
        assert not blocked,blocked
        assert not errors,errors
        browser.close()
        print('Passed: overview journeys, ending evidence and current quests across slots. All imports ran offline.')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--live');p.add_argument('--save',type=Path)
    p.add_argument('--slot',action='append',help='1-based slot|journey label|ending status|quest status')
    args=p.parse_args()
    if args.save and (args.live or not args.slot):p.error('Use a local server and explicit expected slots for a personal save.')
    with tempfile.TemporaryDirectory() as td,(contextlib.nullcontext(args.live) if args.live else local_site()) as url:
        if args.save:check(url,args.save,[(int(n),j,e,q) for n,j,e,q in (s.split('|') for s in args.slot)])
        else:
            current,older=samples(Path(td))
            check(url,current,[(1,'二周目（NG+1）','待确认','已完成'),(2,'一周目','存档已确认','已完成'),(3,'一周目','待确认','待确认')],older)
