"""Shared browser checks for the two map renderers."""


def check_images(surface):
    assert surface.locator('img').evaluate_all("""images => images.length > 0 && images.every(img =>
        !img.draggable && !img.dispatchEvent(new DragEvent('dragstart', {bubbles:true, cancelable:true})))""")


def pan_from(page, surface, plane, marker=None):
    surface.scroll_into_view_if_needed()
    # Choose an exposed point. Region maps have overlapping pins and the map controls cover a corner.
    start = surface.evaluate("""(s, selector) => {
        const b=s.getBoundingClientRect();
        if (selector) {
            for (const pin of s.querySelectorAll(selector)) {
                const r=pin.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
                if (x>b.left+5 && x<b.right-65 && y>b.top+5 && y<b.bottom-40 &&
                    document.elementFromPoint(x,y)?.closest(selector)===pin)
                    return [x,y,pin.getAttribute('aria-label')];
            }
        } else {
            for (const fy of [.5,.4,.6]) for (const fx of [.5,.6,.4,.3,.7]) {
                const x=b.x+b.width*fx,y=b.y+b.height*fy,hit=document.elementFromPoint(x,y);
                if (s.contains(hit) && !hit.closest('button,[role=button],a') &&
                    (!s.matches('.map-stage') || hit.closest('.map-plane'))) return [x,y,null];
            }
        }
    }""", marker)
    assert start, f'No visible drag origin for {marker or "terrain"}'
    x,y,label = start
    before = plane.bounding_box()
    page.mouse.move(x,y)
    page.mouse.down()
    try:
        page.mouse.move(x+57,y+29,steps=8)
        after = plane.bounding_box()
        assert abs(after['x']-before['x']-57)<2 and abs(after['y']-before['y']-29)<2,(marker,before,after)
    finally:
        page.mouse.up()
    return label
