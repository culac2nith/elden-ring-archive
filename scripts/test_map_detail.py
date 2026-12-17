"""Verify native terrain, game markers and character-specific grace states in the browser."""
import argparse
import contextlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlparse

from test_pages import ROOT, expect, local_site, sync_playwright
from test_archive_design import chromium
from map_drag_checks import check_images, pan_from


def check_wheel(page,stage):
    panel=page.locator('.atlas-view')
    panel.evaluate('e=>e.scrollTop=0')
    page.locator('.cover-heading').hover()
    page.mouse.wheel(0,160)
    page.wait_for_function("document.querySelector('.atlas-view').scrollTop>0")
    stage.scroll_into_view_if_needed()
    assert stage.evaluate('e=>!e.contains(document.activeElement)')
    box=stage.bounding_box()
    x,y=box['x']+box['width']*.64,box['y']+box['height']*.48
    plane=stage.locator('.map-plane')
    before=plane.bounding_box()
    px=(x-before['x'])/before['width']
    py=(y-before['y'])/before['height']
    scroll=panel.evaluate('e=>e.scrollTop')
    page.mouse.move(x,y)
    page.mouse.wheel(0,-120)
    page.wait_for_function("Number(document.querySelector('.map-plane').dataset.zoom)>1")
    after=plane.bounding_box()
    assert abs(after['x']+px*after['width']-x)<1.5 and abs(after['y']+py*after['height']-y)<1.5
    assert panel.evaluate('e=>e.scrollTop')==scroll
    assert stage.evaluate('e=>!e.contains(document.activeElement)')
    page.mouse.wheel(0,120)
    page.wait_for_function("Math.abs(Number(document.querySelector('.map-plane').dataset.zoom)-1)<.001")
    for direction,limit in [(-1,'2.8'),(1,'0.85')]:
        stage.evaluate("""(el,d)=>{for(let i=0;i<10;i++) el.dispatchEvent(new WheelEvent('wheel',
            {deltaY:d,deltaMode:WheelEvent.DOM_DELTA_PAGE,bubbles:true,cancelable:true}))}""",direction)
        expect(plane).to_have_attribute('data-zoom',limit)
    stage.get_by_role('button',name='复位视角').click()
    expect(plane).to_have_attribute('data-zoom','1')


def check_touch_tap_after_pan(page, stage, boss):
    stage.get_by_role('button', name='复位视角').click()
    stage.scroll_into_view_if_needed()
    plane = stage.locator('.map-plane')
    before = plane.bounding_box()
    box = boss.bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    device = page.context.new_cdp_session(page)
    try:
        device.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[{'x':x, 'y':y}]})
        for step in range(1, 4):
            device.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[{'x':x+14*step, 'y':y+7*step}]})
        device.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
    finally:
        device.detach()
    after = plane.bounding_box()
    assert abs(after['x']-before['x']-42)<2 and abs(after['y']-before['y']-21)<2
    expect(boss).to_have_attribute('aria-pressed', 'false')
    boss.tap()
    expect(boss).to_have_attribute('aria-pressed', 'true')
    page.locator('.tactic-back').tap()


def check_buildings(page, stage, touch):
    switch=page.get_by_role('button',name='建筑 18',exact=True)
    expect(switch).to_have_attribute('aria-pressed','true')
    markers=stage.locator('.marker-building')
    church=stage.get_by_role('button',name='艾雷教堂 · 建筑',exact=True)
    expect(church.locator('img')).to_have_attribute('src',re.compile('/buildings/church.png$'))
    tip=stage.locator('.building-name')
    if not touch:
        church.hover()
        expect(tip).to_have_text('艾雷教堂')
        page.mouse.move(0,0)
        expect(tip).to_have_count(0)
    church.tap() if touch else church.click()
    card=stage.locator('.guide-card')
    expect(card.locator('h3')).to_have_text('艾雷教堂')
    expect(card.locator('.route-source strong')).to_have_text('艾雷教堂')
    card.locator('.guide-close').click()
    stage.get_by_role('button',name='复位视角',exact=True).click()
    village=stage.get_by_role('button',name='水唤村 · 建筑',exact=True)
    village.press('Enter')
    expect(card.locator('h3')).to_have_text('水唤村')
    expect(card.locator('.atlas-route')).to_be_visible()
    village.press('Escape')
    expect(card).to_have_count(0)
    expect(tip).to_have_count(0)
    stage.get_by_role('button',name='复位视角',exact=True).click()
    other=stage.locator('.marker-boss,.marker-grace').count()
    stage.get_by_role('button',name='放大',exact=True).click()
    plane=stage.locator('.map-plane')
    pan_from(page,stage,plane,'.marker-building')
    before=plane.bounding_box()
    switch.click()
    expect(markers).to_have_count(0)
    expect(switch).to_have_attribute('aria-pressed','false')
    expect(stage.locator('.marker-boss,.marker-grace')).to_have_count(other)
    assert plane.bounding_box()==before
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('.building-toggle')).to_have_attribute('aria-pressed','false')
    expect(markers).to_have_count(0)
    page.locator('.building-toggle').click()
    expect(markers.first).to_be_visible()


def make_sample(path):
    js = """import {writeFileSync} from 'node:fs';
import {buildSyntheticSave} from './backend/tests/fixtures.ts';
const slots=[[76118],[76100]].map((flags,slotIndex)=>({slotIndex,flags,name:'Map '+slotIndex,
ng:0,stats:Array(8).fill(20),playtimeSeconds:60}));
writeFileSync(process.argv[1],buildSyntheticSave(slots));"""
    subprocess.run(['node','--input-type=module','-e',js,str(path)],cwd=ROOT,check=True)


def check(url, pictures=None):
    host=urlparse(url).netloc
    assert urlparse(url).hostname in ('localhost','127.0.0.1','culac2nith.github.io')
    regions=json.loads((ROOT/'data/regions.json').read_bytes())
    buildings=json.loads((ROOT/'data/atlasBuildings.json').read_bytes())
    warm=next(g['name'] for g in json.loads((ROOT/'data/graces.json').read_bytes()) if g['eventFlagId']==76118)
    if pictures:pictures.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw,chromium(pw) as browser,tempfile.TemporaryDirectory() as td:
        save=Path(td)/'map-test.co2';make_sample(save)
        for dpr,width in [(1,1440),(2,390)]:
            ctx=browser.new_context(device_scale_factor=dpr,viewport={'width':width,'height':900},
                                    has_touch=dpr==2, is_mobile=dpr==2, reduced_motion='reduce')
            p=ctx.new_page();bad=[]
            p.on('pageerror',lambda e:bad.append(str(e)))
            p.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
            def guard(route):
                req=route.request;u=urlparse(req.url)
                if req.method!='GET' or u.netloc!=host or '/api/' in u.path:
                    bad.append((req.method,req.url));route.abort()
                else:route.continue_()
            ctx.route('**/*',guard)
            p.goto(url+'?view=atlas',wait_until='domcontentloaded')
            expect(p.get_by_role('heading',name='交界地舆图',exact=True)).to_be_visible()
            rail=p.locator('.region-rail')
            stage=p.locator('.map-stage')
            tiles=stage.locator('.atlas-native-tiles')
            def tile_check(region_id):
                expect(tiles).to_have_attribute('data-region',region_id)
                imgs=tiles.locator('img');expect(imgs.first).to_be_attached()
                assert imgs.evaluate_all('async a=>{await Promise.all(a.map(i=>i.decode()));return a.length>0&&a.every(i=>i.naturalWidth===1024&&i.naturalHeight===1024)}')
                assert not stage.locator('.atlas-tile-error').count()
                return int(tiles.get_attribute('data-native-level'))
            def show(n):rail.get_by_role('button',name=re.compile(n)).click()
            show('宁姆格福北')
            check_buildings(p,stage,dpr==2)
            if dpr==1:
                for reg in regions:
                    show(reg['name']);tile_check(reg['id'])
                    records=buildings[reg['id']]
                    expect(p.locator('.building-toggle')).to_have_text('建筑 '+str(len(records)))
                    icons=stage.locator('.marker-building img')
                    expect(icons).to_have_count(len(records))
                    assert icons.evaluate_all("""async imgs=>{
                      await Promise.all(imgs.map(img=>img.decode()));
                      return imgs.every(img=>!img.draggable && img.naturalWidth>=100 && img.naturalHeight>=100);
                    }""")
                    actual=icons.evaluate_all("imgs=>imgs.map(img=>img.src.split('/').pop())")
                    assert actual==[item['icon']+'.png' for item in records]
            show('宁姆格福北');base=tile_check('limgrave_north')
            check_wheel(p,stage)
            check_images(stage)
            for origin in (None,'.marker-grace','.marker-boss'):
                label=pan_from(p,stage,stage.locator('.map-plane'),origin)
                expect(stage.locator('.marker-boss.selected')).to_have_count(0)
                if origin=='.marker-boss':
                    boss=stage.get_by_role('button',name=label,exact=True)
                    boss.press('Enter')
                    expect(boss).to_have_attribute('aria-pressed','true')
                    p.mouse.move(1,1)
                    expect(stage.get_by_role('tooltip')).to_have_count(0)
                    expect(stage.locator('.route-pill-hud')).to_be_visible()
                    p.locator('.tactic-back').click()
                    if dpr==2:
                        check_touch_tap_after_pan(p,stage,boss)
                stage.get_by_role('button',name='复位视角').click()
            grace=stage.get_by_role('button',name='艾雷教堂 · 赐福',exact=True)
            sprite=grace.locator('img')
            assert sprite.evaluate('async i=>{await i.decode();return i.naturalWidth===135&&i.naturalHeight===135}')
            original=stage.locator('.map-plane').bounding_box()['width'];size=sprite.bounding_box()['width']
            stage.get_by_role('button',name='放大',exact=True).click()
            expect(stage.locator('.map-plane')).to_have_attribute('data-zoom','1.25')
            plane=stage.locator('.map-plane').bounding_box()
            assert abs(plane['width']-original*1.25)<2 and abs(sprite.bounding_box()['width']-size)<1
            assert tile_check('limgrave_north')>=base
            stage.focus();stage.press('Home')
            toggle=p.get_by_role('button',name=re.compile('赐福点'))
            toggle.click();expect(stage.locator('.marker-grace')).to_have_count(0)
            toggle.click();expect(grace).to_be_attached()
            if dpr==1:
                grace.hover()
                expect(stage.get_by_role('tooltip')).to_contain_text('艾雷教堂')
                p.mouse.move(0,0)
                expect(stage.get_by_role('tooltip')).to_have_count(0)
            if pictures and dpr==1:
                p.get_by_role('button',name=re.compile(r'^首领 \d+')).click()
                for _ in range(2):stage.get_by_role('button',name='放大',exact=True).click()
                tile_check('limgrave_north');grace.hover();expect(stage.get_by_role('tooltip')).to_contain_text('艾雷教堂')
                p.locator('.atlas-map-sheet').screenshot(path=str(pictures/'赐福地图.png'),animations='disabled')
            nav=p.get_by_role('navigation',name='主导航')
            def go(name):nav.get_by_role('button',name=name,exact=True).click()
            def search(name):p.locator('.jr-search input').fill(name)
            def one(name):
                row=p.locator('.jr-row').filter(has=p.locator('.jr-item-text strong',has_text=re.compile('^'+re.escape(name)+'$'))).first
                row.locator('.jr-quick-map').click()
                return p.get_by_role('dialog')
            go('全收集');search('Church of Elleh')
            modal=one('艾雷教堂')
            m=modal.get_by_role('button',name='艾雷教堂 · 赐福位置',exact=True)
            expect(m).to_be_visible()
            assert m.locator('img').evaluate('async i=>{await i.decode();return i.naturalWidth===135}')
            hi=modal.locator('img.leaflet-tile[src*="/overworld/z6/"]')
            expect(hi.first).to_be_attached(timeout=30000)
            assert hi.evaluate_all('async a=>{await Promise.all(a.map(i=>i.decode()));return a.every(i=>i.naturalWidth===1024)}')
            if pictures and dpr==2:modal.screenshot(path=str(pictures/'grace-mobile.png'),animations='disabled')
            modal.get_by_role('button',name='关闭条目地图').click()
            if dpr==1:
                go('交界地舆图')
                p.locator('input[type=file]').set_input_files(str(save))
                select=p.get_by_label('当前角色');expect(select).to_be_visible(timeout=30000)
                def state(name,lit):
                    mark=stage.get_by_role('button',name=re.compile(re.escape(name)+' · '+('已点亮' if lit else '未点亮')))
                    expect(mark).to_be_attached();expect(mark.locator('img.is-unlit')).to_have_count(0 if lit else 1)
                for idx in range(2):
                    go('交界地舆图');show('宁姆格福北')
                    state(warm,idx==0);state('艾雷教堂',idx==1)
                    go('全收集');search('Church of Elleh');modal=one('艾雷教堂')
                    expect(modal.locator('.jm-grace img.is-unlit')).to_have_count(1 if idx==0 else 0)
                    expect(modal.locator('.jm-grace-badge')).to_have_count(0 if idx==0 else 1)
                    modal.get_by_role('button',name='关闭条目地图').click()
                    if idx==0:
                        go('交界地舆图')
                        values=select.locator('option').evaluate_all('a=>a.map(o=>o.value)')
                        select.select_option(next(v for v in values if v!=select.input_value()))
            assert not bad,bad[:4]
            ctx.close()
    print('Passed: 10 calibrated maps, building toggle, artwork, names, marker drag, graces, zoom, 1x/2x terrain and two save slots.')


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--live');parser.add_argument('--pictures',type=Path);args=parser.parse_args()
    with (contextlib.nullcontext(args.live) if args.live else local_site()) as url:
        check(url,args.pictures)
