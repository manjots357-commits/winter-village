import asyncio, json, sys, os
from urllib.parse import quote
from playwright.async_api import async_playwright
from PIL import Image
ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
PUB='/home/claude/north-star-village/public'
products=['snow-globe','cocoa-tin','brass-lantern','star-ornament','candle','bauble-set','reindeer','gingerbread-tin']
shots={
 'gallery/tree-square':     ({'pos':[7,2.6,19],'target':[0,7.5,0],'fov':46},'1600x1200'),
 'gallery/lantern-path':    ({'pos':[0.4,2.0,49],'target':[0,3.2,22],'fov':44},'1600x1200'),
 'gallery/cabin-windows':   ({'pos':[1.5,2.6,41],'target':[9,3.0,31],'fov':42},'1600x1200'),
 'gallery/moonlit-valley':  ({'pos':[0,16,78],'target':[0,9,-90],'fov':46},'1600x1200'),
 'gallery/village-gate':    ({'pos':[1.5,3.4,66],'target':[0,7.2,0],'fov':48},'1600x1200'),
 'gallery/north-star':      ({'pos':[2,2.5,24],'target':[-22,70,-200],'fov':50},'1600x1200'),
 'gallery/square-lights':   ({'pos':[-7,2.4,11],'target':[2,7,-2],'fov':50},'1600x1200'),
 'gallery/winter-night':    ({'pos':[-26,13,62],'target':[0,3,12],'fov':46},'1600x1200'),
 'art/hero-village':        ({'pos':[1.5,3.4,66],'target':[0,7.2,0],'fov':48},'1920x1200'),
 'art/story':               ({'pos':[-12,7,80],'target':[0,6,0],'fov':40},'1600x900'),
}
which = sys.argv[1] if len(sys.argv)>1 else 'all'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width':1920,'height':1200})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        jobs=[]
        if which in ('all','products'): jobs += [('shop/'+n, f'?mode=product&item={n}', '900x900', 90) for n in products]
        if which in ('all','shots'): jobs += [(k, f'?mode=village&size={sz}&cam={quote(json.dumps(c))}', sz, 86) for k,(c,sz) in shots.items()]
        for name, q, sz, qual in jobs:
            await pg.goto('http://localhost:5174/render.html'+q)
            await pg.wait_for_function('window.__ready === true', timeout=90000)
            await pg.wait_for_timeout(400)
            el = await pg.query_selector('#stage canvas')
            tmp='/tmp/r.png'
            await el.screenshot(path=tmp, timeout=90000)
            os.makedirs(os.path.dirname(f'{PUB}/{name}'), exist_ok=True)
            Image.open(tmp).convert('RGB').save(f'{PUB}/{name}.webp', quality=qual, method=6)
            print('ok', name, os.path.getsize(f'{PUB}/{name}.webp')//1024, 'KB')
        print(errs[:5])
        await b.close()
asyncio.run(main())
