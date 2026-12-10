"""Check which background a real browser downloads at common viewport sizes and pixel densities."""
import argparse
import contextlib
from urllib.parse import urlparse

from test_archive_design import chromium
from test_pages import local_site, sync_playwright


def check(page, name, stem, width, square):
    page.get_by_role('button', name=name).click()
    filename = f'{stem}{"-square" if square else ""}-{width}.webp'
    page.wait_for_function("""name=>{
        const i=document.querySelector('.world-landscape');
        return i?.complete && i.naturalWidth>0 && i.currentSrc.endsWith('/'+name);
    }""", arg=filename, timeout=30000)
    # naturalWidth on a srcset image is density-corrected. Decode the selected file on its own.
    actual = page.locator('.world-landscape').evaluate("""async i=>{
        const asset=new Image();asset.src=i.currentSrc;await asset.decode();
        return [asset.naturalWidth,asset.naturalHeight];
    }""")
    assert actual[0]==width and (actual[0]==actual[1])==square,(filename,actual)
    if not square:
        assert abs(actual[0]/actual[1] - 16/9)<.001,(filename,actual)


def run(url):
    cases = [
        (1440,900,1,1920), (2560,1440,1,2560), (1920,1080,2,3840),
        (3840,2160,1,3840), (2560,1440,2,5120), (3840,2160,2,None),
        (390,844,1,1280), (390,844,3,2560), (1024,1366,2,3840),
    ]
    with sync_playwright() as pw, chromium(pw) as browser:
        for w,h,dpr,expected in cases:
            with browser.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,reduced_motion='reduce') as ctx:
                page=ctx.new_page()
                requests=[]
                page.on('request',lambda req: requests.append(req.url) if '/backgrounds/' in req.url else None)
                page.goto(url.rstrip('/')+'/?view=overview',wait_until='domcontentloaded')
                for name,stem,largest in [('雪原云海','bg-snow-bridge',7516),('永恒星空','bg-eternal-city',7680)]:
                    check(page,name,stem,expected or largest,w<=h)
                if w==390 and dpr==3:
                    page.set_viewport_size({'width':844,'height':390})
                    check(page,'永恒星空','bg-eternal-city',2560,False)
                assert requests and all(u.endswith('.webp') and urlparse(u).netloc==urlparse(url).netloc for u in requests),requests
    print('Both backgrounds passed full HD, 1440p, 4K, high-density desktop, portrait and rotation.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url')
    args=parser.parse_args()
    with contextlib.nullcontext(args.url) if args.url else local_site() as site:
        run(site)
