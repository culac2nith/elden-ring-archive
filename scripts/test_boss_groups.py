"""Exercise collection boss filters with both layouts and an isolated two-slot save."""
import argparse
import subprocess
from test_archive_design import chromium, desktop_site
from test_pages import ROOT, expect, local_site, sync_playwright


def check(browser, base, width, touch=False):
    ctx = browser.new_context(viewport={'width':width,'height':850}, has_touch=touch,
                              reduced_motion='reduce',color_scheme='light' if touch else 'dark')
    page = ctx.new_page()
    errors = []
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.set_default_timeout(14000)
    url = base.rstrip('/')+'/?view='
    page.goto(url+'collection', wait_until='domcontentloaded')
    options = page.locator('.boss-branches button')
    title = page.locator('.jr-result-title')
    search = page.get_by_label('检索收集条目')
    region = page.get_by_label('按实际地点筛选地区')
    rows = page.locator('.jr-row')

    def click(loc):
        loc.tap() if touch else loc.click()

    def button(name):
        return page.get_by_role('button',name=name,exact=True)

    def choose(label, total):
        option = options.filter(has_text=label)
        expect(option.locator('small')).to_have_text(str(total))
        click(option)
        expect(option).to_have_attribute('aria-pressed','true')
        expect(title.locator('span')).to_have_text(f'{total} 项')
        expect(rows).to_have_count(min(30,total))
        assert page.locator('.jr-main').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        assert options.evaluate_all('els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)')

    expect(search).to_be_visible(timeout=25000)
    if touch:
        page.locator('.jr-mobile-kind select').select_option('boss')
    else:
        click(page.locator('.jr-index button').filter(has_text='首领'))
    expect(options).to_have_count(6)
    choose('全部首领',168)
    expect(rows.first).to_contain_text('碎片君王')
    expect(rows.nth(7)).to_contain_text('黑夜限定')
    click(button('下一页'))
    choose('碎片君王',7)
    expect(rows.filter(has_text='蕾娜菈')).to_have_count(1)
    expect(rows.filter(has_text='蒙格')).to_have_count(1)
    click(page.locator('#jr-row-b-10000800 .star-action'))
    click(button('只看星标'))
    expect(rows).to_have_count(1)
    expect(rows).to_contain_text('葛瑞克')
    choose('黑夜限定',0)
    expect(page.locator('.jr-blank')).to_contain_text('没有星标')
    click(button('只看星标'))
    choose('黑夜限定',20)
    click(button('显示地图'))
    summary = page.locator('#jr-filter-map .jm-summary')
    expect(summary).to_contain_text('/ 20 项',timeout=25000)
    region.select_option('limgrave_north')
    expect(summary).to_contain_text('/ 3 项')
    expect(rows).to_have_count(3)
    search.fill('铃珠猎人')
    expect(summary).to_contain_text('1 / 1 项')
    expect(rows).to_contain_text('习战者的破屋')
    search.fill('')
    region.select_option('all')
    choose('碎片君王',7)
    expect(summary).to_contain_text('/ 7 项')
    click(button('收起地图'))
    click(button('重置筛选'))
    expect(title).to_contain_text('168 项')
    search.fill('追忆')
    expect(rows).to_have_count(15)
    search.fill('黑夜限定BOSS')
    expect(rows).to_have_count(20)
    search.fill('')
    choose('追忆首领',8)
    choose('地牢首领',80)
    choose('其他首领',53)
    search.fill('死亡仪式鸟')
    expect(rows).to_have_count(1)
    expect(rows).to_contain_text('索尔城')
    click(button('黄金树幽影 DLC'))
    expect(options).to_have_count(4)
    choose('全部首领',43)
    choose('追忆首领',10)
    expect(rows.filter(has_text='神兽舞狮')).to_have_count(1)
    expect(rows.filter(has_text='神兽舞狮')).to_contain_text('塔之镇')
    choose('地牢首领',15)
    choose('其他首领',18)
    click(button('游戏本体'))
    choose('全部首领',168)
    click(page.locator('.nav-tabs').get_by_role('button',name='全成就'))
    click(button('只看星标'))
    expect(rows).to_have_count(1)
    expect(rows).to_contain_text('碎片君王葛瑞克')
    expect(options).to_have_count(0)
    page.goto(url+'bosses&edition=dlc',wait_until='domcontentloaded')
    expect(options).to_have_count(4,timeout=25000)
    choose('全部首领',43)
    assert not errors, errors
    ctx.close()
    print('Boss filters, DLC, search, region, map and linked stars passed',width,base)


def check_characters(browser, base):
    assert base.startswith('http://127.0.0.1:')
    code = """import {buildSyntheticSave} from './backend/tests/fixtures.ts';
const slots=[[10000800,1043370800],[]].map((flags,slotIndex)=>({slotIndex,name:'Boss '+slotIndex,
  flags,stats:Array(8).fill(20),playtimeSeconds:60,ng:0}));
process.stdout.write(buildSyntheticSave(slots));"""
    data = subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT)
    ctx = browser.new_context()
    page = ctx.new_page()
    page.goto(base.rstrip('/')+'/?view=bosses',wait_until='domcontentloaded')
    page.locator('.boss-branches button').filter(has_text='碎片君王').click()
    page.locator('input[type=file]').set_input_files(
        {'name':'test.co2','mimeType':'application/octet-stream','buffer':data})
    slot = page.get_by_label('当前角色')
    expect(slot).to_be_visible(timeout=30000)
    progress = page.locator('.boss-caption span[aria-live]')
    expect(progress).to_have_text('已击败 1 / 7')
    page.locator('.boss-branches button').filter(has_text='黑夜限定').click()
    expect(progress).to_have_text('已击败 1 / 20')
    values = slot.locator('option').evaluate_all('a=>a.map(o=>o.value)')
    original = slot.input_value()
    slot.select_option(next(v for v in values if v!=original))
    expect(progress).to_have_text('已击败 0 / 20')
    slot.select_option(original)
    expect(progress).to_have_text('已击败 1 / 20')
    state = page.get_by_label('筛选进度')
    state.select_option('done')
    expect(page.locator('.jr-row')).to_have_count(1)
    expect(page.locator('.jr-row')).to_contain_text('亚基尔湖北方大桥')
    state.select_option('missing')
    expect(page.locator('.jr-row')).to_have_count(19)
    ctx.close()
    print('Two-slot save and completion filters passed')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--live')
    parser.add_argument('--pages-only',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw, chromium(pw) as browser:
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
