"""Rendered checks for the archive lettering and both original landscapes."""
from io import BytesIO

from PIL import Image, ImageChops, ImageStat


def check_type(page):
    root = page.locator('html')
    for selector in ('.brand-sub', '.cover-heading h1', '.cover-heading>span', '.cover-actions .import-primary', '.metric-val-row b'):
        assert page.locator(selector).first.evaluate("e=>getComputedStyle(e).fontFamily.split(',')[0]==='Georgia'"), selector
    assert page.locator('.cover-heading>span').evaluate("e=>getComputedStyle(e).fontStyle==='italic'")
    # Compare actual ink with the old stylesheet, including on devices without Georgia.
    try:
        for face in ('Georgia', 'Gelasio'):
            if face == 'Gelasio':
                root.evaluate("e=>e.style.setProperty('--font-latin','Gelasio')")
                assert page.evaluate("""async()=>{const a=await Promise.all([document.fonts.load('700 25px Gelasio','25'),
                    document.fonts.load('italic 400 18px Gelasio','Character record')]);return a.every(x=>x.length===1&&x[0].status==='loaded')}""")
            page.evaluate("""()=>{const s=getComputedStyle(document.querySelector('.metric-val-row .record-sum'));
                const box=document.createElement('div');box.id='type-sample';box.setAttribute('aria-hidden','true');
                box.style.cssText='position:fixed;z-index:9999;top:5px;left:5px;width:220px;height:42px;background:white;color:black;letter-spacing:normal;white-space:pre';
                for(const k of ['fontFamily','fontSize','fontWeight','lineHeight','fontVariantNumeric'])box.style[k]=s[k];
                box.textContent='25   72   116';document.body.append(box)}""")
            box = page.locator('#type-sample')
            def ink():
                return Image.open(BytesIO(box.screenshot(animations='disabled'))).convert('RGB')
            actual = ink()
            box.evaluate("""(e,face)=>{e.style.font='700 1.55rem/1.3 '+face+',Gelasio,serif';e.style.fontVariantNumeric='tabular-nums'}""", face)
            assert ImageChops.difference(actual, ink()).getbbox() is None, 'Different from legacy digits in '+face
            box.evaluate("e=>e.style.fontVariantNumeric='lining-nums tabular-nums'")
            assert ImageChops.difference(actual, ink()).getbbox() is not None, 'Lost old-style figures in '+face
            box.evaluate('e=>e.remove()')
    finally:
        root.evaluate("e=>{e.style.removeProperty('--font-latin');document.querySelector('#type-sample')?.remove()}")


def check_landscape(page, snow):
    photo = page.locator('.world-landscape')
    photo.evaluate('i=>i.decode()')
    assert photo.evaluate('i=>[i.naturalWidth,i.naturalHeight]') == ([1879,1057] if snow else [1920,1080])
    src = photo.get_attribute('src')
    assert src.endswith('bg-snow-bridge.png' if snow else 'bg-eternal-city.jpg')
    assert page.locator('.cover-copy').evaluate("e=>getComputedStyle(e,'::before').backdropFilter==='none'")
    # Measure edges of the bridge, foreground stonework and city, without the interface over them.
    hide = page.add_style_tag(content='.app-shell>:not(.world-scenery){visibility:hidden!important}.app-shell::after,.world-scenery::after{display:none!important}')
    def shot():
        return Image.open(BytesIO(page.screenshot(animations='disabled'))).convert('L')
    def detail(im, box):
        crop = im.crop(box)
        w, h = crop.size
        pairs = [(crop.crop((0,0,w-1,h)),crop.crop((1,0,w,h))), (crop.crop((0,0,w,h-1)),crop.crop((0,1,w,h)))]
        return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean[0] for a,b in pairs)
    try:
        current = shot()
        photo.evaluate("e=>e.style.filter='none'")
        if snow:
            photo.evaluate("async e=>{e.src=e.src.replace('.png','.jpg');await e.decode()}")
        previous = shot()
        boxes = [(750,240,1040,420),(270,620,630,825)] if snow else [(820,320,1110,510),(870,515,1200,745)]
        ratios = [detail(current,b)/max(.001,detail(previous,b)) for b in boxes]
        assert min(ratios) > 1.04, ratios
        print('Landscape edge detail vs previous rendering', 'snow' if snow else 'stars', [round(r,2) for r in ratios], flush=True)
    finally:
        photo.evaluate("async(e,src)=>{e.style.removeProperty('filter');e.setAttribute('src',src);await e.decode()}",src)
        hide.evaluate('e=>e.remove()')
