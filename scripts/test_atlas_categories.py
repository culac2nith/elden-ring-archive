"""Test shared world/region filters. Generate anonymous save data only on local Pages."""
import argparse
import re
import subprocess
from test_archive_design import chromium, desktop_site
from test_pages import ROOT, expect, local_site, sync_playwright


def check(browser, base, width, touch=False, sample=False):
    context = browser.new_context(viewport={'width':width,'height':795 if touch else 900},
                                  has_touch=touch, reduced_motion='reduce', color_scheme='light' if touch else 'dark')
    page = context.new_page()
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base.rstrip('/')+'/?view=atlas&mode=world',wait_until='domcontentloaded')
    world = page.locator('.world-atlas')
    panel = page.locator('.atlas-filters')
    switch = page.get_by_role('button',name='分类图层',exact=True)
    field = page.get_by_label('搜索全部地图')
    query = panel.get_by_label('查找分类')
    details = page.locator('.world-info')
    total = panel.locator('output')

    def click(node):
        node.tap() if touch else node.click()

    def open_panel():
        if switch.get_attribute('aria-expanded')=='false':
            click(switch)
        expect(panel).to_be_visible()
        assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    def close_panel():
        click(panel.get_by_role('button',name='查看地图' if touch else '关闭分类图层',exact=True))
        expect(panel).to_have_count(0)

    def row(key):
        return panel.locator('.filter-pairs button[title^="'+key+' ·"]')

    def locations(key):
        return panel.get_by_role('button',name='查看'+key+'点位名称',exact=True)

    def count_for(key):
        return panel.locator('[data-locations="'+key+'"] small')

    def find(name):
        field.fill(name)
        result=world.locator('.world-results .location-row').filter(has_text=name).first
        click(result)
        expect(result).to_have_attribute('aria-expanded','true')
        expect(field).to_have_value(name)
        click(world.locator('.world-results .locate-point'))
        expect(details.locator('h3')).to_have_text(name)
        expect(world.locator('.world-pin.selected')).to_have_count(1)

    expect(world.locator('.world-pin').first).to_be_visible(timeout=25000)
    open_panel()
    expect(panel.locator('.filters-section')).to_have_count(11)
    expect(row('赐福')).to_have_attribute('aria-pressed','true')
    expect(row('商人')).to_have_attribute('aria-pressed','false')
    # Look up an individual point with its layer turned off, then locate it.
    panel.get_by_label('选择大类').select_option(label='武器')
    original_count=total.inner_text()
    click(locations('刀').locator('span'))
    names = panel.locator('.location-row')
    sword=names.filter(has_text='名刀月隐')
    expect(sword).to_contain_text('盖尔坑道')
    expect(locations('刀')).to_have_attribute('aria-expanded','true')
    expect(locations('大剑')).to_have_count(1)
    expect(row('刀')).to_have_attribute('aria-pressed','false')
    click(sword)
    expect(sword).to_have_attribute('aria-expanded','true')
    expect(panel.locator('.location-details')).to_contain_text('Moonveil')
    expect(panel.locator('.location-details')).to_contain_text('最近赐福「盖尔坑道」')
    expect(panel).to_be_visible()
    expect(total).to_have_text(original_count)
    expect(details).to_have_count(0)
    expect(world.locator('.world-pin.selected')).to_have_count(0)
    click(sword)
    expect(panel.locator('.location-details')).to_have_count(0)
    click(count_for('刀'))
    expect(locations('刀')).to_have_attribute('aria-expanded','false')
    expect(panel.locator('.category-points')).to_have_count(0)
    query.fill('Moonveil')
    expect(names).to_have_count(1)
    click(names.first)
    expect(names.first).to_have_attribute('aria-expanded','true')
    expect(panel).to_be_visible()
    expect(details).to_have_count(0)
    click(panel.locator('.locate-point'))
    expect(details.locator('h3')).to_have_text('名刀月隐')
    expect(world.locator('.map-name')).to_have_count(0)
    expect(details.locator('.route-source strong')).to_have_text('盖尔坑道')
    expect(details.locator('.atlas-route')).to_contain_text('同地首领路线 · 熔岩土龙')
    expect(world.locator('.atlas-guidance .route-trail')).to_have_count(1)
    if not touch:
        world.locator('.world-pin.selected').hover()
        expect(world.get_by_role('tooltip')).to_have_text('名刀月隐')
        details.hover()
        expect(world.get_by_role('tooltip')).to_have_count(0)
        def aligned():
            page.wait_for_function("""() => {
              const root=document.querySelector('.world-atlas');
              const a=root.querySelector('.atlas-guidance .route-start').getBoundingClientRect();
              const b=root.querySelector('.atlas-guidance .route-end').getBoundingClientRect();
              const from=root.querySelector('.world-grace[aria-label^="盖尔坑道 ·"]').getBoundingClientRect();
              const to=root.querySelector('.world-guide.selected').getBoundingClientRect();
              const delta=(x,y)=>Math.hypot(x.left+x.width/2-y.left-y.width/2,x.top+x.height/2-y.top-y.height/2);
              return delta(a,from)<2&&delta(b,to)<2;
            }""",timeout=4500)
        aligned()
        click(world.get_by_role('button',name='缩小地图'))
        aligned()
        click(details.get_by_role('button',name='查看全程'))
        aligned()
    click(details.get_by_role('button',name='关闭位置详情'))
    expect(world.locator('.atlas-guidance')).to_have_count(0)
    click(world.locator('.world-guide[aria-label*="名刀月隐"]'))
    expect(details.locator('.route-source strong')).to_have_text('盖尔坑道')
    open_panel()
    query.fill('名刀月隐')
    expect(names.first).to_contain_text('盖尔坑道')
    query.fill('召唤阵')
    click(locations('召唤阵'))
    assert names.count()==50 and all(t.startswith('召唤阵 · ') for t in names.locator('strong').all_text_contents())
    click(panel.locator('.more-locations'))
    expect(names).to_have_count(100)
    click(panel.get_by_label('收起召唤阵点位'))
    expect(panel.get_by_label('显示名称')).to_have_count(0)
    query.fill('')
    click(panel.get_by_role('button',name='清空',exact=True))
    expect(total).to_have_text('0 处')
    expect(world.locator('.world-pin')).to_have_count(0)
    panel.get_by_label('选择大类').select_option(label='强化材料')
    expect(panel.locator('.filters-section')).to_have_count(1)
    click(panel.get_by_role('button',name='全选强化材料',exact=True))
    expect(panel.locator('.filter-pairs button[aria-pressed=false]')).to_have_count(0)
    click(panel.get_by_role('button',name='取消全选强化材料',exact=True))
    query.fill('锻造石')
    expect(panel.locator('.filter-pairs button[aria-pressed]')).to_have_count(4)
    click(row('锻造石'))
    count = int(count_for('锻造石').inner_text())
    assert count>100
    click(locations('锻造石'))
    panel.get_by_label('按名称筛选点位').select_option(label='锻造石【３】')
    expect(names.first.locator('strong')).to_have_text('锻造石【３】')
    click(panel.get_by_label('收起锻造石点位'))
    expect(total).to_have_text(str(count)+' 处')
    click(panel.get_by_label('含参考点'))
    assert int(count_for('锻造石').inner_text())>count
    click(panel.get_by_label('含参考点'))
    close_panel()
    page.reload(wait_until='domcontentloaded')
    expect(world.locator('h2 small')).to_have_text(str(count)+' 处',timeout=25000)
    open_panel()
    query.fill('锻造石')
    expect(row('锻造石')).to_have_attribute('aria-pressed','true')
    expect(panel.get_by_label('显示名称')).to_have_count(0)
    close_panel()
    click(page.get_by_role('button',name='分区地图',exact=True))
    click(page.locator('.region-rail button').first)
    expect(page.locator('.marker-guide').first).to_be_visible(timeout=16000)
    open_panel()
    query.fill('锻造石')
    expect(row('锻造石')).to_have_attribute('aria-pressed','true')
    assert 0<int(count_for('锻造石').inner_text())<count
    click(locations('锻造石'))
    chosen_name=names.first.locator('strong').inner_text()
    plane=page.locator('.map-plane')
    transform=plane.evaluate("e=>e.style.transform")
    click(names.first)
    expect(panel.locator('.location-details')).to_be_visible()
    expect(page.locator('.guide-card')).to_have_count(0)
    assert plane.evaluate("e=>e.style.transform")==transform
    click(panel.locator('.locate-point'))
    expect(page.locator('.guide-card h3')).to_have_text(chosen_name)
    expect(page.locator('.map-stage .map-name')).to_have_count(0)
    expect(page.locator('.guide-card .atlas-route')).to_contain_text('最近赐福')
    expect(page.locator('.map-stage .atlas-guidance')).to_have_count(1)
    expect(page.locator('.marker-grace')).to_have_count(0)
    if panel.count(): close_panel()
    if not touch:
        page.locator('.marker-guide.selected').hover()
        expect(page.locator('.map-stage .atlas-hint')).to_contain_text(chosen_name)
        page.locator('.guide-card').hover()
        expect(page.locator('.map-stage .atlas-hint')).to_have_count(0)
    click(page.get_by_role('button',name='关闭分区位置详情'))
    expect(page.locator('.map-stage .atlas-guidance')).to_have_count(0)
    click(page.get_by_role('button',name='复位视角',exact=True))
    click(page.locator('.marker-guide').first)
    card=page.locator('.guide-card')
    expect(card).to_be_visible()
    if card.locator('.location-row').count():
        click(card.locator('.location-row').first)
        expect(card.locator('.location-details')).to_be_visible()
        click(card.locator('.locate-point'))
    expect(card.locator('h3')).to_contain_text('锻造石')
    expect(card.locator('.wiki-link')).to_be_visible()
    click(card.get_by_role('button',name='关闭分区位置详情'))
    click(page.get_by_role('button',name='大地图',exact=True))
    find('名刀月隐')
    expect(details).to_contain_text('盖尔坑道')
    expect(details.locator('.wiki-link')).to_be_visible()
    find('格挡匕首')
    expect(details).to_contain_text('参考位置')
    open_panel()
    expect(panel.get_by_label('含参考点')).to_be_checked()
    click(panel.get_by_role('button',name='恢复默认'))
    expect(panel.get_by_label('含参考点')).not_to_be_checked()
    expect(row('赐福')).to_have_attribute('aria-pressed','true')
    close_panel()
    click(page.get_by_role('button',name='全屏查看',exact=True))
    click(world.locator('.world-layers button').last)
    open_panel()
    query.fill('幽影树碎片')
    expect(count_for('幽影树碎片')).to_have_text('46')
    click(row('幽影树碎片'))
    close_panel()
    click(page.get_by_role('button',name='退出全屏',exact=True))
    expect(world).not_to_have_class(re.compile('is-expanded'))
    assert page.locator('.atlas-view').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    if sample:
        assert base.startswith('http://127.0.0.1:')
        js="""import {buildSyntheticSave} from './backend/tests/fixtures.ts';
const save=buildSyntheticSave([{slotIndex:0,name:'Guide',ng:0,stats:Array(8).fill(20),
    weapons:[9060000],flags:[73257],playtimeSeconds:60}]); process.stdout.write(save);"""
        data=subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT)
        page.locator('input[type=file]').set_input_files({'name':'test.co2','mimeType':'application/octet-stream','buffer':data})
        expect(page.get_by_label('当前角色')).to_be_visible(timeout=30000)
        if not world.is_visible():
            click(page.get_by_role('button',name='交界地舆图',exact=True))
            click(page.get_by_role('button',name='大地图',exact=True))
        find('名刀月隐')
        expect(details).to_contain_text('已持有')
        expect(page.locator('.atlas-view .completion-mark,.atlas-view .pin-check')).to_have_count(0)
        expect(details.locator('.route-source strong')).to_have_text('盖尔坑道')
        click(details.locator('.route-alternate'))
        expect(details.locator('.route-source strong')).to_have_text('盖尔坑道（侧门口）')
        expect(details.locator('.atlas-route details')).to_have_count(0)
        click(details.locator('.route-alternate'))
        expect(details.locator('.route-source strong')).to_have_text('盖尔坑道')
        open_panel()
        query.fill('名刀月隐')
        click(names.first)
        expect(panel.locator('.location-details')).to_be_visible()
        expect(panel.locator('.completion-mark,.pin-check')).to_have_count(0)
        click(panel.get_by_label('隐藏已收集'))
        expect(names).to_have_count(0)
        expect(details).to_have_count(0)
        close_panel()
        find('名刀月隐')
        expect(details).to_contain_text('已持有')
    assert not errors,errors
    context.close()
    print('Passed inline category and point disclosure, explicit location, layer search, region details, fullscreen and persistence',width,base)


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
                check(browser,base,1440,sample=True)
                check(browser,base,320,True)
            if not args.pages_only:
                with desktop_site() as base:
                    check(browser,base,1280)
