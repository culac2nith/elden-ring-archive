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
    current = photo.evaluate('async i=>{await i.decode();return i.currentSrc}')
    assert current.endswith('.webp') and ('bg-snow-bridge-' if snow else 'bg-eternal-city-') in current
    assert photo.evaluate("i=>getComputedStyle(i).filter==='none'")
    assert page.locator('.cover-copy').evaluate("e=>getComputedStyle(e,'::before').backdropFilter==='none'")
    # Compare low-frequency color and framing to the source at the same cover crop.
    hide = page.add_style_tag(content='.app-shell>:not(.world-scenery){visibility:hidden!important}.app-shell::after,.world-scenery::after{display:none!important}')
    def shot():
        return Image.open(BytesIO(page.screenshot(animations='disabled'))).convert('RGB').resize((96,60),Image.Resampling.LANCZOS)
    try:
        rendered = shot()
        photo.evaluate("""async (img,filter)=>{
            const ref=new Image();
            ref.id='original-landscape-reference';ref.src=img.src;
            ref.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:100';
            ref.style.objectPosition=getComputedStyle(img).objectPosition;ref.style.filter=filter;
            await ref.decode();document.body.append(ref);
        }""",'contrast(1.12)' if snow else 'contrast(1.04) brightness(1.055)')
        error = ImageStat.Stat(ImageChops.difference(rendered,shot())).mean
        assert max(error)<4,(current,error)
    finally:
        page.evaluate("document.getElementById('original-landscape-reference')?.remove()")
        hide.evaluate('e=>e.remove()')
