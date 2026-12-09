"""Browser smoke test. Run against a locally started app with a PC multi-slot fixture.
Usage: python scripts/test_journal_ui.py URL fixture [image-output-dir]
The fixture is uploaded only to the loopback address.
"""
from pathlib import Path
from urllib.parse import urlparse
import sys, os, re
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'.catalog-cache/pydeps'))
from playwright.sync_api import sync_playwright, expect
url,save=sys.argv[1:3]
assert urlparse(url).hostname in ('localhost','127.0.0.1','::1')
out=Path(sys.argv[3]) if len(sys.argv)>3 else None
if out:out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 exe=os.environ.get('CHROMIUM_EXECUTABLE') or next((str(p) for p in [Path(os.environ.get('ProgramFiles(x86)',''))/'Microsoft/Edge/Application/msedge.exe',Path(os.environ.get('ProgramFiles',''))/'Google/Chrome/Application/chrome.exe'] if p.is_file()),None)
 browser=pw.chromium.launch(headless=True,executable_path=exe)
 page=browser.new_page(viewport={'width':1376,'height':900},reduced_motion='reduce')
 page.route('https://fonts.googleapis.com/**',lambda route:route.abort())
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url,wait_until='domcontentloaded');nav=page.get_by_role('navigation',name='主导航')
 def module(label): nav.get_by_role('button',name=re.compile(label)).click()
 def button(label):return page.get_by_role('button',name=label,exact=True)
 def search(q):page.locator('.jr-search input').fill(q)
 def row(n):return page.locator('article.jr-row').filter(has=page.locator('.jr-item-text strong',has_text=n)).first
 def region(v):page.get_by_label('按实际地点筛选地区').select_option(v)
 module('全成就');expect(page.locator('h1')).to_have_text('全成就')
 region('leyndell');search('Bolt of Gransax');r=row('传说中的武器');expect(r).to_be_visible();expect(r.locator('.jr-match')).to_contain_text('古兰桑克斯的雷电');r.locator('.jr-row-head').click()
 expect(r.locator('.jr-steps li')).to_have_count(1);r.get_by_role('button',name=re.compile('查看完整清单')).click();expect(r.locator('.jr-steps li')).to_have_count(9)
 button('黄金树幽影 DLC').click();expect(page.get_by_role('heading',name='幽影之地没有独立的平台成就')).to_be_visible()
 button('查看 DLC 全收集').click();expect(page.locator('h1')).to_have_text('全收集');search('Messmer');expect(page.locator('article.jr-row').first).to_be_visible()
 button('游戏本体').click();search('Moonveil');expect(row('名刀月隐')).to_be_visible()
 page.locator('.jr-search input').fill('NONEXISTENT-345');expect(page.get_by_role('heading',name='没有匹配的条目')).to_be_visible();button('清除筛选').click()
 if out: page.screenshot(path=str(out/'desktop.png'))
 button('黄金树幽影 DLC').click();search("Taylew's Ruined Forge");r=row('泰乌尔');r.locator('.jr-row-head').click();expect(r.locator('.jr-details')).to_contain_text('地牢奖励')
 page.locator('input[type=file]').set_input_files(save);expect(page.get_by_label('当前角色')).to_be_visible(timeout=30000)
 slots=page.get_by_label('当前角色');opts=slots.locator('option').evaluate_all('(opts)=>opts.map(o=>o.value)');assert len(opts)>=2
 # All manual input is stored per profile. Use an unknown, ordinary dialogue step.
 button('游戏本体').click()
 def quest():
  search('Kenneth Haight');r=row('肯尼斯');head=r.locator('.jr-row-head')
  if head.get_attribute('aria-expanded')!='true':head.click()
  return r
 q=quest();q.get_by_role('button',name='手动确认').first.click();expect(q.get_by_text('已补记',exact=True).first).to_be_visible()
 old=slots.input_value();other=next(i for i in opts if i!=old)
 def switch(i):
  with page.expect_response(lambda r:'/api/save/auto?' in r.url) as response:slots.select_option(i)
  assert response.value.ok;expect(slots).to_have_value(i)
 switch(other);q=quest();expect(q.get_by_text('已补记',exact=True)).to_have_count(0)
 switch(old);q=quest();expect(q.get_by_text('已补记',exact=True).first).to_be_visible()
 page.reload(wait_until='domcontentloaded');module('全收集')
 page.locator('input[type=file]').set_input_files(save);expect(page.get_by_label('当前角色')).to_be_visible(timeout=30000)
 q=quest();expect(q.get_by_text('已补记',exact=True).first).to_be_visible()
 q.get_by_role('button',name='撤销补记').first.click();expect(q.get_by_text('已补记',exact=True)).to_have_count(0)
 if save.endswith('qa-multi.co2'):
  search('Bolt of Gransax');item=row('古兰桑克斯的雷电');item.locator('.jr-row-head').click()
  item.get_by_role('button',name='手动确认').click()
  module('全成就');region('leyndell');search('Bolt of Gransax');t=row('传说中的武器');t.locator('.jr-row-head').click()
  expect(t.locator('.jr-steps')).to_contain_text('已补记')
  t.get_by_role('button',name='撤销补记').click();expect(t.locator('.jr-steps')).not_to_contain_text('已补记')
 else:module('全成就')
 expect(page.get_by_label('当前角色')).to_have_value(old)
 page.set_viewport_size({'width':390,'height':844});module('全收集');search('Moonveil');expect(row('名刀月隐')).to_be_visible()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 rect=page.locator('.jr-main').bounding_box();assert rect['x']>=0 and rect['x']+rect['width']<=391
 if out:page.screenshot(path=str(out/'mobile.png'))
 assert not errors,errors
 browser.close();print('Browser checks passed: region, both editions, search, disclosure, upload, slot isolation, manual undo, 390px mobile.')

