"""Exercise material routes, Maps, and private save imports on Pages using generated test data."""
import argparse, contextlib, os, re, subprocess, tempfile
from pathlib import Path
from urllib.parse import urlparse
from test_pages import local_site, ROOT
from playwright.sync_api import expect,sync_playwright

def run(url,shot=None):
    host=urlparse(url).hostname
    assert host in ('localhost','127.0.0.1','culac2nith.github.io')
    with tempfile.TemporaryDirectory() as temp,sync_playwright() as pw:
        fixture=Path(temp)/'materials.co2'
        generate="""import {writeFileSync} from 'node:fs';import {buildSyntheticSave} from './backend/tests/fixtures.ts';
const s=(i,ng)=>({slotIndex:i,name:'材料测试'+i,ng,playtimeSeconds:10,stats:[15,15,15,15,15,15,15,15]});
writeFileSync(process.argv[1],buildSyntheticSave([{...s(0,1),bag:[0x40000000+10100],bagQuantities:[8],chest:[0x40000000+10100],chestQuantities:[13],flags:[51,2049497500,2049497520,1046387100,1042367060]},{...s(1,0),flags:[50]}]));"""
        subprocess.run(['node','--input-type=module','-e',generate,str(fixture)],cwd=ROOT,check=True)
        exe=os.environ.get('CHROMIUM_EXECUTABLE') or next((str(p) for p in [
            Path(os.environ.get('ProgramFiles(x86)',''))/'Microsoft/Edge/Application/msedge.exe',
            Path(os.environ.get('ProgramFiles',''))/'Google/Chrome/Application/chrome.exe'] if p.is_file()),None)
        browser=pw.chromium.launch(executable_path=exe)
        ctx=browser.new_context(viewport={'width':1280,'height':930},reduced_motion='reduce',service_workers='block')
        page=ctx.new_page();errors=[];bad=[]
        def guard(route):
            u=urlparse(route.request.url)
            if u.hostname!=host or route.request.method!='GET' or '/api/' in u.path:
                bad.append((route.request.method,u.path));route.abort()
            else:route.continue_()
        ctx.route('**/*',guard);page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:bad.append((r.status,urlparse(r.url).path)) if r.status>=400 else None)
        page.goto(url+'?view=materials',wait_until='networkidle')
        btn=lambda text:page.get_by_role('button',name=text,exact=True)
        family=lambda text:page.locator('.mat-branches button').filter(has_text=re.compile('^'+text+r'\s*\d*$')).click()
        row=lambda title:page.locator('.jr-row').filter(has=page.locator('.jr-item-text strong',has_text=re.compile('^'+re.escape(title)+'$')))
        expect(page.locator('.mat-filters')).to_be_visible()
        expect(page.locator('.jr-results')).to_contain_text('41 项')
        family('失色锻造石');page.get_by_label('材料等级').select_option('6')
        expect(page.locator('.jr-row')).to_have_count(1);e=page.locator('.jr-row').first;e.locator('.jr-row-head').click()
        expect(e.locator('.mat-usage')).to_contain_text('+6')
        expect(e.locator('.mat-routes')).to_contain_text('瑟利亚结晶坑道');expect(e.locator('.mat-bell')).to_contain_text('玛莉卡第一教堂')
        if shot:
            shot.parent.mkdir(parents=True,exist_ok=True)
            page.set_viewport_size({'width':1280,'height':1080})
            page.evaluate('window.scrollTo(0,0)');page.mouse.move(0,0);page.screenshot(path=str(shot),animations='disabled')
            page.set_viewport_size({'width':1280,'height':930})
        e.locator('.mat-routes li').filter(has_text='瑟利亚结晶坑道').locator('.jr-open-map').click();dialog=page.get_by_role('dialog');expect(dialog).to_contain_text('瑟利亚结晶坑道')
        expect(dialog.locator('.jm-summary')).to_contain_text('1 / 1');page.keyboard.press('Escape')
        e.locator('.mat-bell .jr-open-map').click();expect(dialog).to_have_accessible_name(re.compile('失色石矿工的铃珠'))
        expect(dialog.locator('.jm-summary')).to_contain_text('1 / 1');page.keyboard.press('Escape')
        btn('黄金树幽影 DLC').click();expect(page.locator('.jr-results')).to_contain_text('1 项')
        page.locator('.jr-row-head').click();expect(page.locator('.mat-routes')).to_contain_text('熔岩管锻造遗迹')
        btn('显示地图').click();mp=page.get_by_label('筛选结果地图');expect(mp.locator('.jm-summary')).to_contain_text('1 / 1')
        expect(mp.get_by_role('button',name='幽影之地',exact=True)).to_have_attribute('aria-pressed','true')
        page.get_by_label('材料等级').select_option('final');page.locator('.jr-row-head').click()
        expect(page.locator('.mat-bell')).to_contain_text('不能通过铃珠无限购买');expect(page.locator('.mat-routes')).to_contain_text('尖刺山')
        btn('收起地图').click()
        family('DLC 庇佑材料');e=row('幽影树碎片');e.locator('.jr-row-head').click()
        e.get_by_label('目标强化等级').select_option('20');expect(e.locator('.mat-cost-main')).to_contain_text(re.compile(r'本次消耗\s*3.*累计消耗\s*50'))
        e.locator('.mat-cost summary').click();expect(e.locator('tbody tr')).to_have_count(20)
        e=row('灵灰');e.locator('.jr-row-head').click();e.get_by_label('目标强化等级').select_option('10');expect(e.locator('.mat-cost-main')).to_contain_text(re.compile(r'本次消耗\s*5.*累计消耗\s*25'))
        page.set_viewport_size({'width':360,'height':800});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        expect(page.locator('.jr-mobile-kind select')).to_have_value('material')
        page.get_by_label('按实际地点筛选地区').select_option('abyss')
        expect(e.locator('.mat-routes li')).to_have_count(2)
        btn('游戏本体').click();family('圣杯瓶强化');e=row('圣杯露滴');e.locator('.jr-row-head').click()
        expect(e.locator('.mat-routes li')).to_have_count(12);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.locator('input[type=file]').set_input_files(str(fixture));expect(page.get_by_label('当前角色')).to_be_visible(timeout=30000)
        expect(e.locator('.mat-routes li').first).to_contain_text('存档已确认')
        expect(e.locator('.mat-stock')).to_contain_text('随身 0 · 仓库 0')
        e.get_by_label('仅看未取齐地点').check();expect(e.locator('.mat-routes li')).to_have_count(11)
        family('锻造石');page.get_by_label('材料等级').select_option('1');e=page.locator('.jr-row');e.locator('.jr-row-head').click()
        expect(e.locator('.mat-stock')).to_have_text('随身 8 · 仓库 13')
        e.get_by_label('计划强化数量').fill('3')
        expect(e.locator('.mat-batch')).to_contain_text(re.compile(r'本级共需\s*36.*还差\s*15'))
        routes=e.locator('.mat-routes li')
        expect(routes).to_have_count(76)
        expect(routes.filter(has_text='艾雷教堂 · 锻造台')).to_contain_text('存档已确认')
        e.get_by_label('仅看未取齐地点').check()
        expect(routes).to_have_count(30)
        expect(routes.filter(has_text='艾雷教堂 · 锻造台')).to_have_count(0)
        e.get_by_label('仅看未取齐地点').uncheck()
        e.get_by_label('检索获取地点').fill('宁姆格福坑道')
        expect(routes).to_have_count(3)
        e.locator('.mat-filter-map').click()
        expect(dialog.locator('.jm-summary')).to_contain_text('3 / 3')
        page.keyboard.press('Escape')
        e.get_by_label('获取方式').select_option('farm')
        expect(routes).to_have_count(1)
        expect(routes).to_contain_text('矿工')
        expect(routes.locator('.jr-check')).to_have_count(0)
        e.get_by_label('获取方式').select_option('gather')
        expect(routes).to_have_count(1)
        routes.get_by_role('button',name='标记此处已取齐').click()
        expect(routes).to_contain_text('已补记')
        routes.get_by_role('button',name='撤销地点补记').click()
        expect(routes).not_to_contain_text('已补记')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        btn('黄金树幽影 DLC').click();e.locator('.jr-row-head').click();expect(e.locator('.mat-stock')).to_have_text('随身 8 · 仓库 13')
        expect(routes.filter(has_text='旧版')).to_have_count(0)
        e.get_by_label('获取方式').select_option('legacy')
        expect(routes.first).to_contain_text('旧版')
        expect(routes.locator('.jr-check')).to_have_count(0)
        family('DLC 庇佑材料');e=row('幽影树碎片');e.locator('.jr-row-head').click()
        stop=e.locator('.mat-routes li').filter(has_text='盖乌斯');expect(stop).to_contain_text('存档已取 2 / 5');expect(e.locator('.mat-subhead')).to_contain_text('2 / 50')
        stop.get_by_role('button',name='标记此处已取齐').click();expect(stop).to_contain_text('已补记')
        page.get_by_label('当前角色').select_option('1');expect(stop).to_contain_text('待确认');expect(stop).not_to_contain_text('已补记')
        page.get_by_label('当前角色').select_option('0');stop.get_by_role('button',name='撤销地点补记').click();expect(stop).to_contain_text('存档已取 2 / 5')
        page.goto(url+'?view=materials&edition=dlc',wait_until='networkidle')
        expect(btn('黄金树幽影 DLC')).to_have_attribute('aria-pressed','true');expect(page.locator('.mat-filters')).to_contain_text('DLC 庇佑材料')
        assert not errors and not bad,(errors,bad[:6])
        browser.close();print('Passed: grades, both editions, routes and bell maps, costs, mobile, stack counts, partial pickup flags and separate character notes.')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--live');parser.add_argument('--screenshot',type=Path);args=parser.parse_args()
    with (contextlib.nullcontext(args.live) if args.live else local_site()) as url:run(url,args.screenshot)
