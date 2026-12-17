"""Exercise favorites across views, isolated browser tabs and both calibrated maps."""
import argparse
import subprocess
from test_archive_design import chromium, desktop_site
from test_pages import ROOT, expect, local_site, sync_playwright


def check(browser, base, width, touch=False):
    ctx=browser.new_context(viewport={'width':width,'height':816 if touch else 900},
                            has_touch=touch,reduced_motion='reduce',color_scheme='light' if touch else 'dark')
    page=ctx.new_page()
    page.set_default_timeout(14000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    addr=base.rstrip('/')+'/?view='
    page.goto(addr+'stars',wait_until='domcontentloaded')

    def click(loc):
        loc.tap() if touch else loc.click()

    def button(name, root=page):
        return root.get_by_role('button',name=name,exact=True)

    def nav(name):
        click(button(name,page.locator('.nav-tabs')))

    def layout():
        assert page.locator('.view-panel').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert page.locator('.nav-tabs').evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    def at_center(loc):
        loc.scroll_into_view_if_needed()
        box=loc.bounding_box()
        x=box['x']+.51*box['width']
        y=box['y']+.46*box['height']
        if touch:
            page.touchscreen.tap(x,y)
        else:
            page.mouse.click(x,y)

    def mark(plane,name,note):
        click(button('添加标记'))
        at_center(plane)
        dialog=page.locator('.mark-editor')
        expect(dialog).to_be_visible()
        expect(button('保存标记')).to_be_disabled()
        dialog.locator('input').fill(name)
        dialog.locator('textarea').fill(note)
        click(button('保存标记'))
        expect(dialog).to_have_count(0)

    def star(name):
        return page.locator('.star-row').filter(has_text=name)

    expect(page.locator('.stars-empty')).to_contain_text('还没有星标',timeout=25000)
    layout()
    nav('全成就')
    page.get_by_label('检索成就或条件').fill('古兰桑克斯的雷电')
    click(page.locator('.jr-match .star-action'))
    expect(page.locator('.jr-row-actions .star-action')).to_have_attribute('aria-pressed','false')
    nav('全收集')
    click(button('只看星标'))
    row=page.locator('#jr-row-i-16090000')
    expect(row).to_contain_text('古兰桑克斯的雷电')
    expect(row.locator('.star-action')).to_have_attribute('aria-pressed','true')
    layout()
    click(row.locator('.jr-quick-map'))
    click(page.locator('.jm-symbol.has-star').first)
    expect(page.locator('.jm-picked .star-action').first).to_have_attribute('aria-pressed','true')
    click(button('关闭条目地图'))
    nav('我的星标')
    expect(page.locator('.star-row')).to_have_count(1)
    click(button('全成就',star('古兰桑克斯')))
    expect(page.locator('.jr-row.is-open .jr-item-text')).to_contain_text('传说中的武器')
    expect(page.locator('.jr-steps li').filter(has_text='古兰桑克斯').locator('.star-action')).to_have_attribute('aria-pressed','true')
    nav('我的星标')
    click(button('定位舆图',star('古兰桑克斯')))
    info=page.locator('.world-info')
    expect(info.locator('h3')).to_have_text('古兰桑克斯的雷电',timeout=20000)
    expect(info.locator('.route-source strong')).to_have_text('王城西边城墙')
    expect(button('我的标记')).to_have_attribute('aria-pressed','true')
    click(info.locator('.star-action'))
    expect(info).to_have_count(0)
    click(button('我的标记'))
    page.get_by_label('搜索全部地图').fill('葛瑞克')
    click(page.locator('.world-results .location-row').filter(has_text='首领').first)
    click(page.locator('.world-results .locate-point'))
    click(info.locator('.star-action'))
    nav('全成就')
    click(button('只看星标'))
    expect(page.locator('.jr-row')).to_have_count(1)
    expect(page.locator('.jr-row')).to_contain_text('葛瑞克')
    nav('我的星标')
    click(button('全收集',star('葛瑞克')))
    expect(page.locator('.jr-row.is-open .jr-item-text')).to_contain_text('葛瑞克')
    nav('交界地舆图')
    click(button('分区地图'))
    click(page.locator('.region-rail button').first)
    plane=page.locator('.map-plane')
    expect(plane).to_be_visible()
    mark(plane,'临时路线','沿路向北')
    expect(page.locator('.marker-guide[data-starred]')).to_have_count(1)
    expect(page.locator('.guide-card .atlas-route')).to_contain_text('最近赐福')
    click(button('我的标记'))
    expect(button('我的标记')).to_have_attribute('aria-pressed','true')
    click(button('大地图'))
    expect(page.locator('.world-pin').first).to_be_visible()
    click(page.locator('.world-layers button').last)
    mark(page.locator('.jm-canvas'),'幽影路线','从南侧进入')
    expect(page.locator('.world-pin.has-star')).to_have_count(1)
    expect(info.locator('.atlas-route')).to_contain_text('最近赐福')
    nav('我的星标')
    expect(page.locator('.star-row')).to_have_count(3)
    layout()
    page.get_by_label('检索星标').fill('向北')
    expect(page.locator('.star-row')).to_have_count(1)
    click(star('临时路线').locator('.star-action'))
    page.locator('.mark-editor input').fill('宁姆格福路线')
    click(button('保存标记'))
    page.reload(wait_until='domcontentloaded')
    expect(star('宁姆格福路线')).to_have_count(1)
    expect(star('幽影路线')).to_contain_text('幽影之地')
    click(button('定位舆图',star('宁姆格福路线')))
    expect(info).to_contain_text('沿路向北')
    expect(page.locator('.world-atlas h2')).to_contain_text('交界地地表')
    click(button('分区地图'))
    click(page.locator('.region-rail button').first)
    expect(page.locator('.marker-guide[aria-label*="宁姆格福路线"]')).to_have_count(1)
    nav('我的星标')
    second=ctx.new_page()
    second.goto(addr+'stars',wait_until='domcontentloaded')
    expect(second.locator('.star-row')).to_have_count(3,timeout=25000)
    second.locator('.star-row').filter(has_text='葛瑞克').locator('.star-action').click()
    expect(star('葛瑞克')).to_have_count(0)
    second.close()
    click(star('幽影路线').locator('.star-action'))
    click(button('删除标记'))
    click(button('取消'))
    expect(button('编辑标记「幽影路线」')).to_be_attached()
    click(button('删除标记'))
    click(button('确认删除'))
    expect(star('幽影路线')).to_have_count(0)
    expect(page.locator('.star-row')).to_have_count(1)
    assert not errors,errors
    ctx.close()
    print('Passed linked stars, regional and DLC annotations, navigation, edits, reload and tab sync',width,base)


def check_characters(browser, base):
    assert base.startswith('http://127.0.0.1:')
    js="""import {buildSyntheticSave} from './backend/tests/fixtures.ts';
const slots=[[9060000],[]].map((weapons,slotIndex)=>({slotIndex,name:'Star '+slotIndex,
  ng:0,stats:Array(8).fill(20),weapons,playtimeSeconds:60}));
process.stdout.write(buildSyntheticSave(slots));"""
    data=subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT)
    ctx=browser.new_context()
    page=ctx.new_page()
    page.goto(base+'?view=collection',wait_until='domcontentloaded')
    page.get_by_label('检索收集条目').fill('名刀月隐')
    page.locator('#jr-row-i-9060000 .star-action').click()
    page.locator('.nav-tabs').get_by_role('button',name='我的星标').click()
    row=page.locator('.star-row')
    expect(row).to_contain_text('盖利德')
    page.locator('input[type=file]').set_input_files({'name':'test.co2','mimeType':'application/octet-stream','buffer':data})
    slot=page.get_by_label('当前角色')
    expect(slot).to_be_visible(timeout=30000)
    expect(row).to_contain_text('已持有')
    values=slot.locator('option').evaluate_all('a=>a.map(o=>o.value)')
    original=slot.input_value()
    slot.select_option(next(v for v in values if v!=original))
    expect(row).not_to_contain_text('已持有')
    expect(row).to_contain_text('名刀月隐')
    slot.select_option(original)
    expect(row).to_contain_text('已持有')
    expect(row).to_have_count(1)
    expect(row.locator('.completion-mark')).to_have_count(0)
    row.get_by_role('button',name='全收集',exact=True).click()
    expect(page.locator('#jr-row-i-9060000 .jr-row-head .completion-mark')).to_have_text('已持有')
    ctx.close()
    print('Passed shared star list with character-specific possession status')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--live')
    parser.add_argument('--pages-only',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw,chromium(pw) as browser:
        if args.live:
            check(browser,args.live,1440)
            check(browser,args.live,360,True)
        else:
            with local_site() as base:
                check(browser,base,1440)
                check(browser,base,320,True)
                check_characters(browser,base)
            if not args.pages_only:
                with desktop_site() as base:
                    check(browser,base,1280)
