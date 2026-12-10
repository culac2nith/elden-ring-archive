"""Exercise both journal map entry points, offline tiles, filters, keyboard and mobile."""
import argparse, contextlib, os, re, sys
from pathlib import Path
from urllib.parse import urlparse
from test_pages import local_site, ROOT
from map_drag_checks import check_images, pan_from
from playwright.sync_api import expect, sync_playwright

def checks(url,out=None,save=None):
    assert urlparse(url).hostname in ('localhost','127.0.0.1','culac2nith.github.io')
    with sync_playwright() as pw:
        exe=os.environ.get('CHROMIUM_EXECUTABLE') or next((str(p) for p in [
            Path(os.environ.get('ProgramFiles(x86)',''))/'Microsoft/Edge/Application/msedge.exe',
            Path(os.environ.get('ProgramFiles',''))/'Google/Chrome/Application/chrome.exe'] if p.is_file()),None)
        br=pw.chromium.launch(executable_path=exe)
        ctx=br.new_context(viewport={'width':1320,'height':900},reduced_motion='reduce')
        page=ctx.new_page();bad=[];errors=[];req=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        ctx.on('request',lambda r:req.append((r.method,r.url)))
        ctx.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
        page.goto(url,wait_until='domcontentloaded')
        nav=page.get_by_role('navigation',name='主导航')
        def go(n):nav.get_by_role('button',name=re.compile(n)).click()
        def search(q):page.locator('.jr-search input').fill(q)
        def button(n):return page.get_by_role('button',name=n,exact=True)
        def global_map():return page.locator('#jr-filter-map .jm-panel')
        def modal():return page.get_by_role('dialog')
        def row(n):return page.locator('article.jr-row').filter(has=page.locator('.jr-item-text strong',has_text=n)).first
        def ready_image(scope):
            expect(scope.locator('img.leaflet-image-layer')).to_be_visible(timeout=25000)
            scope.locator('img.leaflet-image-layer').evaluate('(img)=>img.decode()')
            scope.locator('.leaflet-tile').evaluate_all('arr=>Promise.all(arr.map(i=>i.decode().catch(()=>{})))')
        def wheel_without_focus(scope):
            canvas=scope.locator('.jm-canvas')
            canvas.scroll_into_view_if_needed()
            assert canvas.evaluate('e=>!e.contains(document.activeElement)')
            box=canvas.bounding_box()
            backdrop=scope.locator('img.leaflet-image-layer')
            width=backdrop.bounding_box()['width']
            page.mouse.move(box['x']+box['width']*.63,box['y']+box['height']*.48)
            page.mouse.wheel(0,-120)
            page.wait_for_function('([image,start])=>image.getBoundingClientRect().width>start',
                arg=[backdrop.element_handle(),width])
            scope.get_by_role('button',name='地图复位').click()
        def picture(n,loc):
            if out:
                out.mkdir(exist_ok=True,parents=True);page.mouse.move(0,0);loc.screenshot(path=str(out/(n+'.png')),animations='disabled')
        go('全收集')
        expect(page.locator('h1')).to_have_text('全收集')
        assert not any('journal-map/' in u for _,u in req)
        button('显示地图').click()
        expect(global_map().locator('.jm-summary')).to_contain_text('/ 2280 项',timeout=25000)
        ready_image(global_map());expect(global_map().locator('.jm-cluster').first).to_be_visible()
        wheel_without_focus(global_map())
        canvas=global_map().locator('.jm-canvas')
        check_images(canvas)
        # Leave room to pan inside Leaflet's world bounds.
        for _ in range(2):global_map().get_by_role('button',name='放大地图').click()
        pan_from(page,canvas,canvas.locator('.leaflet-map-pane'),'.jm-cluster')
        expect(global_map().locator('.jm-picked')).to_have_count(0)
        global_map().get_by_role('button',name='地图复位').click()
        global_map().locator('.jm-cluster').first.click()
        expect(global_map().locator('.jm-picked')).to_be_visible()
        search('Moonveil')
        expect(global_map().locator('.jm-summary')).to_contain_text('2 / 2')
        expect(global_map().locator('.jm-picked')).to_have_count(0)
        global_map().get_by_role('button',name='地下世界',exact=True).click()
        expect(global_map()).to_contain_text('当前图层没有匹配点位')
        global_map().get_by_role('button',name='交界地地表',exact=True).click()
        trigger=row('名刀月隐').locator('.jr-quick-map')
        trigger.click()
        expect(modal()).to_have_accessible_name('名刀月隐的地图')
        expect(modal().locator('.jm-summary')).to_contain_text('1 / 1')
        ready_image(modal())
        wheel_without_focus(modal())
        canvas=modal().locator('.jm-canvas')
        check_images(canvas)
        for origin in (None,'.jm-symbol'):
            pan_from(page,canvas,canvas.locator('.leaflet-map-pane'),origin)
            expect(modal().locator('.jm-picked')).to_have_count(0)
            modal().get_by_role('button',name='地图复位').click()
        marker=modal().get_by_role('button',name='名刀月隐 · 记录位置',exact=True)
        expect(marker).to_be_visible()
        marker.click();expect(modal().locator('.jm-picked')).to_contain_text('名刀月隐')
        picture('item-map',modal())
        modal().get_by_role('button',name='放大地图').click();modal().get_by_role('button',name='地图复位').click()
        page.keyboard.press('Escape');expect(modal()).to_have_count(0);expect(trigger).to_be_focused()
        expect(page.locator('.jr-search input')).to_have_value('Moonveil')
        global_map().locator('.jm-symbol').first.click()
        global_map().get_by_role('button',name='查看条目').first.click()
        expect(page.locator('article.is-open')).to_have_count(1)
        search('Sacred Relic Sword');row('神躯化剑').locator('.jr-quick-map').click()
        expect(modal()).to_contain_text('圆桌厅堂属于独立场景');expect(modal().locator('.jm-symbol')).to_have_count(0)
        modal().get_by_role('button',name='关闭条目地图').click()
        search('Ranni the Witch');row('菈妮').locator('.jr-row-head').click()
        row('菈妮').locator('.jr-steps .jr-open-map').first.click();expect(modal()).to_contain_text('艾雷教堂')
        expect(modal().locator('.jm-summary')).to_contain_text('1 / 1')
        page.keyboard.press('Escape')
        button('黄金树幽影 DLC').click();expect(global_map().locator('.jm-summary')).to_contain_text('/ 693 项')
        expect(global_map().get_by_role('button',name='幽影之地',exact=True)).to_have_attribute('aria-pressed','true')
        search('Taylew');ready_image(global_map());picture('dlc-filter',global_map())
        page.set_viewport_size({'width':360,'height':800})
        row('泰乌尔锻造遗迹').locator('.jr-quick-map').click();ready_image(modal())
        bb=modal().bounding_box()
        assert bb['x']>=0 and bb['x']+bb['width']<=361
        assert modal().evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        picture('mobile-map',modal());page.keyboard.press('Escape')
        page.set_viewport_size({'width':1320,'height':900})
        button('游戏本体').click();go('全成就');search('Bolt of Gransax')
        if not global_map().count():button('显示地图').click()
        expect(global_map().locator('.jm-summary')).to_contain_text('1 / 1 项成就条件')
        row('传说中的武器').locator('.jr-row-head').click()
        row('传说中的武器').locator('.jr-steps .jr-open-map').first.click()
        expect(modal()).to_contain_text('古兰桑克斯的雷电');ready_image(modal());page.keyboard.press('Escape')
        page.get_by_label('按实际地点筛选地区').select_option('caelid')
        expect(global_map()).to_contain_text('当前筛选没有结果');expect(global_map().locator('.jm-symbol')).to_have_count(0)
        if save:
            go('全收集');search('Bolt of Gransax')
            page.locator('input[type=file]').set_input_files(str(save));expect(page.get_by_label('当前角色')).to_be_visible(timeout=30000)
            t=row('古兰桑克斯的雷电');t.locator('.jr-row-head').click();t.get_by_role('button',name='手动确认').click()
            if not global_map().count():button('显示地图').click()
            page.get_by_label('筛选进度').select_option('done')
            expect(global_map().locator('.jm-symbol.jm-done')).to_have_count(1)
            sel=page.get_by_label('当前角色');old=sel.input_value();opts=sel.locator('option').evaluate_all('(a)=>a.map(o=>o.value)')
            sel.select_option(next(i for i in opts if i!=old));expect(t.locator('.jr-side-status')).to_contain_text('已持有')
            global_map().locator('.jm-symbol.jm-done').click();expect(global_map().locator('.jm-picked')).to_contain_text('已持有')
            sel.select_option(old);expect(t.locator('.jr-side-status')).to_contain_text('已补记')
            if t.locator('.jr-row-head').get_attribute('aria-expanded')!='true':t.locator('.jr-row-head').click()
            t.get_by_role('button',name='撤销补记').click();expect(global_map()).to_contain_text('当前筛选没有结果')
        assert not errors,errors
        assert not bad,bad[:8]
        assert all(urlparse(u).hostname==urlparse(url).hostname for method,u in req if u.startswith(('http:','https:')))
        br.close();print('Passed: filtered maps across pages, zoom, layers, item and quest maps, legendary steps, unknown locations, selection, keyboard, mobile'+(', per-character progress' if save else '')+'.')

if __name__=='__main__':
    args=argparse.ArgumentParser();args.add_argument('--url');args.add_argument('--images',type=Path);args.add_argument('--save',type=Path);opt=args.parse_args()
    with (contextlib.nullcontext(opt.url) if opt.url else local_site()) as target:checks(target,opt.images,opt.save)
