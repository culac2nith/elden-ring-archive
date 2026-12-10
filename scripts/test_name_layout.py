"""Check the hierarchy and wrapping of real names. Usage: python scripts/test_name_layout.py URL [screenshot-directory]"""
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / '.catalog-cache/pydeps'))
from playwright.sync_api import expect, sync_playwright

url = sys.argv[1]
assert urlparse(url).hostname in ('localhost', '127.0.0.1', '::1')
images = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if images:
    images.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    executable = os.environ.get('CHROMIUM_EXECUTABLE') or next((str(x) for x in (
        Path(os.environ.get('ProgramFiles(x86)', '')) / 'Microsoft/Edge/Application/msedge.exe',
        Path(os.environ.get('ProgramFiles', '')) / 'Google/Chrome/Application/chrome.exe') if x.is_file()), None)
    browser = pw.chromium.launch(executable_path=executable)
    page = browser.new_page(viewport={'width': 1376, 'height': 900}, reduced_motion='reduce')
    page.goto(url, wait_until='domcontentloaded')
    nav = page.get_by_role('navigation', name='主导航')
    def section(name):
        nav.get_by_role('button', name=re.compile(name)).click()
    def search(name):
        page.locator('.jr-search input').fill(name)
    def first_row(name):
        row = page.locator('article.jr-row').filter(has=page.locator('.jr-item-text strong', has_text=name)).first
        expect(row).to_be_visible()
        return row
    def name_style(selector, minimum):
        title = page.locator(selector).first
        expect(title).to_be_visible()
        size, weight = title.evaluate('(el) => [parseFloat(getComputedStyle(el).fontSize), Number(getComputedStyle(el).fontWeight)]')
        assert size >= minimum and weight >= 650, (selector, size, weight)
        return size
    def no_collision(left, right):
        a, b = left.bounding_box(), right.bounding_box()
        assert a and b and a['width'] > 0 and b['width'] > 0
        assert a['x'] + a['width'] <= b['x'] + 1, (a, b)
    def in_viewport(locator, width):
        box = locator.bounding_box()
        assert box and box['x'] >= -1 and box['x'] + box['width'] <= width + 1, (width, box)
    def picture(name):
        if images:
            page.mouse.move(0, 0)
            page.screenshot(path=str(images / (name + '.png')), animations='disabled')
    expect(page.locator('.metric-label').first).to_be_visible()
    name_style('.metric-label', 17)
    section('全收集')
    first_row('白面具梵雷')
    name_style('.jr-item-text strong', 22)
    picture('collection-desktop')
    for width in (1376, 1024, 961, 921, 920, 900, 844, 841, 768, 701, 390, 375, 360, 320):
        page.set_viewport_size({'width': width, 'height': 900 if width > 700 else 844})
        in_viewport(nav, width)
        in_viewport(page.locator('.topbar-actions'), width)
        in_viewport(page.locator('.jr-main'), width)
        actions=page.locator('.topbar-actions')
        if page.locator('.topbar-inner').evaluate("e=>getComputedStyle(e).display==='flex'"):
            no_collision(nav.get_by_role('button').last, actions)
        else:
            no_collision(page.locator('.topbar .brand'), actions)
            box=actions.bounding_box()
            assert box['y']+box['height']<=nav.bounding_box()['y']+1
            in_viewport(nav.get_by_role('button').last, width)
        if width <= 700:
            boxes = [select.bounding_box() for select in page.locator('.jr-selects select').all()]
            assert len(boxes) == 3 and all(b and b['width'] >= 64 for b in boxes)
            assert max(b['y'] for b in boxes) - min(b['y'] for b in boxes) < 2
        search('盖利德大道北方（偏离大道后）')
        row = first_row('盖利德大道北方')
        primary = name_style('.jr-item-text strong', 20)
        assert primary >= row.locator('.jr-item-meta').evaluate('(e) => parseFloat(getComputedStyle(e).fontSize)') + 5
        no_collision(row.locator('.jr-item-text strong'), row.locator('.jr-side-status'))
        order = row.evaluate("(e) => e.querySelector('strong').compareDocumentPosition(e.querySelector('.jr-item-meta')) === Node.DOCUMENT_POSITION_FOLLOWING")
        assert order
        if width == 320:
            wraps = row.locator('.jr-item-text strong').evaluate('(e) => e.clientHeight / parseFloat(getComputedStyle(e).lineHeight)')
            assert wraps > 1.5
            picture('long-name-mobile')
    page.set_viewport_size({'width': 390, 'height': 844})
    search('名刀月隐')
    row = first_row('名刀月隐')
    row.locator('.jr-row-head').click()
    name_style('.jr-places strong', 16)
    picture('weapon-mobile')
    search('Kenneth Haight')
    first_row('肯尼斯').locator('.jr-row-head').click()
    name_style('.jr-steps strong', 16)
    no_collision(page.locator('.jr-steps li>div').first, page.locator('.jr-steps .jr-check').first)
    search('盖尔坑道')
    first_row('盖尔坑道').locator('.jr-row-head').click()
    name_style('.jr-fact-name', 16)
    name_style('.jr-steps strong', 16)
    section('全成就')
    search('Bolt of Gransax')
    trophy = first_row('传说中的武器')
    expect(trophy.locator('.jr-match')).to_contain_text('古兰桑克斯的雷电')
    for width in (320, 390, 768, 1376):
        page.set_viewport_size({'width':width,'height':844})
        art=trophy.locator('.jr-trophy-art')
        expect(art).to_be_visible()
        no_collision(art,trophy.locator('.jr-item-text'))
        in_viewport(trophy.locator('.jr-quick-map'),width)
        if width<=600:
            status=trophy.locator('.jr-side-status').bounding_box()
            title=trophy.locator('.jr-item-text').bounding_box()
            assert status['y']>=title['y']+title['height']-1 and abs(status['x']-title['x'])<1
    assert trophy.locator('.jr-match').evaluate('(e) => parseFloat(getComputedStyle(e).fontSize) >= 16')
    trophy.locator('.jr-row-head').click()
    name_style('.jr-steps strong', 16)
    page.set_viewport_size({'width': 1376, 'height': 900})
    palette=page.get_by_label('界面配色')
    palette.select_option('light')
    expect(trophy.locator('strong').first).to_have_css('color','rgb(35, 62, 83)')
    page.get_by_role('button', name='永恒星空').click()
    expect(page.locator('html')).to_have_attribute('data-theme','eternal')
    expect(page.get_by_role('button',name='永恒星空')).to_have_attribute('aria-pressed','true')
    expect(page.locator('.world-landscape')).to_have_attribute('src',re.compile('bg-eternal-city'))
    expect(trophy.locator('strong').first).to_have_css('color','rgb(35, 62, 83)')
    palette.select_option('dark')
    expect(trophy.locator('strong').first).to_have_css('color','rgb(244, 247, 250)')
    picture('achievement-desktop')
    section('交界地舆图')
    name_style('.roster-name', 16)
    for width in (390, 320):
        page.set_viewport_size({'width': width,'height':844})
        in_viewport(page.locator('.tome-sidebar'), width)
        assert page.locator('.region-rail').evaluate("(e) => getComputedStyle(e).flexDirection === 'row'")
        assert page.locator('.region-rail').evaluate("(e) => e.scrollWidth > e.clientWidth")
        section('存档概览')
        for card in page.locator('.metric-card').all():
            in_viewport(card, width)
            no_collision(card.locator('.metric-head'), card.locator('.metric-val-row'))
        section('交界地舆图')
    browser.close()
    print('Name hierarchy, two themes, search, expanded details and layout at 320–1376px passed.')
