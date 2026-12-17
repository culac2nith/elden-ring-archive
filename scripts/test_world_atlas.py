"""Check the continuous atlas on Pages and the desktop site with isolated browser data."""
import argparse
import re
from test_archive_design import chromium, desktop_site
from test_pages import expect, local_site, sync_playwright


def check(browser, base, width, touch):
    context = browser.new_context(viewport={'width': width, 'height': 785 if touch else 900},
                                  reduced_motion='reduce', has_touch=touch,
                                  color_scheme='light' if touch else 'dark')
    page = context.new_page()
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: errors.append((r.status, r.url))
            if '/journal-map/' in r.url and r.status >= 400 else None)
    page.goto(base.rstrip('/')+'/?view=atlas&mode=world', wait_until='domcontentloaded')
    world = page.locator('.world-atlas')
    canvas = world.locator('.jm-canvas')
    field = page.get_by_label('搜索全部地图')
    info = world.locator('.world-info')
    layers = world.locator('.world-layers button')

    def click(node):
        node.tap() if touch else node.click()

    def verify_plane(name, slug):
        expect(world.locator('h2')).to_contain_text(name, timeout=18000)
        expect(canvas.locator('img.leaflet-image-layer')).to_have_attribute('src', re.compile('/'+slug+'/overview.webp'))
        page.wait_for_function("""() => {
          const el=document.querySelector('.world-atlas .leaflet-image-layer')
          return el && el.complete && el.naturalWidth>0 && document.querySelector('.world-pin')
        }""")
        assert canvas.evaluate('el=>Array.from(el.querySelectorAll("img")).every(i=>!i.draggable)')
        assert page.locator('.atlas-view').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert world.evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    def find(name, expected):
        field.fill(name)
        row=page.locator('.world-results .location-row').filter(has_text=expected).first
        before=world.locator('h2').first.inner_text()
        click(row)
        expect(row).to_have_attribute('aria-expanded','true')
        expect(page.locator('.world-results .location-details')).to_be_visible()
        assert world.locator('h2').first.inner_text()==before
        click(row)
        expect(row).to_have_attribute('aria-expanded','false')
        click(row)
        click(page.locator('.world-results .locate-point'))
        expect(info.locator('h3')).to_contain_text(name)
        expect(world.locator('.world-pin.selected')).to_have_count(1)

    verify_plane('交界地地表', 'overworld')
    expect(world.locator('.npc-toggle')).to_have_attribute('aria-pressed', 'false')
    expect(world.locator('.building-toggle')).to_contain_text('134')
    initial = canvas.locator('.leaflet-image-layer').bounding_box()['width']
    if touch:
        click(world.locator('.world-cluster').first)
    else:
        expect(world.locator('.world-region')).to_have_count(10)
        group=world.locator('.world-region[aria-label*="宁姆格福"]')
        expect(group).to_have_text(re.compile(r'^\d+$'))
        group.hover()
        expect(world.get_by_role('tooltip')).to_contain_text('宁姆格福')
        click(group)
    page.wait_for_function("w=>document.querySelector('.world-atlas .leaflet-image-layer').width>w", arg=initial)
    expect(world.locator('.world-region')).to_have_count(0)
    if not touch:
        box = canvas.bounding_box()
        x, y = box['x']+box['width']*.5, box['y']+box['height']*.5
        surface = canvas.locator('.leaflet-image-layer')
        before = surface.bounding_box()
        page.mouse.move(x, y)
        page.mouse.wheel(0, -180)
        page.wait_for_function("w=>document.querySelector('.world-atlas .leaflet-image-layer').width>w", arg=before['width'])
        before = surface.bounding_box()
        page.mouse.down()
        page.mouse.move(x+95, y+20, steps=10)
        page.mouse.up()
        page.wait_for_function("x=>document.querySelector('.world-atlas .leaflet-image-layer').getBoundingClientRect().left>x+60", arg=before['x'])
        assert canvas.evaluate("e=>!e.dispatchEvent(new DragEvent('dragstart',{cancelable:true,bubbles:true}))")
    click(world.get_by_role('button',name='地图复位'))
    click(world.get_by_role('button',name='全屏查看'))
    expect(world).to_have_class(re.compile('is-expanded'))
    assert abs(world.bounding_box()['height']-page.viewport_size['height'])<2
    if touch:
        click(world.get_by_role('button',name='退出全屏'))
    else:
        page.keyboard.press('Escape')
    expect(world).not_to_have_class(re.compile('is-expanded'))

    for i,(name,slug) in enumerate([('交界地地表','overworld'),('地下世界','underground'),('灰城罗德尔','ashen'),('幽影之地','dlc')]):
        click(layers.nth(i))
        verify_plane(name,slug)
    expect(world.locator('.npc-toggle')).to_contain_text('39')
    find('梅琳娜','巨人火焰大锅')
    verify_plane('交界地地表','overworld')
    expect(info).to_contain_text('点火抉择')
    expect(world.locator('.npc-toggle')).to_have_attribute('aria-pressed','true')
    click(world.locator('.npc-toggle'))
    expect(info).to_have_count(0)
    expect(world.locator('.world-npc')).to_have_count(0)
    find('诺克史黛拉的龙人士兵','赐福')
    verify_plane('地下世界','underground')
    expect(info).not_to_contain_text('未点亮')
    find('神授桥','灰城')
    expect(info).to_contain_text('参考位置')
    verify_plane('灰城罗德尔','ashen')
    find('角人老妪','贝瑞特')
    expect(info.locator('.route-source strong')).to_have_text('民宅小祭坛')
    verify_plane('幽影之地','dlc')
    find('艾雷教堂','建筑')
    verify_plane('交界地地表','overworld')
    click(world.get_by_role('button',name='关闭位置详情'))
    expect(info).to_have_count(0)
    click(world.locator('.building-toggle'))
    expect(world.locator('.world-building')).to_have_count(0)
    page.get_by_label('快速前往地区').select_option('dlc/gravesite')
    verify_plane('幽影之地','dlc')
    find('葛瑞克','首领')
    expect(info.locator('.atlas-route')).to_contain_text('首领推荐赐福')
    click(info.locator('.atlas-route summary'))
    expect(info.locator('.atlas-route li').first).to_be_visible()
    expect(info).not_to_contain_text('未击杀')
    click(info.get_by_role('button', name='查看分区路线'))
    expect(page.locator('.tactic-title')).to_contain_text('葛瑞克')
    expect(page.locator('.building-toggle')).to_have_attribute('aria-pressed','false')
    expect(page.locator('.npc-toggle')).to_have_attribute('aria-pressed','true')
    click(page.get_by_role('button', name='大地图',exact=True))
    verify_plane('交界地地表','overworld')
    click(page.get_by_role('button', name='分区地图',exact=True))
    expect(page.locator('.region-rail button')).to_have_count(10)
    expect(page.locator('.map-stage')).to_be_visible()
    assert not errors, errors
    context.close()
    print('Passed world atlas, layer search, linked routes and shared controls',width,base)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--live')
    args=parser.parse_args()
    with sync_playwright() as pw, chromium(pw) as browser:
        if args.live:
            check(browser,args.live,1440,False)
            check(browser,args.live,360,True)
        else:
            with local_site() as base:
                check(browser,base,1440,False)
                check(browser,base,320,True)
            with desktop_site() as base:
                check(browser,base,1280,False)
