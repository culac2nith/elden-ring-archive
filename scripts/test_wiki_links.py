"""Check Chinese wiki links, popups, mobile layout and offline fallback on both builds."""
import argparse
import re
from urllib.parse import unquote, urlparse

from test_archive_design import chromium, desktop_site
from test_pages import expect, local_site, sync_playwright


def check(browser, base):
    context = browser.new_context(viewport={'width': 1376, 'height': 850}, reduced_motion='reduce')
    page = context.new_page()
    errors, remote = [], []
    page.on('pageerror', lambda err: errors.append(str(err)))

    def guard(route):
        dest = urlparse(route.request.url)
        if dest.hostname == urlparse(base).hostname:
            return route.continue_()
        remote.append((dest.hostname, unquote(dest.path)))
        if route.request.resource_type == 'document':
            return route.fulfill(content_type='text/html', body='<p>Wiki</p>')
        return route.abort()

    context.route('**/*', guard)
    page.goto(base.rstrip('/')+'/?view=collection', wait_until='domcontentloaded')
    nav = page.get_by_role('navigation', name='主导航')
    search = page.locator('.jr-search input')
    rows = page.locator('.jr-row')

    def assert_actions():
        expect(rows.first).to_be_visible()
        assert rows.evaluate_all('''rows=>rows.length>0 && rows.every(row=>{
            const links=row.querySelectorAll('.jr-quick-wiki');
            const map=row.querySelector('.jr-quick-map');
            return links.length===1 && map && !links[0].closest('.jr-row-head') &&
              links[0].getBoundingClientRect().right<=innerWidth && map.getBoundingClientRect().right<=innerWidth;
        })''')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

    def article(query, title):
        search.fill(query)
        link = rows.first.locator('a.jr-quick-wiki')
        expect(link).to_be_visible()
        assert unquote(link.get_attribute('href')) == 'https://wiki.biligame.com/eldenring/'+title
        assert link.get_attribute('target') == '_blank'
        assert set(link.get_attribute('rel').split()) >= {'noopener','noreferrer'}
        return link

    assert_actions()
    article('菈妮','魔女菈妮')
    moon = article('名刀月隐','名刀月隐')
    assert not remote, remote
    with page.expect_popup() as opened:
        moon.click()
    opened.value.wait_for_load_state('domcontentloaded')
    assert opened.value.evaluate('window.opener === null && document.referrer === ""')
    opened.value.close()
    assert remote == [('wiki.biligame.com','/eldenring/名刀月隐')], remote
    expect(search).to_have_value('名刀月隐')
    expect(rows.first.locator('.jr-row-head')).to_have_attribute('aria-expanded','false')
    search.fill('艾雷教堂')
    grace = page.locator('#jr-row-g-76100 .jr-quick-wiki')
    grace.click()
    card = page.locator('.wiki-card')
    expect(card.locator('h2')).to_have_text('艾雷教堂')
    expect(card).to_contain_text('宁姆格福')
    expect(card).to_contain_text('在 Wiki 查看实景图')
    assert len(remote)==2 and 'Church_of_Elleh' in remote[-1][1]
    page.keyboard.press('Escape')
    expect(grace).to_be_focused()
    grace.click()
    expect(card).to_contain_text('在 Wiki 查看实景图')
    assert len(remote)==3 and remote[2]==remote[1], remote
    card.get_by_role('button', name='显示地图').click()
    expect(page.locator('.jm-dialog')).to_be_visible()
    expect(card).to_have_count(0)
    page.keyboard.press('Escape')
    search.fill('盖尔坑道')
    dungeon = page.locator('.jr-row[id^=jr-row-d-]').first
    dungeon.locator('.jr-row-head').click()
    expect(dungeon.locator('.jr-steps .wiki-link')).to_have_count(3)
    dungeon.locator('.jr-quick-wiki').click()
    expect(card).to_contain_text('名刀月隐')
    expect(card.get_by_role('link', name='中文图鉴')).to_have_attribute('href',re.compile('/zh-CN/dungeons/gael-tunnel/'))
    page.keyboard.press('Escape')
    expect(dungeon.locator('.jr-row-head')).to_have_attribute('aria-expanded','true')
    page.get_by_role('button',name='黄金树幽影 DLC').click()
    article('幽影树碎片','幽影树碎片文本')
    page.get_by_role('button',name='游戏本体').click()
    nav.get_by_role('button',name=re.compile('全成就')).click()
    article('星星时代','群星时代结局')
    search.fill('')
    for width in (320,390,768,1024,1440):
        page.set_viewport_size({'width':width,'height':820})
        assert_actions()
    trophy=page.locator('#jr-row-legendary_armaments')
    trophy.locator('.jr-quick-wiki').click()
    expect(card.locator('li .wiki-link')).to_have_count(9)
    card.get_by_role('button',name='关闭词条').click()
    trophy.locator('.jr-row-head').click()
    expect(trophy.locator('.jr-steps .wiki-link')).to_have_count(9)
    nav.get_by_role('button',name=re.compile('交界地舆图')).click()
    roster=page.locator('.roster-entry')
    expect(roster.first).to_be_visible()
    expect(roster.locator('.wiki-link')).to_have_count(roster.count())
    roster.first.locator('.roster-row').click()
    expect(roster.first.locator('.roster-preview')).to_be_visible()
    expect(page.locator('.tactic-scroll')).to_have_count(0)
    roster.first.get_by_role('button',name='定位并查看路线').click()
    expect(page.locator('.tactic-scroll .wiki-link')).to_be_visible()
    assert not errors and len(remote)==3, (errors,remote)
    context.close()
    print('Passed Chinese references, offline fallback, nested links, atlas and mobile widths on',base)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--live')
    args=parser.parse_args()
    with sync_playwright() as pw, chromium(pw) as active:
        if args.live:
            check(active,args.live)
        else:
            with local_site() as published:
                check(active,published)
            with desktop_site() as local:
                check(active,local)
