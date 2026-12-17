"""Verify animated and reduced-motion guidance on regional and continuous maps."""
import argparse
from contextlib import nullcontext
from test_archive_design import chromium, desktop_site
from test_pages import expect, local_site, sync_playwright


def check(browser, base, width, missing=False):
    ctx=browser.new_context(viewport={'width':width,'height':885},reduced_motion='no-preference')
    if missing:
        ctx.route('**/*.bin',lambda route:route.abort())
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.set_default_timeout(18000)
    p.goto(base.rstrip('/')+'/?view=atlas&mode=world',wait_until='domcontentloaded')
    atlas=p.locator('.world-atlas')
    card=atlas.locator('.world-info')
    guide=p.locator('.atlas-guidance')
    beam=guide.locator('canvas.route-trail')

    def locate(name,kind):
        p.get_by_label('搜索全部地图').fill(name)
        results=atlas.locator('.world-results')
        results.locator('.location-row').filter(has_text=kind).first.click()
        results.locator('.locate-point').click()
        expect(card.locator('h3')).to_contain_text(name)

    def verify_motion():
        expect(guide).to_have_count(1)
        expect(beam).to_be_visible()
        def changes():
            return beam.evaluate("""async c=>{
              const before=c.toDataURL();
              await new Promise(resolve=>setTimeout(resolve,170));
              return before!==c.toDataURL();
            }""")
        assert changes(),'the beam must animate'
        p.emulate_media(reduced_motion='reduce')
        p.wait_for_timeout(100)
        assert not changes(),'reduced motion must draw a still frame'
        p.emulate_media(reduced_motion='no-preference')

    locate('流浪商人咖列','咖列')
    if missing:
        expect(card).to_contain_text('地形未载入')
        expect(guide).to_have_attribute('data-route','bearing')
        expect(beam).to_be_visible()
    else:
        expect(guide).to_have_attribute('data-route','detour')
        expect(card).to_contain_text('地形估算')
        verify_motion()
        locate('名刀月隐','名刀月隐')
        expect(guide).to_have_attribute('data-route','indoor')
        verify_motion()
        locate('祖灵之王','首领')
        expect(guide).to_have_attribute('data-route','transition')
        locate('葛瑞克','首领')
        verify_motion()
        card.get_by_role('button',name='查看分区路线').click()
        expect(p.locator('.route-pill-hud')).to_contain_text('葛瑞克')
        verify_motion()
        p.locator('.tactic-back').click()
        expect(guide).to_have_count(0)
        p.locator('.region-rail button').first.click()
        p.get_by_label('定位本区 NPC').select_option('A4')
        p.locator('.marker-npc[data-npc="A4"]').click()
        expect(guide).to_have_attribute('data-route','detour')
        verify_motion()
        p.locator('.guide-close').click()
        expect(guide).to_have_count(0)
    assert not errors,errors
    ctx.close()
    print('Verified guidance',width,'fallback' if missing else 'both views, moving and still',base)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--live')
    parser.add_argument('--pages-only',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw, chromium(pw) as browser:
        with (nullcontext(args.live) if args.live else local_site()) as site:
            check(browser,site,1440)
            check(browser,site,390)
            if not args.live:check(browser,site,1080,True)
        if not args.live and not args.pages_only:
            with desktop_site() as site:
                check(browser,site,1280)
