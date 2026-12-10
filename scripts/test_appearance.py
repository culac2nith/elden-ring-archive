"""Exercise the real theme controls, Chinese font selection and baselines on both site editions."""
import argparse
import contextlib
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse

from test_archive_design import chromium, desktop_site
from test_overview_design import sample
from test_pages import expect, local_site, sync_playwright
from PIL import Image

SHEETS={'light':'rgba(228, 239, 248, 0.95)','dark':'rgba(23, 31, 42, 0.92)'}
SURFACES={'light':'rgb(234, 242, 248)','dark':'rgb(27, 37, 48)'}
NAMES={'light':'rgb(35, 62, 83)','dark':'rgb(244, 247, 250)'}


def frames(p):
    p.evaluate("async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}")


def chinese_face(p,selector):
    field=p.locator(selector).first
    p.evaluate("document.fonts.ready")
    c=p.context.new_cdp_session(p)
    try:
        c.send('DOM.enable');c.send('CSS.enable')
        root=c.send('DOM.getDocument')['root']['nodeId']
        node=c.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId']
        fonts=c.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts']
        assert len(fonts)==1 and fonts[0]['isCustomFont'] and fonts[0]['familyName']=='Noto Serif CJK SC', (field.inner_text(),fonts)
        assert fonts[0]['glyphCount']==len(field.inner_text()),(selector,fonts)
    finally:c.detach()


def same_baseline(p,selectors):
    coords=p.evaluate("""ss=>ss.map(s=>{const el=document.querySelector(s),m=document.createElement('i');
        m.style.cssText='display:inline-block;width:0;height:0;padding:0;border:0;margin:0;line-height:0;vertical-align:baseline';
        el.append(m);const top=m.getBoundingClientRect().top;m.remove();return top})""",selectors)
    assert max(coords)-min(coords)<=1,(selectors,coords)


def header_fits(p):
    result=p.locator('.topbar-inner').evaluate("""e=>{const box=s=>e.querySelector(s).getBoundingClientRect();
        const boxes=['.brand','.nav-tabs','.color-choice','.theme-switcher',...(e.querySelector('.ai-trigger-btn')?['.ai-trigger-btn']:[])].map(box);
        return boxes.every((a,i)=>a.left>=-0.5&&a.right<=innerWidth+0.5&&boxes.slice(i+1).every(b=>
            Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1 || Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=1))}""")
    assert result,p.viewport_size


def readable(p,selectors):
    # Measure the effective surface through the translucent material, underneath each run of text.
    boxes=p.evaluate("""ss=>ss.map(s=>{const el=document.querySelector(s),r=document.createRange();r.selectNodeContents(el);
        const ink=getComputedStyle(el).color.match(/[0-9.]+/g).slice(0,3).map(Number),rect=r.getBoundingClientRect();
        return [s,ink,[Math.ceil(rect.left),Math.ceil(rect.top),Math.floor(rect.right),Math.floor(rect.bottom)]]})""",selectors)
    hide=p.add_style_tag(content='.jr-wrapper *{-webkit-text-fill-color:transparent!important;text-shadow:none!important}')
    try:im=Image.open(BytesIO(p.screenshot(animations='disabled'))).convert('RGB')
    finally:hide.evaluate('e=>e.remove()')
    def lum(values):
        rgb=[v/255 for v in values]
        return sum(w*(s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4) for s,w in zip(rgb,(.2126,.7152,.0722)))
    for name,ink,rect in boxes:
        x,y,r,b=rect;assert 0<=x<r<=im.width and 0<=y<b<=im.height,(name,rect)
        a=lum(ink);crop=im.crop(tuple(rect))
        levels=(lum(rgb) for _,rgb in crop.getcolors(crop.width*crop.height))
        score=min((max(a,b)+.05)/(min(a,b)+.05) for b in levels)
        assert score>=4.5,(name,score)


def save_capture(p,folder,name):
    if folder:
        folder.mkdir(parents=True,exist_ok=True);p.mouse.move(0,0);frames(p)
        p.screenshot(path=str(folder/(name+'.png')),animations='disabled')


def run(url,save,local,pictures):
    assert urlparse(url).hostname in ('localhost','127.0.0.1','culac2nith.github.io')
    base=url.rstrip('/')+'/'
    with sync_playwright() as pw,chromium(pw) as b:
        ctx=b.new_context(viewport={'width':1440,'height':920},reduced_motion='reduce',color_scheme='light')
        errors=[];p=ctx.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)))
        if not local:
            def safe(route):
                u=urlparse(route.request.url)
                if u.netloc!=urlparse(url).netloc or route.request.method!='GET' or '/api/' in u.path:
                    errors.append(route.request.url);route.abort()
                else:route.continue_()
            ctx.route('**/*',safe)
        p.goto(base+'?view=achievements',wait_until='domcontentloaded')
        mode=p.get_by_label('界面配色');root=p.locator('html');nav=p.get_by_role('navigation',name='主导航')
        def verify(choice,tone):
            expect(mode).to_have_value(choice)
            expect(root).to_have_attribute('data-color-mode',choice)
            expect(root).to_have_attribute('data-appearance',tone)
            expect(root).to_have_css('color-scheme',tone)
        def go(name):nav.get_by_role('button',name=name,exact=False).click()
        def choose(tone):mode.select_option(tone);verify(tone,tone)
        verify('system','light');p.emulate_media(color_scheme='dark');verify('system','dark')
        choose('light');p.emulate_media(color_scheme='light');p.emulate_media(color_scheme='dark');verify('light','light')
        p.get_by_role('button',name='永恒星空').click()
        p.reload(wait_until='domcontentloaded');verify('light','light')
        expect(root).to_have_attribute('data-theme','eternal')
        other=ctx.new_page();other.goto(base+'?view=overview',wait_until='domcontentloaded')
        other.get_by_label('界面配色').select_option('dark');verify('dark','dark');other.close()
        p.get_by_role('button',name='雪原云海').click()

        for tone in ('dark','light'):
            choose(tone);go('全成就')
            p.get_by_role('button',name='游戏本体').click()
            p.locator('.jr-index button').filter(has_text='传说骨灰').click()
            expect(p.locator('.jr-result-title h2')).to_have_text('传说骨灰');expect(p.locator('.jr-result-title span')).to_have_text('1 项')
            expect(p.locator('.jr-main')).to_have_css('background-color',SHEETS[tone])
            expect(p.locator('.jr-result-title h2')).to_have_css('color',NAMES[tone]);frames(p)
            chinese_face(p,'.jr-result-title h2')
            readable(p,['.jr-result-title h2','.jr-result-title>span','.jr-item-text>strong','.jr-item-meta [lang=en]'])
            title_size=p.locator('.jr-result-title h2').evaluate('e=>getComputedStyle(e).fontSize')
            save_capture(p,pictures,'清单-'+('月白冷银' if tone=='dark' else '冷白浅底'))
            for width in (320,390,700,841,1024,1440,2048):
                p.set_viewport_size({'width':width,'height':920});same_baseline(p,['.jr-result-title h2','.jr-result-title>span']);header_fits(p)
                left=p.evaluate("()=>['.brand','.cover-copy h1','.jr-editionbar'].map(s=>document.querySelector(s).getBoundingClientRect().left)")
                assert max(left)-min(left)<=1,(width,left)
            p.set_viewport_size({'width':1440,'height':920})
            p.get_by_role('button',name='黄金树幽影 DLC').click()
            expect(p.locator('.jr-blank h2')).to_have_text('幽影之地没有独立的平台成就')
            frames(p);chinese_face(p,'.jr-blank h2')
            expect(p.locator('.jr-blank h2')).to_have_css('font-size',title_size)
            expect(p.locator('.jr-blank')).to_have_css('background-color',SURFACES[tone])
            readable(p,['.jr-blank h2','.jr-blank>p']);save_capture(p,pictures,'幽影提示-'+('月白冷银' if tone=='dark' else '冷白浅底'))
            p.get_by_role('button',name='查看 DLC 全收集').click()
            expect(p.locator('.jr-main')).to_have_css('background-color',SHEETS[tone])
            p.locator('.jr-index button').filter(has_text='强化材料').click()
            expect(p.locator('.mat-filters')).to_have_css('background-color',SURFACES[tone])
            go('交界地舆图');expect(p.locator('.atlas-map-sheet')).to_have_css('background-color',SURFACES[tone])

        go('存档概览')
        if not local:p.locator('input[type=file]').set_input_files(str(save))
        expect(p.locator('.record-character-name')).to_have_text('Aster',timeout=35000)
        for tone in ('light','dark'):
            choose(tone)
            for background,attr in [('永恒星空','eternal'),('雪原云海','snowfield')]:
                p.get_by_role('button',name=background).click();expect(root).to_have_attribute('data-theme',attr);verify(tone,tone)
                for width in (320,390,841,1440):
                    p.set_viewport_size({'width':width,'height':920});header_fits(p)
                    positions=p.locator('.metric-val-row').evaluate_all("""rows=>rows.map(r=>[
                        r.querySelector('b').getBoundingClientRect().right,r.querySelector('small>span').getBoundingClientRect().left,
                        r.querySelector('.metric-total').getBoundingClientRect().right])""")
                    assert len(positions)==3 and all(max(xs)-min(xs)<=1 for xs in zip(*positions)),positions
                    same_baseline(p,['.metric-val-row b','.metric-total'])
            if local:
                p.get_by_role('button',name='路径配置').click()
                dialog=p.get_by_role('dialog',name='本地路径配置');expect(dialog).to_have_css('background-color',SURFACES[tone])
                p.keyboard.press('Escape')
                p.get_by_role('button',name='AI 顾问').click();expect(p.locator('.advisor-drawer')).to_have_css('background-color',SURFACES[tone]);p.keyboard.press('Escape')
        mode.select_option('system');p.emulate_media(color_scheme='light');verify('system','light')
        p.emulate_media(color_scheme='dark');verify('system','dark');expect(p.locator('.record-character-name')).to_have_text('Aster')
        assert not errors,errors[:4]
        ctx.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--live');parser.add_argument('--previews',type=Path);args=parser.parse_args()
    with TemporaryDirectory() as temp:
        save=sample(Path(temp))
        with (contextlib.nullcontext(args.live) if args.live else local_site()) as url:run(url,save,False,args.previews)
        if not args.live:
            with desktop_site(save) as url:run(url,save,True,None)
    print('Passed system and manual colour modes, persistence, both scenes, Chinese glyphs, text baselines, count columns, legibility and responsive controls.')
