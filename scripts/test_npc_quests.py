"""Check NPC progress in the published browser app. Personal inputs run only on loopback."""
import argparse
import contextlib
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlparse

from test_archive_design import chromium
from test_pages import ROOT, expect, local_site, sync_playwright


def sample(directory):
    js = """
import {writeFileSync} from 'node:fs';
import {buildSyntheticSave} from './backend/tests/fixtures.ts';
const flags = [[50,1042379204,105,111,110,400470,7625],[51,112],[50,71190,300],[50,111,112]];
const slots = flags.map((flags,i)=>({slotIndex:i,name:'Quest '+i,ng:i===1?1:0,flags,
  stats:[15,15,15,15,15,15,15,15],playtimeSeconds:360}));
writeFileSync(process.argv[1],buildSyntheticSave(slots));
"""
    path = directory/'npc-fixture.co2'
    subprocess.run(['node','--input-type=module','-e',js,str(path)],cwd=ROOT,check=True)
    return path


def check(url, save, personal):
    origin = urlparse(url).netloc
    with sync_playwright() as pw:
        browser = chromium(pw)
        ctx = browser.new_context(viewport={'width':1150,'height':800}, service_workers='block')
        page = ctx.new_page()
        errors, blocked = [], []
        page.on('pageerror',lambda e:errors.append(str(e)))
        def guard(route):
            req = route.request
            if req.method!='GET' or urlparse(req.url).netloc!=origin:
                blocked.append(req.method+' '+req.url)
                route.abort()
            else:
                route.continue_()
        ctx.route('**/*',guard)
        page.goto(url,wait_until='networkidle')
        expect(page.locator('.jr-meter')).to_contain_text('2280')
        def quest(name, key):
            page.locator('.jr-search input').fill(name)
            row = page.locator('#jr-row-q-'+key)
            head = row.locator('.jr-row-head')
            if head.get_attribute('aria-expanded')!='true':
                head.click()
            return row
        def melina(labels, overall):
            row = quest('梅琳娜','melina')
            expect(row.locator('.jr-steps .jr-state')).to_have_text(labels)
            expect(row.locator('.jr-side-status')).to_contain_text(overall)
            return row
        quest('梅琳娜','melina')
        ctx.set_offline(True)
        page.locator('input[type=file]').set_input_files(save)
        select = page.get_by_label('当前角色')
        expect(select).to_be_visible(timeout=30000)
        confirmed, other, pending = '存档已确认','本周目已走另一分支','待确认'
        normal = melina([confirmed,confirmed,confirmed,other],'已完成')
        expect(normal.locator('.jr-steps li').last.get_by_role('button',name='手动确认')).to_have_count(0)
        if not personal:
            jar = quest('The Great-Jar','the-great-jar')
            expect(jar.locator('.jr-steps .jr-state')).to_have_text(['后续事件已证实','后续事件已证实',confirmed])
            enia = quest('Finger Reader Enia','finger-reader-enia').locator('.jr-steps li').nth(1)
            expect(enia.locator('.jr-state')).to_have_text('需手动核对')
            enia.get_by_role('button',name='手动确认').click()
            expect(enia.locator('.jr-state')).to_have_text('已补记')
            select.select_option('1')
            melina([pending,pending,other,confirmed],'已完成')
            expect(quest('Finger Reader Enia','finger-reader-enia').locator('.jr-steps .jr-state').nth(1)).to_have_text('需手动核对')
            select.select_option('2')
            unclear = melina([pending,confirmed,pending,pending],pending)
            expect(unclear).to_contain_text('存档已记录黄金树燃烧。点火者仍需核对。')
            select.select_option('3')
            melina([pending,pending,'分支记录冲突','分支记录冲突'],'分支记录冲突')
            select.select_option('0')
            page.get_by_role('button',name='黄金树幽影 DLC',exact=True).click()
            leda = quest('Needle Knight Leda','needle-knight-leda')
            expect(leda.locator('.jr-steps .jr-state')).to_have_text([pending,pending,pending,confirmed])
        assert not errors,errors
        assert not blocked,blocked
        browser.close()
        print('NPC steps and branches verified in the browser with networking disabled during import.')


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--live',help='Check the published site with generated characters')
    group.add_argument('--save',type=Path,help='Check a local Melina-kindling save on loopback')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as td, (contextlib.nullcontext(args.live) if args.live else local_site()) as url:
        check(url,args.save or sample(Path(td)),bool(args.save))
