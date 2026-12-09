"""Check the character overview on Pages and a clean desktop server using a synthetic two-slot save."""
import argparse
import contextlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlparse
from test_pages import ROOT, expect, local_site, sync_playwright
from test_archive_design import chromium, desktop_site


def sample(folder):
    path=folder/'旅人测试.co2'
    code="""import {readFileSync,writeFileSync} from 'node:fs';
import {buildSyntheticSave} from './backend/tests/fixtures.ts';
import {eventFlagPosition} from './backend/src/eventFlagIndex.ts';
const flags=(file,count)=>JSON.parse(readFileSync('data/'+file+'.json','utf8')).map(x=>x.eventFlagId).filter(x=>eventFlagPosition(x)).slice(0,count);
const a={slotIndex:0,name:'Aster',stats:[43,30,10,15,15,75,7,9],playtimeSeconds:268980,ng:0,flags:[...flags('graces',116),...flags('bosses',72)]};
const b={slotIndex:2,name:'月影',stats:[25,18,20,16,30,17,13,15],playtimeSeconds:13500,ng:2,flags:[76118]};
writeFileSync(process.argv[1],buildSyntheticSave([a,b]));"""
    subprocess.run(['node','--input-type=module','-e',code,str(path)],cwd=ROOT,check=True)
    return path


def go_overview(page,url):
    page.goto(url,wait_until='domcontentloaded')
    page.get_by_role('navigation',name='主导航').get_by_role('button',name='存档概览',exact=True).click()
    expect(page.locator('.record-section h2')).to_be_visible(timeout=20000)


def get_geometry(page):
    return page.evaluate("""()=>Object.fromEntries(Object.entries({
      title:'.overview-view h1',ledger:'.save-ledger',card:'.record-section',other:'.progress-section'
    }).map(([k,s])=>{const b=document.querySelector(s).getBoundingClientRect();return [k,[b.x,b.y,b.width,b.height]]}))""")


def screenshot(page,pictures,name):
    if pictures:
        pictures.mkdir(parents=True,exist_ok=True)
        page.mouse.move(0,0)
        page.evaluate('document.fonts.ready')
        page.screenshot(path=str(pictures/(name+'.png')),animations='disabled')


def check_layout(p):
    geo=get_geometry(p)
    assert abs(geo['title'][0]-geo['ledger'][0])<1 and abs(geo['ledger'][0]-geo['card'][0])<1,geo
    assert p.locator('.record-hero .save-ledger').count()==1
    assert p.locator('.overview-view').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
    assert p.locator('.record-actions').evaluate("""el=>{
      const boxes=[...el.querySelectorAll('button,select')].map(e=>e.getBoundingClientRect());
      return boxes.length>0 && boxes.every(b=>Math.abs(b.height-boxes[0].height)<=2 && b.left>=0 && b.right<=innerWidth);
    }""")
    assert p.locator('.metric-card').evaluate_all("""rows=>rows.every(r=>{
      const a=r.querySelector('.metric-head').getBoundingClientRect(), b=r.querySelector('.metric-val-row').getBoundingClientRect();
      return a.right+3<=b.left && b.right<=r.getBoundingClientRect().right;
    })""")
    if p.viewport_size['width']>760:
        assert abs(geo['card'][1]-geo['other'][1])<1 and geo['card'][0]+geo['card'][2]<geo['other'][0]
    else:
        assert abs(geo['card'][0]-geo['other'][0])<1 and geo['card'][1]+geo['card'][3]<geo['other'][1]


def check(url,save,desktop,pictures):
    assert urlparse(url).hostname in ('localhost','127.0.0.1','culac2nith.github.io')
    with sync_playwright() as pw,chromium(pw) as browser:
        ctx=browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
        p=ctx.new_page();errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
        if not desktop:
            def guard(route):
                u=urlparse(route.request.url)
                if u.netloc!=urlparse(url).netloc or route.request.method!='GET' or '/api/' in u.path:
                    errors.append(route.request.url);route.abort()
                else:route.continue_()
            ctx.route('**/*',guard)
        go_overview(p,url+'?view=overview')
        if not desktop:
            expect(p.locator('.record-hero h1')).to_have_text('存档概览')
            expect(p.locator('.save-ledger')).to_contain_text('图鉴模式')
            expect(p.get_by_role('button',name='路径配置')).to_have_count(0)
            check_layout(p)
            p.locator('input[type=file]').set_input_files(str(save))
        expect(p.locator('.record-hero h1')).to_have_text('Aster',timeout=30000)
        expect(p.locator('.save-ledger')).to_contain_text('本机只读同步' if desktop else '手动导入存档')
        if desktop:
            expect(p.locator('.save-ledger time')).to_have_count(1)
            p.get_by_role('button',name='刷新本机存档').click()
            expect(p.get_by_role('button',name='导入 .co2 / .sl2')).to_be_enabled()
            op=p.get_by_role('button',name='路径配置');op.click()
            expect(p.get_by_role('dialog',name='本地路径配置')).to_be_visible()
            p.keyboard.press('Escape');expect(op).to_be_focused()
        colors=[]
        for theme in ('雪原云海','永恒星空'):
            p.get_by_role('button',name=theme).click()
            for w,h in ((1440,900),(2048,1100),(1024,768),(768,900),(390,844),(320,680)):
                p.set_viewport_size({'width':w,'height':h});check_layout(p)
                if w==1440:
                    header=get_geometry(p)
                    # The old version started the title at y=311 and the cards at y=543 at this viewport.
                    assert 170<=header['title'][1]<=245 and 395<=header['card'][1]<=460,header
                    assert p.locator('.hero-profile').evaluate("e=>getComputedStyle(e,'::before').maskImage.includes('radial-gradient')")
                    colors.append(p.locator('.record-section').evaluate("e=>getComputedStyle(e).backgroundImage"))
                    expect(p.locator('.urgent-banner')).to_be_visible()
                    if desktop:screenshot(p,pictures,'概览-'+theme)
                if desktop and w==390 and theme=='永恒星空':screenshot(p,pictures,'概览-手机')
            p.set_viewport_size({'width':1440,'height':900})
        assert colors[0]!=colors[1] and all('linear-gradient' in s for s in colors)
        assert p.evaluate("""async()=>{
          await document.fonts.ready;
          const ctx=document.createElement('canvas').getContext('2d');ctx.font='700 25px "Record Numerals"';
          return document.fonts.check(ctx.font,'123') && Math.abs(ctx.measureText('111').width-ctx.measureText('888').width)<.1;
        }""")
        expect(p.locator('.stat-cell dd').first).to_have_text('43')
        expect(p.locator('.stat-cell .record-digits').first).to_have_attribute('data-display','43')
        expect(p.locator('.scene-motion-toggle')).to_be_hidden()
        expect(p.locator('.record-section')).to_have_css('animation-name','none')
        assert p.locator('.world-scenery').get_attribute('data-parallax') is None
        slot=p.get_by_label('切换角色槽位');slot.select_option('2')
        expect(p.locator('.record-hero h1')).to_have_text('月影');expect(p.locator('.hero-meta-row')).to_contain_text('三周目')
        expect(p.locator('.stat-cell .record-digits').first).to_have_attribute('data-display','25')
        slot.select_option('0');expect(p.locator('.record-hero h1')).to_have_text('Aster')
        p.locator('.urgent-banner').click();expect(p.get_by_role('navigation').get_by_role('button',name=re.compile('全成就'))).to_have_attribute('aria-current','page')
        p.get_by_role('navigation').get_by_role('button',name='存档概览',exact=True).click()
        p.locator('.metric-card').filter(has_text='区域首领').click();expect(p.locator('.atlas-title')).to_be_visible()
        assert not errors,errors[:4]
        ctx.close()


def check_motion(url,save):
    with sync_playwright() as pw,chromium(pw) as browser:
        ctx=browser.new_context(viewport={'width':1280,'height':850},reduced_motion='no-preference')
        p=ctx.new_page();go_overview(p,url+'?view=overview')
        scene=p.locator('.world-scenery');canvas=p.locator('.scene-particles')
        expect(scene).to_have_attribute('data-parallax','active')
        p.mouse.move(1180,720)
        p.wait_for_function("parseFloat(getComputedStyle(document.querySelector('.world-scenery')).getPropertyValue('--scene-x'))>2")
        assert scene.evaluate("""e=>['--scene-x','--scene-y'].every(s=>Math.abs(parseFloat(e.style.getPropertyValue(s)))<=8)""")
        assert canvas.evaluate("""el=>el.width>0&&el.height>0&&el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((v,i)=>i%4===3&&v>0)""")
        p.evaluate("""()=>{window.sawCount=false;new MutationObserver(rs=>{for(const r of rs){const t=r.target;
          if(Number(t.dataset.display)>0&&Number(t.dataset.display)<Number(t.dataset.value))window.sawCount=true;
        }}).observe(document.body,{attributes:true,attributeFilter:['data-display'],subtree:true});}""")
        p.locator('input[type=file]').set_input_files(str(save));expect(p.locator('.record-hero h1')).to_have_text('Aster')
        p.wait_for_function('window.sawCount===true')
        expect(p.locator('.stat-cell .record-digits').first).to_have_attribute('data-display','43')
        expect(p.locator('.progress-section')).to_have_css('animation-delay','0.06s')
        p.get_by_role('button',name='暂停背景动效').click();expect(canvas).to_have_count(0)
        assert scene.get_attribute('data-parallax') is None
        p.reload();expect(p.get_by_role('button',name='开启背景动效')).to_be_visible()
        p.get_by_role('button',name='开启背景动效').click();expect(canvas).to_be_visible()
        p.emulate_media(reduced_motion='reduce');expect(canvas).to_be_hidden()
        assert scene.get_attribute('data-parallax') is None
        p.get_by_role('navigation').get_by_role('button',name='全收集',exact=True).click();expect(canvas).to_have_count(0)
        ctx.close()
        touch=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='no-preference')
        page=touch.new_page();go_overview(page,url+'?view=overview')
        expect(page.locator('.scene-particles')).to_be_visible();assert page.locator('.world-scenery').get_attribute('data-parallax') is None
        touch.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser();cli.add_argument('--live');cli.add_argument('--previews',type=Path);args=cli.parse_args()
    with tempfile.TemporaryDirectory() as td:
        fixture=sample(Path(td))
        with (contextlib.nullcontext(args.live) if args.live else local_site()) as site:
            check(site,fixture,False,None);check_motion(site,fixture)
        if not args.live:
            with desktop_site(fixture) as site:check(site,fixture,True,args.previews)
    print('Passed both themes at 320–2048px, shared alignment, two character slots, native controls, motion preferences and navigation.')
