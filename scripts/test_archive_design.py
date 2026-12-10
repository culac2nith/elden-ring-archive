"""Exercise the archive UI on Pages and on an isolated local server. No player files required."""
import argparse
import contextlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import urlparse

from test_pages import ROOT, expect, local_site, sync_playwright


@contextlib.contextmanager
def desktop_site(save=None):
    # Use a separate app-data directory and config file for every run.
    code = """import {createBackend} from './backend/src/server.ts';
import {join} from 'node:path';
const dir=process.argv[1];
const s=createBackend({appData:dir,configFile:join(dir,'settings.json')});
s.listen(0,'127.0.0.1',()=>console.log(s.address().port));"""
    with tempfile.TemporaryDirectory() as temp:
        if save is not None:
            folder=Path(temp)/'EldenRing'/'76561198000001000'
            folder.mkdir(parents=True)
            shutil.copy2(save,folder/'ER0000.co2')
        with subprocess.Popen(
            ['node', '--input-type=module', '-e', code, temp],
            cwd=ROOT, env={**os.environ, 'APPDATA':temp,'ER_NO_BROWSER':'1'}, stdout=subprocess.PIPE, text=True
        ) as server:
            try:
                port = int(server.stdout.readline().strip())
                yield 'http://127.0.0.1:'+str(port)
            finally:
                server.terminate()
                server.wait(timeout=10)


def chromium(pw):
    exe = os.environ.get('CHROMIUM_EXECUTABLE') or next((str(p) for p in (
        Path(os.environ.get('ProgramFiles(x86)',''))/'Microsoft/Edge/Application/msedge.exe',
        Path(os.environ.get('ProgramFiles',''))/'Google/Chrome/Application/chrome.exe') if p.is_file()), None)
    return pw.chromium.launch(executable_path=exe)


def check_header_alignment(page, overview_title='存档概览'):
    size=page.viewport_size
    nav=page.get_by_role('navigation',name='主导航')
    previous=nav.locator('button[aria-current="page"] > span').first.inner_text()
    for width,height in ((1440,900),(768,820),(390,844),(320,650),(844,390)):
        page.set_viewport_size({'width':width,'height':height})
        reference=None
        for name in ('全成就','交界地舆图','存档概览','全收集'):
            nav.get_by_role('button',name=re.compile('^'+re.escape(name))).click()
            expect(page.get_by_role('heading',level=1)).to_have_text(overview_title if name=='存档概览' else name)
            page.evaluate('document.fonts.ready')
            layout=page.evaluate("""()=>['.archive-cover','.cover-heading h1','.cover-heading [lang=en]','.cover-description','.cover-actions']
              .map(selector=>{const el=document.querySelector(selector), b=el.getBoundingClientRect(), s=getComputedStyle(el);
                return [selector.includes('lang')?0:Math.round(b.x),Math.round(b.y),Math.round(b.height),
                    s.fontFamily,s.fontSize,s.fontWeight,s.fontStyle]})""")
            assert reference is None or layout==reference,(width,name,layout,reference)
            reference=layout
            # Switching away from a scrolled list must open the next feature at its header.
            page.locator('.view-panel').evaluate('e=>e.scrollTop=e.scrollHeight')
    page.set_viewport_size(size)
    nav.get_by_role('button',name=re.compile('^'+re.escape(previous))).click()
    page.locator('.view-panel').evaluate('e=>e.scrollTop=0')


def check_scenery(page, image):
    scene = page.locator('.world-landscape')
    expect(scene).to_have_attribute('src',re.compile(image))
    scene.evaluate('(img)=>img.decode()')
    assert scene.evaluate("""img=>{
        const r=img.getBoundingClientRect();
        return img.naturalWidth>0 && img.alt==='' && getComputedStyle(img).objectFit==='cover'
          && img.currentSrc.endsWith('.webp') && getComputedStyle(img.closest('.world-scenery')).position==='fixed'
          && Math.abs(r.x)<1 && Math.abs(r.y)<1 && Math.abs(r.width-innerWidth)<1 && Math.abs(r.height-innerHeight)<1;
    }"""),page.viewport_size
    expect(page.locator('.cover-plate, .brand-sigil, .record-stamp, .brand svg, .archive-cover img')).to_have_count(0)
    expect(page.locator('link[rel~="icon"]')).to_have_attribute('href','data:,')


def check_pages(url, pictures):
    parsed = urlparse(url)
    assert parsed.hostname in ('127.0.0.1','localhost','culac2nith.github.io')
    with sync_playwright() as pw, chromium(pw) as browser:
        ctx=browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
        page=ctx.new_page()
        bad=[]
        def route(r):
            u=urlparse(r.request.url)
            if u.netloc!=parsed.netloc or r.request.method!='GET' or '/api/' in u.path:
                bad.append((r.request.method,u.path))
                r.abort()
            else:
                r.continue_()
        ctx.route('**/*',route)
        page.on('pageerror',lambda e:bad.append(str(e)))
        page.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
        page.goto(url,wait_until='networkidle')
        nav=page.get_by_role('navigation',name='主导航')
        def go(label):
            button=nav.get_by_role('button',name=label,exact=True)
            button.click()
            expect(button).to_have_attribute('aria-current','page')
        def shot(name):
            if pictures:
                pictures.mkdir(parents=True,exist_ok=True)
                page.mouse.move(0,0)
                page.screenshot(path=str(pictures/(name+'.png')),animations='disabled')
        def contained():
            for selector in ('.view-panel','.jr-main','.overview-inner','.atlas-inner'):
                for l in page.locator(selector).all():
                    assert l.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'), (selector,page.viewport_size)
        expect(page.get_by_role('heading',level=1,name='全收集')).to_be_visible()
        check_header_alignment(page)
        def english_type(selector):
            item=page.locator(selector).first
            expect(item).to_be_visible()
            assert item.evaluate("e=>getComputedStyle(e).fontFamily.split(',')[0]==='Georgia'"), selector
        english_type('.brand-sub')
        english_type('.cover-heading [lang=en]')
        english_type('.jr-item-meta [lang=en]')
        assert page.evaluate("""async()=>{const a=await document.fonts.load('700 24px "Archive Song"','全收集');return a.length>0&&a[0].status==='loaded';}""")
        for w in (1440,1024,768,390,320):
            page.set_viewport_size({'width':w,'height':844 if w<500 else 900})
            contained()
            check_scenery(page,'bg-snow-bridge')
            if w==1440:shot('全收集-桌面')
            if w==390:shot('全收集-手机')
        panel=page.locator('.jr-panel')
        panel.evaluate('(el)=>el.scrollTop=el.scrollHeight')
        assert panel.evaluate('(el)=>el.scrollTop>window.innerHeight')
        check_scenery(page,'bg-snow-bridge')
        panel.evaluate('(el)=>el.scrollTop=0')
        page.set_viewport_size({'width':1360,'height':900})
        search=page.locator('.jr-search input')
        page.keyboard.press('/')
        expect(search).to_be_focused()
        search.fill('Moonveil')
        trigger=page.locator('.jr-row').filter(has_text='名刀月隐').locator('.jr-quick-map').first
        trigger.click()
        dialog=page.get_by_role('dialog',name=re.compile('名刀月隐'))
        expect(dialog).to_be_visible()
        expect(dialog.locator('.jm-symbol').first).to_be_visible()
        dialog.locator('.leaflet-image-layer').first.evaluate('(i)=>i.decode()')
        shot('条目地图')
        page.keyboard.press('/')
        assert dialog.evaluate('(d)=>d.contains(document.activeElement)')
        page.keyboard.press('Escape')
        expect(trigger).to_be_focused()
        search.focus()
        page.keyboard.insert_text('/')
        expect(search).to_have_value('Moonveil/')
        page.get_by_label('清空检索').click()
        expect(search).to_have_value('')
        page.get_by_role('button',name='永恒星空').click()
        page.reload(wait_until='networkidle')
        expect(page.locator('html')).to_have_attribute('data-theme','eternal')
        expect(page.get_by_role('button',name='永恒星空')).to_have_attribute('aria-pressed','true')
        go('全成就')
        english_type('.cover-heading [lang=en]')
        english_type('.jr-item-meta [lang=en]')
        check_scenery(page,'bg-eternal-city')
        for label in ('存档概览','交界地舆图'):
            go(label)
            for w in (768,390,320):
                page.set_viewport_size({'width':w,'height':844});contained();check_scenery(page,'bg-eternal-city')
        stage=page.locator('.map-stage')
        english_type('.cover-atlas [lang=en]')
        initial=page.locator('.map-plane').evaluate('(e)=>e.clientWidth')
        stage.focus();stage.press('+')
        expect(page.locator('.map-plane')).to_have_attribute('data-zoom','1.25')
        assert abs(page.locator('.map-plane').evaluate('(e)=>e.clientWidth')-initial*1.25)<=2
        stage.press('ArrowDown')
        expect(page.locator('.map-plane')).to_have_attribute('style',re.compile('-36px'))
        stage.press('Home')
        expect(page.locator('.map-plane')).to_have_attribute('data-zoom','1')
        assert page.locator('.map-plane').evaluate('(e)=>e.clientWidth')==initial
        switches=page.locator('.map-toggle-btn')
        switches.first.click()
        expect(stage.locator('.marker-boss')).to_have_count(0)
        switches.first.click()
        stage.locator('.marker-boss').first.focus()
        stage.locator('.marker-boss').first.press('Enter')
        expect(page.locator('.tactic-title')).to_be_visible()
        page.get_by_role('button',name='查看攻略').click()
        expect(page.locator('.tactic-title')).to_be_focused()
        assert not bad,bad[:8]
    print('Passed full-window scenery across themes and scrolling, text-only branding, 320–1440px layouts, search, maps and focus.')


def check_desktop(url):
    with sync_playwright() as pw, chromium(pw) as browser:
        p=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
        p.goto(url)
        expect(p.get_by_role('heading',name='尚未导入角色')).to_be_visible()
        for theme in ('雪原云海','永恒星空'):
            p.get_by_role('button',name=theme).click()
            check_scenery(p,'bg-snow-bridge' if theme=='雪原云海' else 'bg-eternal-city')
            opener=p.get_by_role('button',name='AI 顾问')
            opener.click()
            drawer=p.get_by_role('dialog',name='AI 攻略顾问')
            expect(drawer).to_be_visible()
            settings=drawer.get_by_role('button',name='配置 Codex 路径')
            settings.click()
            dialog=p.get_by_role('dialog',name='本地路径配置')
            expect(dialog).to_be_visible()
            assert dialog.evaluate('(d)=>d.scrollWidth<=d.clientWidth')
            for _ in range(7):
                p.keyboard.press('Tab')
                assert dialog.evaluate('(d)=>d.contains(document.activeElement)||document.activeElement===document.body')
            p.keyboard.press('Escape')
            expect(settings).to_be_focused()
            p.keyboard.press('Escape')
            expect(opener).to_be_focused()
    print('Passed local-only advisor, nested settings and keyboard focus in both themes.')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--live')
    parser.add_argument('--previews',type=Path)
    parser.add_argument('--local-layout',action='store_true')
    args=parser.parse_args()
    with (contextlib.nullcontext(args.live) if args.live else local_site()) as site:
        check_pages(site,args.previews)
    if not args.live:
        with desktop_site() as site:
            check_desktop(site)
            if args.local_layout:subprocess.run([sys.executable,'-X','utf8',str(ROOT/'scripts/test_name_layout.py'),site],check=True)
