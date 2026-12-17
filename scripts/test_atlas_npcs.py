"""Exercise the NPC layer with the local desktop server, Pages or a live site."""
import argparse
import json
import re
from urllib.parse import urlparse

from map_drag_checks import pan_from
from test_archive_design import chromium, desktop_site
from test_pages import ROOT, expect, local_site, sync_playwright


def check(browser, base, width, touch):
    context = browser.new_context(viewport={'width':width,'height':820}, has_touch=touch,
                                  reduced_motion='reduce', color_scheme='light' if touch else 'dark')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if urlparse(r.url).hostname not in
            (None, urlparse(base).hostname) else None)
    page.goto(base.rstrip('/')+'/?view=atlas', wait_until='domcontentloaded')
    rail = page.locator('.region-rail')
    stage = page.locator('.map-stage')
    plane = stage.locator('.map-plane')
    pins = stage.locator('.marker-npc')
    toggle = page.locator('.npc-toggle')
    select = page.get_by_label('定位本区 NPC')
    tip = stage.locator('.npc-tip')
    regions = json.loads((ROOT/'data/regions.json').read_bytes())
    data = json.loads((ROOT/'data/atlasNpcs.json').read_bytes())

    def choose(region):
        rail.get_by_role('button',name=re.compile(region)).click()
        stage.scroll_into_view_if_needed()

    def activate(pin):
        if touch:
            pin.tap()
            return stage.locator('.guide-card')
        pin.hover()
        return tip

    choose('宁姆格福北')
    expect(toggle).to_have_attribute('aria-pressed','false')
    expect(pins).to_have_count(0)
    others = stage.locator('.marker-boss,.marker-grace,.marker-building')
    before = others.count()
    toggle.click()
    expect(toggle).to_have_attribute('aria-pressed','true')
    expect(others).to_have_count(before)
    for region in regions:
        choose(region['name'])
        expected = data[region['id']]
        expect(toggle).to_have_text('NPC '+str(len(expected)))
        expect(select).to_have_value('')
        expect(select.locator('option')).to_have_count(len(expected)+1)
        expect(pins.first).to_be_visible()
        ids = pins.evaluate_all("pins=>pins.flatMap(m=>m.dataset.npc.split(' '))")
        assert sorted(ids)==sorted(site['id'] for site in expected), region['id']
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert toggle.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    choose('宁姆格福北')
    merchant = stage.locator('[data-npc~="A4"]')
    if not touch:
        merchant.hover()
        expect(tip).to_contain_text('咖列')
        expect(tip).to_contain_text('艾雷教堂')
        merchant.press('Escape')
        expect(tip).to_have_count(0)
    merchant.tap() if touch else merchant.click()
    card=stage.locator('.guide-card')
    if card.locator('.location-row').count():
        card.locator('.location-row').filter(has_text='咖列').click()
        card.locator('.locate-point').click()
    expect(card.locator('h3')).to_contain_text('咖列')
    expect(card.locator('.route-source strong')).to_have_text('艾雷教堂')
    expect(stage.locator('.atlas-guidance')).to_have_count(1)
    card.locator('.guide-close').click()
    expect(stage.locator('.atlas-guidance')).to_have_count(0)
    stage.get_by_role('button',name='复位视角',exact=True).click()
    select.select_option('A403')
    expect(pins).to_have_count(1)
    expect(pins.first).to_have_attribute('data-npc','A403')
    expect(plane).to_have_attribute('data-zoom','1.75')
    active=activate(pins.first)
    expect(active).to_contain_text('梅琳娜')
    expect(active).to_contain_text('支线参考')
    assert active.evaluate('''e=>{
        const a=e.getBoundingClientRect(), b=e.closest('.map-stage').getBoundingClientRect()
        return a.left>=b.left && a.right<=b.right && a.top>=b.top && a.bottom<=b.bottom
    }''')
    if touch:
        expect(stage.locator('.atlas-route')).to_contain_text('附近')
        expect(stage.locator('.atlas-guidance .route-trail')).to_have_count(0)
    select.select_option('')
    expect(plane).to_have_attribute('data-zoom','1')
    if not touch:
        stage.get_by_role('button',name='放大',exact=True).click()
        pan_from(page,stage,plane,'.marker-npc')
        expect(stage.locator('.marker-boss.selected')).to_have_count(0)
    pose = plane.evaluate('e=>[e.style.transform,e.dataset.zoom]')
    toggle.click()
    expect(pins).to_have_count(0)
    expect(tip).to_have_count(0)
    expect(select).to_have_count(0)
    assert plane.evaluate('e=>[e.style.transform,e.dataset.zoom]')==pose
    toggle.click()
    page.reload(wait_until='domcontentloaded')
    expect(toggle).to_have_attribute('aria-pressed','true')
    choose('利耶尼亚')
    select.select_option('A8843')
    expect(pins.first).to_have_attribute('aria-label',re.compile('菈妮.*大教堂'))
    page.locator('.building-toggle').click()
    expect(stage.locator('.marker-building')).to_have_count(0)
    expect(pins).to_have_count(1)
    choose('地下三河')
    expect(select).to_have_value('')
    expect(stage.locator('[data-npc~="B9021"]')).to_have_count(1)
    toggle.click()
    page.reload(wait_until='domcontentloaded')
    expect(toggle).to_have_attribute('aria-pressed','false')
    expect(pins).to_have_count(0)
    assert not errors,errors
    context.close()
    print('Passed 170 NPC locations, 10 regions, map controls, details and persistence',width,base)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--live')
    args = parser.parse_args()
    with sync_playwright() as pw, chromium(pw) as browser:
        if args.live:
            check(browser,args.live,1440,False)
            check(browser,args.live,360,True)
        else:
            with local_site() as published:
                check(browser,published,1440,False)
                check(browser,published,320,True)
            with desktop_site() as local:
                check(browser,local,1280,False)
